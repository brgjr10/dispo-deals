import asyncio
import sys
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

# Add the project root to the path
sys.path.insert(0, "/home/brgjr10/dispo-deals")

from models import Deal, StoreConfig
from server.scrapers.runner import run_all_scrapers, ScraperAdapter
from scrapers.base import ScrapeResult, ScraperProtocol


class MockScraper:
    """Mock scraper implementing ScraperProtocol for testing."""
    
    def __init__(self, store_id: str, deals_count: int = 5, should_fail: bool = False, error_msg: str = "Scraping failed"):
        self.store_id = store_id
        self._deals_count = deals_count
        self._should_fail = should_fail
        self._error_msg = error_msg
    
    async def scrape(self) -> ScrapeResult:
        if self._should_fail:
            return ScrapeResult(store_id=self.store_id, deals=[], errors=[self._error_msg])
        # Create mock deals
        deals = [
            Deal(
                store_id=self.store_id,
                product_id=f"prod{i}",
                name=f"Product {i}",
                category="Flower",
                original_price=50.0,
                sale_price=35.0,
                discount_pct=30.0,
                image_url="",
                product_url=f"https://example.com/prod{i}",
            )
            for i in range(self._deals_count)
        ]
        return ScrapeResult(store_id=self.store_id, deals=deals, errors=[])


def test_scrape_result_dataclass():
    """Test ScrapeResult dataclass creation and fields."""
    deals = [
        Deal(
            store_id="test-store",
            product_id="prod1",
            name="Product 1",
            category="Flower",
            original_price=50.0,
            sale_price=35.0,
            discount_pct=30.0,
            image_url="",
            product_url="https://example.com/prod1",
        )
    ]
    result = ScrapeResult(store_id="test-store", deals=deals, errors=["error1", "error2"])
    assert result.store_id == "test-store"
    assert result.deals_count == 1
    assert result.errors == ["error1", "error2"]
    assert result.deals == deals
    
    # Test with empty errors and deals
    result = ScrapeResult(store_id="test-store", deals=[], errors=[])
    assert result.errors == []
    assert result.deals_count == 0


def test_scraper_protocol():
    """Test that ScraperProtocol is defined with required structure."""
    # Verify the protocol exists and can be used for structural subtyping
    assert ScraperProtocol is not None
    
    # Create a class that implements the protocol
    class TestScraper:
        store_id = "test"
        async def scrape(self) -> ScrapeResult:
            return ScrapeResult(store_id="test", deals=[], errors=[])
    
    # This should not raise if the class matches the protocol
    scraper: ScraperProtocol = TestScraper()
    assert scraper.store_id == "test"


@pytest.mark.asyncio
async def test_run_all_scrapers_parallel():
    """Test that run_all_scrapers runs scrapers in parallel and returns results."""
    # Create mock scrapers
    scrapers = [
        MockScraper("store1", deals_count=5),
        MockScraper("store2", deals_count=3),
        MockScraper("store3", deals_count=7),
    ]
    
    results = await run_all_scrapers(scrapers, max_workers=10)
    
    assert len(results) == 3
    assert {r.store_id for r in results} == {"store1", "store2", "store3"}
    
    # Verify all succeeded
    for r in results:
        assert r.errors == []
    
    # Verify deals counts
    result_dict = {r.store_id: r.deals_count for r in results}
    assert result_dict["store1"] == 5
    assert result_dict["store2"] == 3
    assert result_dict["store3"] == 7


@pytest.mark.asyncio
async def test_run_all_scrapers_partial_failure():
    """Test that run_all_scrapers handles partial failures gracefully."""
    scrapers = [
        MockScraper("store1", deals_count=5),
        MockScraper("store2", deals_count=0, should_fail=True, error_msg="Connection timeout"),
        MockScraper("store3", deals_count=7),
    ]
    
    results = await run_all_scrapers(scrapers, max_workers=10)
    
    assert len(results) == 3
    
    # Verify successful scrapers
    store1_result = next(r for r in results if r.store_id == "store1")
    assert store1_result.deals_count == 5
    assert store1_result.errors == []
    
    store3_result = next(r for r in results if r.store_id == "store3")
    assert store3_result.deals_count == 7
    assert store3_result.errors == []
    
    # Verify failed scraper
    store2_result = next(r for r in results if r.store_id == "store2")
    assert store2_result.deals_count == 0
    assert store2_result.errors == ["Connection timeout"]


