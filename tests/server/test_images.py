"""Tests for image downloader, processor, and cache."""

import asyncio
import hashlib
import tempfile
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from PIL import Image

from server.images.downloader import download_image
from server.images.processor import process_image
from server.images.cache import ImageCache, get_image_cache


# Test fixtures
@pytest.fixture
def temp_cache_dir():
    with tempfile.TemporaryDirectory() as tmpdir:
        yield tmpdir


@pytest.fixture
def sample_image_jpeg(temp_cache_dir):
    """Create a sample JPEG image for testing."""
    img_path = Path(temp_cache_dir) / "test.jpg"
    img = Image.new("RGB", (800, 600), color="red")
    img.save(img_path, format="JPEG")
    return img_path


@pytest.fixture
def sample_image_png(temp_cache_dir):
    """Create a sample PNG image for testing."""
    img_path = Path(temp_cache_dir) / "test.png"
    img = Image.new("RGBA", (800, 600), color="blue")
    img.save(img_path, format="PNG")
    return img_path


# Helper for mocking async iterators
class AsyncIterator:
    def __init__(self, items):
        self.items = items
        self.index = 0
    
    def __aiter__(self):
        return self
    
    async def __anext__(self):
        if self.index >= len(self.items):
            raise StopAsyncIteration
        item = self.items[self.index]
        self.index += 1
        return item


# Downloader tests
class TestDownloader:
    @pytest.mark.asyncio
    async def test_download_image_success(self, temp_cache_dir):
        """Test successful image download."""
        with patch('server.images.downloader._host_resolves_only_to_public',
                   new_callable=AsyncMock) as mock_resolve:
            mock_resolve.return_value = (True, "93.184.216.34")
            
            mock_response = MagicMock()
            mock_response.headers = {"Content-Type": "image/jpeg"}
            mock_response.raise_for_status = MagicMock()
            mock_response.aiter_bytes = MagicMock(return_value=AsyncIterator([b"fake image data"]))
            mock_response.__aenter__ = AsyncMock(return_value=mock_response)
            mock_response.__aexit__ = AsyncMock(return_value=None)
            
            with patch('httpx.AsyncClient.stream', return_value=mock_response):
                result = await download_image("http://example.com/image.jpg", temp_cache_dir)
                assert result is not None
                assert result.exists()
                assert result.suffix == ".jpg"

    @pytest.mark.asyncio
    async def test_download_image_blocks_private_ip(self, temp_cache_dir):
        """Test that private IPs are blocked."""
        with patch('server.images.downloader._host_resolves_only_to_public',
                   new_callable=AsyncMock) as mock_resolve:
            mock_resolve.return_value = (False, None)
            
            result = await download_image("http://10.0.0.1/image.jpg", temp_cache_dir)
            assert result is None

    @pytest.mark.asyncio
    async def test_download_image_blocks_non_http_scheme(self, temp_cache_dir):
        """Test that non-http(s) schemes are blocked."""
        result = await download_image("file:///etc/passwd", temp_cache_dir)
        assert result is None
        
        result = await download_image("ftp://example.com/image.jpg", temp_cache_dir)
        assert result is None

    @pytest.mark.asyncio
    async def test_download_image_blocks_non_image_content_type(self, temp_cache_dir):
        """Test that non-image content types are blocked."""
        with patch('server.images.downloader._host_resolves_only_to_public',
                   new_callable=AsyncMock) as mock_resolve:
            mock_resolve.return_value = (True, "93.184.216.34")
            
            mock_response = MagicMock()
            mock_response.headers = {"Content-Type": "text/html"}
            mock_response.raise_for_status = MagicMock()
            mock_response.__aenter__ = AsyncMock(return_value=mock_response)
            mock_response.__aexit__ = AsyncMock(return_value=None)
            
            with patch('httpx.AsyncClient.stream', return_value=mock_response):
                result = await download_image("http://example.com/page.html", temp_cache_dir)
                assert result is None

    @pytest.mark.asyncio
    async def test_download_image_blocks_oversized(self, temp_cache_dir):
        """Test that oversized images are blocked."""
        from server.images.downloader import _MAX_CONTENT_BYTES
        
        with patch('server.images.downloader._host_resolves_only_to_public',
                   new_callable=AsyncMock) as mock_resolve:
            mock_resolve.return_value = (True, "93.184.216.34")
            
            big_chunk = b"x" * (_MAX_CONTENT_BYTES + 1)
            mock_response = MagicMock()
            mock_response.headers = {"Content-Type": "image/jpeg"}
            mock_response.raise_for_status = MagicMock()
            mock_response.aiter_bytes = MagicMock(return_value=AsyncIterator([big_chunk]))
            mock_response.__aenter__ = AsyncMock(return_value=mock_response)
            mock_response.__aexit__ = AsyncMock(return_value=None)
            
            with patch('httpx.AsyncClient.stream', return_value=mock_response):
                result = await download_image("http://example.com/big.jpg", temp_cache_dir)
                assert result is None


