import os
import queue
import sqlite3
import threading
from contextlib import contextmanager
from typing import Optional


class ConnectionPool:
    """Thread-safe SQLite connection pool with WAL mode."""
    
    def __init__(
        self,
        max_size: Optional[int] = None,
        db_path: str = ":memory:",
        timeout: float = 5.0,
    ):
        """
        Initialize the connection pool.
        
        Args:
            max_size: Maximum number of connections. Defaults to CPU cores * 2, min 4, max 16.
            db_path: Path to SQLite database file.
            timeout: Default timeout for acquire() in seconds.
        """
        if max_size is None:
            cpu_count = os.cpu_count() or 4
            max_size = min(max(cpu_count * 2, 4), 16)
        
        self._max_size = max_size
        self._db_path = db_path
        self._default_timeout = timeout
        self._pool: queue.Queue[sqlite3.Connection] = queue.Queue(maxsize=max_size)
        self._created = 0
        self._lock = threading.Lock()
        self._closed = False
        self._local = threading.local()
    
    def _create_connection(self) -> sqlite3.Connection:
        """Create a new database connection with proper configuration."""
        conn = sqlite3.connect(self._db_path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA busy_timeout=5000")
        conn.execute("PRAGMA foreign_keys=ON")
        return conn
    
    def acquire(self, timeout: Optional[float] = None) -> sqlite3.Connection:
        """
        Acquire a connection from the pool.
        
        Args:
            timeout: Maximum time to wait for a connection. Uses default if None.
            
        Returns:
            A SQLite connection.
            
        Raises:
            RuntimeError: If pool is closed.
            TimeoutError: If no connection available within timeout.
        """
        if self._closed:
            raise RuntimeError("Connection pool is closed")
        
        if timeout is None:
            timeout = self._default_timeout
        
        # Try to get from pool first
        try:
            conn = self._pool.get(timeout=timeout)
        except queue.Empty:
            # Pool empty, try to create new connection if under max_size
            with self._lock:
                if self._created < self._max_size:
                    conn = self._create_connection()
                    self._created += 1
                else:
                    raise TimeoutError(f"Connection pool exhausted (max_size={self._max_size})")
        
        return conn
    
    def release(self, conn: sqlite3.Connection) -> None:
        """
        Release a connection back to the pool.
        
        Args:
            conn: The connection to release.
        """
        if self._closed:
            # Pool closed, just close the connection
            conn.close()
            return
        
        try:
            self._pool.put_nowait(conn)
        except queue.Full:
            # Pool is full (shouldn't happen with proper accounting), close connection
            conn.close()
            with self._lock:
                self._created -= 1
    
    @contextmanager
    def acquire_cm(self, timeout: Optional[float] = None):
        """
        Context manager for acquiring and releasing a connection.
        
        Usage:
            with pool.acquire_cm() as conn:
                conn.execute(...)
        
        Uses thread-local storage to support nested calls in the same thread.
        """
        # Check if we already have a connection in this thread (nested call)
        if hasattr(self._local, 'connection') and self._local.connection is not None:
            # Nested call - return the same connection
            yield self._local.connection
            return
        
        conn = self.acquire(timeout)
        self._local.connection = conn
        try:
            yield conn
        finally:
            self._local.connection = None
            self.release(conn)
    
    def close(self) -> None:
        """Close all connections in the pool."""
        self._closed = True
        
        # Close all connections in the pool
        while not self._pool.empty():
            try:
                conn = self._pool.get_nowait()
                conn.close()
            except queue.Empty:
                break
        
        # Close any thread-local connections
        if hasattr(self._local, 'connection') and self._local.connection is not None:
            self._local.connection.close()
            self._local.connection = None
        
        with self._lock:
            self._created = 0
    
    @property
    def max_size(self) -> int:
        return self._max_size
    
    @property
    def db_path(self) -> str:
        return self._db_path
    
    @property
    def size(self) -> int:
        """Current number of connections in pool."""
        return self._pool.qsize()
    
    @property
    def created(self) -> int:
        """Total connections created."""
        with self._lock:
            return self._created


# Module-level pool singleton
_pool: Optional[ConnectionPool] = None
_pool_lock = threading.Lock()


def init_pool(
    db_path: str = None,
    max_size: Optional[int] = None,
    timeout: float = 5.0,
) -> ConnectionPool:
    """
    Initialize the global connection pool.
    
    Args:
        db_path: Path to SQLite database. Defaults to storage.sqlite.DEFAULT_DB_PATH.
        max_size: Maximum pool size.
        timeout: Default acquire timeout.
        
    Returns:
        The initialized ConnectionPool.
    """
    global _pool
    
    if db_path is None:
        from storage.sqlite import DEFAULT_DB_PATH
        db_path = str(DEFAULT_DB_PATH)
    
    with _pool_lock:
        if _pool is not None:
            _pool.close()
        _pool = ConnectionPool(max_size=max_size, db_path=db_path, timeout=timeout)
        return _pool


def get_pool() -> ConnectionPool:
    """
    Get the global connection pool.
    
    Returns:
        The initialized ConnectionPool.
        
    Raises:
        RuntimeError: If pool has not been initialized.
    """
    global _pool
    if _pool is None:
        raise RuntimeError("Connection pool not initialized. Call init_pool() first.")
    return _pool
