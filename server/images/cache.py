"""Image cache with background download and retry logic."""

import asyncio
import logging
import random
from pathlib import Path
from typing import Optional

from server.images.downloader import download_image
from server.images.processor import process_image

logger = logging.getLogger(__name__)

# Default cache directory
DEFAULT_CACHE_DIR = "/var/cache/dispo-deals/images"


class ImageCache:
    """Manages image caching with background download and exponential backoff retry."""
    
    def __init__(
        self,
        cache_dir: str = DEFAULT_CACHE_DIR,
        max_retries: int = 3,
        base_backoff: float = 1.0,
        max_concurrent: int = 2,
    ):
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.max_retries = max_retries
        self.base_backoff = base_backoff
        self.semaphore = asyncio.Semaphore(max_concurrent)
        self._pending: dict[str, asyncio.Task] = {}
        self._completed: dict[str, Optional[str]] = {}  # url -> image_hash or None
    
    def _get_cache_path(self, dedupe_key: str) -> Path:
        """Get the cache file path for a dedupe key."""
        return self.cache_dir / f"{dedupe_key}.webp"
    
    def _get_downloaded_path(self, url: str) -> Path:
        """Get the downloaded file path for a URL (before processing)."""
        import hashlib
        url_hash = hashlib.sha256(url.encode()).hexdigest()[:16]
        return self.cache_dir / f"{url_hash}.webp"
    
    async def get_or_download(self, url: str, dedupe_key: str) -> Optional[str]:
        """Get cached image hash, or trigger background download.
        
        Args:
            url: Source image URL
            dedupe_key: Deduplication key for the product (used as cache filename)
            
        Returns:
            Image hash (dedupe_key) if cached, None if not yet cached
        """
        cache_path = self._get_cache_path(dedupe_key)
        
        # Check if already processed and cached
        if cache_path.exists():
            logger.debug(f"Cache hit for {dedupe_key}")
            return dedupe_key
        
        # Check if download is already in progress
        if url in self._pending:
            logger.debug(f"Download already in progress for {url}")
            return None
        
        # Check if we already know the result (completed but not yet retrieved)
        if url in self._completed:
            result = self._completed.pop(url)
            if result:
                return result
            return None
        
        # Fire-and-forget background download
        task = asyncio.create_task(self._download_with_retry(url, dedupe_key))
        self._pending[url] = task
        # Clean up completed tasks
        task.add_done_callback(lambda t: self._pending.pop(url, None))
        
        return None
    
    async def _download_with_retry(self, url: str, dedupe_key: str) -> None:
        """Download and process image with exponential backoff retry."""
        async with self.semaphore:
            last_error = None
            
            for attempt in range(self.max_retries):
                try:
                    logger.debug(f"Downloading image (attempt {attempt + 1}/{self.max_retries}): {url}")
                    
                    # Download raw image
                    downloaded_path = await download_image(url, str(self.cache_dir))
                    if not downloaded_path:
                        raise Exception("Download returned None")
                    
                    # Process to WebP
                    processed_path = process_image(downloaded_path, str(self.cache_dir))
                    if not processed_path:
                        raise Exception("Processing returned None")
                    
                    # Move/rename to dedupe_key.webp
                    final_path = self._get_cache_path(dedupe_key)
                    if processed_path != final_path:
                        processed_path.rename(final_path)
                    
                    # Clean up downloaded file if different
                    if downloaded_path != processed_path and downloaded_path.exists():
                        downloaded_path.unlink(missing_ok=True)
                    
                    logger.info(f"Successfully cached image: {dedupe_key}")
                    self._completed[url] = dedupe_key
                    return
                    
                except Exception as e:
                    last_error = e
                    logger.warning(f"Image download failed (attempt {attempt + 1}/{self.max_retries}): {url}: {e}")
                    
                    if attempt < self.max_retries - 1:
                        # Exponential backoff with jitter
                        backoff = self.base_backoff * (2 ** attempt) + random.uniform(0, 0.5)
                        await asyncio.sleep(backoff)
            
            # All retries exhausted
            logger.error(f"Failed to download image after {self.max_retries} attempts: {url}: {last_error}")
            self._completed[url] = None
    
    async def wait_for_url(self, url: str, timeout: float = 60.0) -> Optional[str]:
        """Wait for a specific URL's download to complete.
        
        Args:
            url: URL to wait for
            timeout: Maximum time to wait in seconds
            
        Returns:
            Image hash if successful, None if failed or timeout
        """
        # First check if already completed
        if url in self._completed:
            return self._completed.pop(url)
        
        # Then check if download is in progress
        if url in self._pending:
            try:
                await asyncio.wait_for(self._pending[url], timeout=timeout)
            except asyncio.TimeoutError:
                logger.warning(f"Timeout waiting for image download: {url}")
        
        # Check completed again after waiting
        return self._completed.pop(url, None)
    
    def clear_completed(self) -> None:
        """Clear the completed results cache."""
        self._completed.clear()
    
    def get_cached_path(self, dedupe_key: str) -> Path | None:
        """Get the path to a cached image if it exists."""
        cache_path = self._get_cache_path(dedupe_key)
        if cache_path.exists():
            return cache_path
        return None


# Global instance for easy access
_global_cache: ImageCache | None = None


def get_image_cache(cache_dir: str = DEFAULT_CACHE_DIR) -> ImageCache:
    """Get or create the global image cache instance."""
    global _global_cache
    if _global_cache is None:
        _global_cache = ImageCache(cache_dir=cache_dir)
    return _global_cache