# Processor tests
class TestProcessor:
    def test_process_image_resizes_large_image(self, temp_cache_dir, sample_image_jpeg):
        """Test that large images are resized to max_dim."""
        result = process_image(sample_image_jpeg, temp_cache_dir, max_dim=400)
        
        assert result is not None
        assert result.exists()
        assert result.suffix == ".webp"
        
        with Image.open(result) as img:
            assert img.width <= 400
            assert img.height <= 400
            assert img.format == "WEBP"

    def test_process_image_keeps_small_image(self, temp_cache_dir):
        """Test that small images are not upscaled."""
        img_path = Path(temp_cache_dir) / "small.jpg"
        img = Image.new("RGB", (200, 150), color="green")
        img.save(img_path, format="JPEG")
        
        result = process_image(img_path, temp_cache_dir, max_dim=400)
        
        assert result is not None
        with Image.open(result) as img:
            assert img.width == 200
            assert img.height == 150

    def test_process_image_converts_rgba_to_rgb(self, temp_cache_dir, sample_image_png):
        """Test that RGBA images are converted to RGB with white background."""
        result = process_image(sample_image_png, temp_cache_dir, max_dim=400)
        
        assert result is not None
        with Image.open(result) as img:
            assert img.mode == "RGB"
            assert img.format == "WEBP"

    def test_process_image_handles_corrupted_file(self, temp_cache_dir):
        """Test that corrupted images are handled gracefully."""
        bad_path = Path(temp_cache_dir) / "bad.jpg"
        bad_path.write_bytes(b"not an image")
        
        result = process_image(bad_path, temp_cache_dir)
        assert result is None