@pytest.mark.asyncio
async def test_run_all_scrapers_concurrency_limit():
    """Test that max_workers limits concurrency via semaphore."""
    # Track concurrent executions
    concurrent_count = 0
    max_concurrent = 0
    lock = asyncio.Lock()
    
    class ConcurrencyTrackingScraper:
        def __init__(self, store_id: str):
            self.store_id = store_id
        
        async def scrape(self) -> ScrapeResult:
            nonlocal concurrent_count, max_concurrent
            async with lock:
                concurrent_count += 1
                max_concurrent = max(max_concurrent, concurrent_count)
            await asyncio.sleep(0.05)  # Simulate work
            async with lock:
                concurrent_count -= 1
            return ScrapeResult(store_id=self.store_id, deals=[], errors=[])
    
    # Create 10 scrapers but limit to max_workers=3
    scrapers = [ConcurrencyTrackingScraper(f"store{i}") for i in range(10)]
    
    await run_all_scrapers(scrapers, max_workers=3)
    
    # Should never exceed max_workers concurrent
    assert max_concurrent <= 3


@pytest.mark.asyncio
async def test_run_all_scrapers_empty_list():
    """Test that run_all_scrapers handles empty scraper list."""
    results = await run_all_scrapers([], max_workers=10)
    assert results == []


@pytest.mark.asyncio
async def test_run_all_scrapers_exception_handling():
    """Test that exceptions in scrapers are caught and logged as errors."""
    
    class ExceptionScraper:
        def __init__(self, store_id: str):
            self.store_id = store_id
        
        async def scrape(self) -> ScrapeResult:
            raise ValueError("Unexpected error")
    
    scrapers = [
        ExceptionScraper("store1"),
        MockScraper("store2", deals_count=5),
    ]
    
    results = await run_all_scrapers(scrapers, max_workers=10)
    
    assert len(results) == 2
    
    store1_result = next(r for r in results if r.store_id == "store1")
    assert store1_result.deals_count == 0
    assert len(store1_result.errors) == 1
    assert "Unexpected error" in store1_result.errors[0]
    
    store2_result = next(r for r in results if r.store_id == "store2")
    assert store2_result.deals_count == 5
    assert store2_result.errors == []


@pytest.mark.asyncio
async def test_scraper_adapter():
    """Test that ScraperAdapter wraps a BaseScraper correctly."""
    from scrapers.base import BaseScraper
    from models import Deal, StoreConfig
    from config import Config
    
    # Create a mock BaseScraper
    class MockBaseScraper(BaseScraper):
        def __init__(self, store_id: str, deals_count: int = 3):
            store_config = StoreConfig(
                id=store_id,
                name=f"Test Store {store_id}",
                url="https://example.com",
                scraper="test",
                logo_url="",
            )
            config = Config()
            super().__init__(store_config, config)
            self._deals_count = deals_count
        
        def fetch_menu(self) -> list[Deal]:
            return [
                Deal(
                    store_id=self.store_config.id,
                    product_id=f"prod{i}",
                    name=f"Product {i}",
                    category="Flower",
                    original_price=50.0,
                    sale_price=35.0,
                    discount_pct=30.0,
                    image_url="",
                    product_url=f"https://example.com/prod{i}",
                )
                for i in range(self._deals_count)
            ]
        
        def fetch_logo(self):
            return None
    
    # Test adapter
    base_scraper = MockBaseScraper("test-store", deals_count=3)
    adapter = ScraperAdapter(base_scraper)
    
    assert adapter.store_id == "test-store"
    
    result = await adapter.scrape()
    assert result.store_id == "test-store"
    assert result.deals_count == 3
    assert result.errors == []
    assert len(result.deals) == 3


if __name__ == "__main__":
    pytest.main([__file__, "-xvs"])
