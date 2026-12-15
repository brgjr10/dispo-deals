import sqlite3
import threading
import time
import tempfile
import os
from concurrent.futures import ThreadPoolExecutor, as_completed

import pytest

from server.db.pool import ConnectionPool, get_pool, init_pool


def get_test_db_path():
    """Get a temporary database path for testing."""
    with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
        return f.name


class TestConnectionPool:
    """Tests for the ConnectionPool class."""

    def test_pool_acquire_release(self):
        """Test basic acquire and release of connections."""
        db_path = get_test_db_path()
        try:
            pool = ConnectionPool(max_size=4, db_path=db_path)
            
            # Acquire a connection
            conn = pool.acquire(timeout=5.0)
            assert conn is not None
            assert isinstance(conn, sqlite3.Connection)
            
            # Verify WAL mode and pragmas
            assert conn.execute("PRAGMA journal_mode").fetchone()[0] == "wal"
            assert conn.execute("PRAGMA busy_timeout").fetchone()[0] == 5000
            assert conn.execute("PRAGMA foreign_keys").fetchone()[0] == 1
            
            # Release the connection
            pool.release(conn)
            
            # Acquire again - should get the same connection back
            conn2 = pool.acquire(timeout=5.0)
            assert conn2 is conn
            pool.release(conn2)
        finally:
            os.unlink(db_path)

    def test_pool_context_manager(self):
        """Test acquire_cm context manager."""
        db_path = get_test_db_path()
        try:
            pool = ConnectionPool(max_size=4, db_path=db_path)
            
            with pool.acquire_cm() as conn:
                assert conn is not None
                assert isinstance(conn, sqlite3.Connection)
                conn.execute("CREATE TABLE test (id INTEGER PRIMARY KEY)")
                conn.execute("INSERT INTO test (id) VALUES (1)")
                conn.commit()
            
            # Connection should be released back to pool
            with pool.acquire_cm() as conn:
                row = conn.execute("SELECT * FROM test").fetchone()
                assert row[0] == 1
        finally:
            os.unlink(db_path)

    def test_pool_max_size(self):
        """Test pool respects max_size."""
        db_path = get_test_db_path()
        try:
            pool = ConnectionPool(max_size=2, db_path=db_path)
            
            conn1 = pool.acquire()
            conn2 = pool.acquire()
            
            # Third acquire should block/timeout
            with pytest.raises(TimeoutError):
                pool.acquire(timeout=0.1)
            
            pool.release(conn1)
            pool.release(conn2)
        finally:
            os.unlink(db_path)

    def test_pool_concurrent_access(self):
        """Test pool works correctly under concurrent access."""
        db_path = get_test_db_path()
        try:
            # Use pool size 8 to allow all 8 workers to run concurrently
            pool = ConnectionPool(max_size=8, db_path=db_path)
            results = []
            errors = []
            
            def worker(worker_id):
                try:
                    with pool.acquire_cm() as conn:
                        # Each worker creates its own table to avoid conflicts
                        conn.execute(f"CREATE TABLE IF NOT EXISTS worker_{worker_id} (id INTEGER)")
                        conn.execute(f"INSERT INTO worker_{worker_id} (id) VALUES (?)", (worker_id,))
                        conn.commit()
                        time.sleep(0.01)  # Hold connection briefly
                        count = conn.execute(f"SELECT COUNT(*) FROM worker_{worker_id}").fetchone()[0]
                        results.append(count)
                except Exception as e:
                    errors.append(e)
            
            with ThreadPoolExecutor(max_workers=8) as executor:
                futures = [executor.submit(worker, i) for i in range(8)]
                for f in as_completed(futures):
                    f.result()
            
            assert len(errors) == 0
            assert len(results) == 8
            assert all(r == 1 for r in results)
        finally:
            os.unlink(db_path)

    def test_pool_concurrent_access_limited(self):
        """Test pool correctly limits concurrent connections."""
        db_path = get_test_db_path()
        try:
            # Pool size 4, 8 workers - only 4 should succeed at a time
            pool = ConnectionPool(max_size=4, db_path=db_path)
            results = []
            errors = []
            completed = []
            
            def worker(worker_id):
                try:
                    with pool.acquire_cm() as conn:
                        completed.append(worker_id)
                        conn.execute(f"CREATE TABLE IF NOT EXISTS worker_{worker_id} (id INTEGER)")
                        conn.execute(f"INSERT INTO worker_{worker_id} (id) VALUES (?)", (worker_id,))
                        conn.commit()
                        time.sleep(0.1)  # Hold connection longer
                        count = conn.execute(f"SELECT COUNT(*) FROM worker_{worker_id}").fetchone()[0]
                        results.append(count)
                except Exception as e:
                    errors.append(e)
            
            with ThreadPoolExecutor(max_workers=8) as executor:
                futures = [executor.submit(worker, i) for i in range(8)]
                for f in as_completed(futures):
                    f.result()
            
            # 4 should succeed, 4 should timeout
            assert len(results) == 4
            assert len(errors) == 4
            assert all(isinstance(e, TimeoutError) for e in errors)
            # All 4 successful workers should have completed
            assert len(completed) == 4
        finally:
            os.unlink(db_path)

    def test_pool_exhaustion_timeout(self):
        """Test acquire times out when pool is exhausted."""
        db_path = get_test_db_path()
        try:
            pool = ConnectionPool(max_size=2, db_path=db_path)
            
            conn1 = pool.acquire()
            conn2 = pool.acquire()
            
            # Should timeout quickly
            start = time.time()
            with pytest.raises(TimeoutError):
                pool.acquire(timeout=0.1)
            elapsed = time.time() - start
            
            assert elapsed < 1.0  # Should timeout quickly, not wait full 5s default
            
            pool.release(conn1)
            pool.release(conn2)
        finally:
            os.unlink(db_path)

    def test_pool_thread_safety(self):
        """Test pool is thread-safe with multiple threads acquiring/releasing in a loop."""
        db_path = get_test_db_path()
        try:
            pool = ConnectionPool(max_size=4, db_path=db_path)
            acquired_count = 0
            released_count = 0
            lock = threading.Lock()
            errors = []
            
            def acquire_release_loop():
                nonlocal acquired_count, released_count
                try:
                    for _ in range(5):  # Each thread does 5 acquire/release cycles
                        conn = pool.acquire(timeout=5.0)
                        with lock:
                            acquired_count += 1
                        time.sleep(0.001)
                        with lock:
                            released_count += 1
                        pool.release(conn)
                except Exception as e:
                    with lock:
                        errors.append(e)
            
            threads = [threading.Thread(target=acquire_release_loop) for _ in range(4)]
            for t in threads:
                t.start()
            for t in threads:
                t.join()
            
            assert len(errors) == 0
            assert acquired_count == 20  # 4 threads * 5 cycles
            assert released_count == 20
        finally:
            os.unlink(db_path)

    def test_pool_init_with_existing_db(self):
        """Test pool works with existing database file."""
        db_path = get_test_db_path()
        try:
            # Create a table first
            conn = sqlite3.connect(db_path)
            conn.execute("CREATE TABLE test (id INTEGER PRIMARY KEY, value TEXT)")
            conn.execute("INSERT INTO test (value) VALUES ('hello')")
            conn.commit()
            conn.close()
            
            # Now use pool
            pool = ConnectionPool(max_size=4, db_path=db_path)
            with pool.acquire_cm() as conn:
                row = conn.execute("SELECT * FROM test").fetchone()
                assert row[1] == "hello"
        finally:
            os.unlink(db_path)

    def test_pool_close(self):
        """Test pool can be closed and connections are cleaned up."""
        db_path = get_test_db_path()
        try:
            pool = ConnectionPool(max_size=4, db_path=db_path)
            
            conn = pool.acquire()
            pool.release(conn)
            
            pool.close()
            
            # After close, acquire should fail
            with pytest.raises(RuntimeError):
                pool.acquire()
        finally:
            os.unlink(db_path)


class TestPoolFunctions:
    """Tests for the module-level pool functions."""

    def test_init_pool_and_get_pool(self):
        """Test init_pool and get_pool work together."""
        db_path = get_test_db_path()
        try:
            pool = init_pool(db_path=db_path, max_size=4)
            assert pool is not None
            
            # get_pool should return the same pool
            pool2 = get_pool()
            assert pool2 is pool
            
            # Should be able to use it
            with pool.acquire_cm() as conn:
                conn.execute("CREATE TABLE test (id INTEGER)")
                conn.execute("INSERT INTO test VALUES (1)")
                conn.commit()
            
            pool.close()
        finally:
            os.unlink(db_path)

    def test_get_pool_without_init_raises(self):
        """Test get_pool raises if not initialized."""
        # Reset any existing pool
        import server.db.pool as pool_module
        pool_module._pool = None
        
        with pytest.raises(RuntimeError):
            get_pool()


if __name__ == "__main__":
    pytest.main([__file__, "-xvs"])