# Cache tests
class TestImageCache:
    @pytest.mark.asyncio
    async def test_get_or_download_returns_none_when_not_cached(self, temp_cache_dir):
        """Test that get_or_download returns None for uncached images."""
        cache = ImageCache(cache_dir=temp_cache_dir, max_concurrent=1)
        
        result = await cache.get_or_download("http://example.com/image.jpg", "test-key")
        assert result is None

    @pytest.mark.asyncio
    async def test_get_or_download_schedules_background_download(self, temp_cache_dir):
        """Test that get_or_download schedules a background task."""
        cache = ImageCache(cache_dir=temp_cache_dir, max_concurrent=1)
        
        # Create a real image file for the mock to return
        downloaded_path = Path(temp_cache_dir) / "downloaded.jpg"
        img = Image.new("RGB", (800, 600), color="red")
        img.save(downloaded_path, format="JPEG")
        
        with patch('server.images.cache.download_image', new_callable=AsyncMock) as mock_download:
            mock_download.return_value = downloaded_path
            
            result = await cache.get_or_download("http://example.com/image.jpg", "test-key")
            assert result is None  # Not immediately available
            
            # Wait for background task
            await asyncio.sleep(0.2)
            
            # Check cache was populated
            cached_path = cache.get_cached_path("test-key")
            assert cached_path is not None
            assert cached_path.exists()

    @pytest.mark.asyncio
    async def test_get_or_download_returns_key_when_cached(self, temp_cache_dir):
        """Test that get_or_download returns key for already cached images."""
        cache = ImageCache(cache_dir=temp_cache_dir, max_concurrent=1)
        
        # Pre-populate cache
        cache_path = Path(temp_cache_dir) / "test-key.webp"
        cache_path.write_bytes(b"fake webp data")
        
        result = await cache.get_or_download("http://example.com/image.jpg", "test-key")
        assert result == "test-key"

    @pytest.mark.asyncio
    async def test_get_or_download_deduplicates_concurrent_requests(self, temp_cache_dir):
        """Test that concurrent requests for same URL are deduplicated."""
        cache = ImageCache(cache_dir=temp_cache_dir, max_concurrent=1)
        
        # Create a real image file for the mock to return
        downloaded_path = Path(temp_cache_dir) / "downloaded.jpg"
        img = Image.new("RGB", (800, 600), color="red")
        img.save(downloaded_path, format="JPEG")
        
        with patch('server.images.cache.download_image', new_callable=AsyncMock) as mock_download:
            mock_download.return_value = downloaded_path
            
            # Fire multiple concurrent requests
            await asyncio.gather(
                cache.get_or_download("http://example.com/image.jpg", "test-key"),
                cache.get_or_download("http://example.com/image.jpg", "test-key"),
                cache.get_or_download("http://example.com/image.jpg", "test-key"),
            )
            
            # Wait for background task
            await asyncio.sleep(0.2)
            
            # Should only download once
            assert mock_download.call_count == 1

    @pytest.mark.asyncio
    async def test_retry_with_exponential_backoff(self, temp_cache_dir):
        """Test that failed downloads are retried with exponential backoff."""
        cache = ImageCache(cache_dir=temp_cache_dir, max_concurrent=1, max_retries=3, base_backoff=0.01)
        
        with patch('server.images.cache.download_image', new_callable=AsyncMock) as mock_download:
            mock_download.side_effect = Exception("Network error")
            
            await cache.get_or_download("http://example.com/image.jpg", "test-key")
            
            # Wait for all retries (with jitter up to 0.5s each, 3 retries = max ~1.5s)
            await asyncio.sleep(2.0)
            
            # Should have retried 3 times
            assert mock_download.call_count == 3

    @pytest.mark.asyncio
    async def test_wait_for_url(self, temp_cache_dir):
        """Test wait_for_url waits for download to complete."""
        cache = ImageCache(cache_dir=temp_cache_dir, max_concurrent=1)
        
        # Create a real image file for the mock to return
        downloaded_path = Path(temp_cache_dir) / "downloaded.jpg"
        img = Image.new("RGB", (800, 600), color="red")
        img.save(downloaded_path, format="JPEG")
        
        with patch('server.images.cache.download_image', new_callable=AsyncMock) as mock_download:
            mock_download.return_value = downloaded_path
            
            # Start download (don't create a task, just call it)
            await cache.get_or_download("http://example.com/image.jpg", "test-key")
            
            # Wait for it
            result = await cache.wait_for_url("http://example.com/image.jpg", timeout=5.0)
            assert result == "test-key"

    def test_get_image_cache_singleton(self, temp_cache_dir):
        """Test that get_image_cache returns singleton instance."""
        cache1 = get_image_cache(temp_cache_dir)
        cache2 = get_image_cache(temp_cache_dir)
        assert cache1 is cache2


# Integration test
class TestImageIntegration:
    @pytest.mark.asyncio
    async def test_full_download_process_cache_cycle(self, temp_cache_dir):
        """Test the full cycle: download -> process -> cache."""
        # Create a real test image
        img_path = Path(temp_cache_dir) / "source.jpg"
        img = Image.new("RGB", (800, 600), color="purple")
        img.save(img_path, format="JPEG")
        
        # Process it
        processed = process_image(img_path, temp_cache_dir, max_dim=400)
        assert processed is not None
        assert processed.exists()
        
        # Verify it's a valid WebP
        with Image.open(processed) as img:
            assert img.format == "WEBP"
            assert img.width <= 400
            assert img.height <= 400
        
        # Simulate cache
        cache = ImageCache(cache_dir=temp_cache_dir)
        cache_path = cache._get_cache_path("integration-test")
        processed.rename(cache_path)
        
        # Verify cache hit
        assert cache.get_cached_path("integration-test") == cache_path
        result = await cache.get_or_download("http://example.com/img.jpg", "integration-test")
        assert result == "integration-test"


if __name__ == "__main__":
    pytest.main([__file__, "-xvs"])
