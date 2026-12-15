"""Parallel scraper runner using ThreadPoolExecutor + asyncio."""

import asyncio
import logging
from typing import Sequence

from scrapers.base import BaseScraper, ScrapeResult, ScraperProtocol

logger = logging.getLogger(__name__)


class ScraperAdapter:
    """Adapter to wrap synchronous BaseScraper into async ScraperProtocol."""
    
    def __init__(self, scraper: BaseScraper):
        self._scraper = scraper
    
    @property
    def store_id(self) -> str:
        return self._scraper.store_config.id
    
    async def scrape(self) -> ScrapeResult:
        """Run the synchronous fetch_menu in a thread pool."""
        loop = asyncio.get_event_loop()
        try:
            # Run the synchronous fetch_menu in a thread pool
            deals = await loop.run_in_executor(None, self._scraper.fetch_menu)
            return ScrapeResult(
                store_id=self.store_id,
                deals=deals,
                errors=[]
            )
        except Exception as e:
            logger.error(f"Scraper {self.store_id} raised exception: {e}")
            return ScrapeResult(
                store_id=self.store_id,
                deals=[],
                errors=[f"Scraper exception: {type(e).__name__}: {e}"]
            )


async def run_all_scrapers(
    scrapers: Sequence[ScraperProtocol],
    max_workers: int = 10,
) -> list[ScrapeResult]:
    """Run all scrapers in parallel with concurrency control.
    
    Args:
        scrapers: Sequence of scrapers implementing ScraperProtocol
        max_workers: Maximum number of concurrent scrapers (default: 10)
    
    Returns:
        List of ScrapeResult objects, one per scraper
    
    Errors from individual scrapers are captured in their ScrapeResult.errors
    and do not stop other scrapers from running.
    """
    if not scrapers:
        return []
    
    # Semaphore to limit concurrency
    semaphore = asyncio.Semaphore(max_workers)
    
    async def run_scraper(scraper: ScraperProtocol) -> ScrapeResult:
        async with semaphore:
            try:
                logger.debug(f"Starting scrape for {scraper.store_id}")
                result = await scraper.scrape()
                logger.debug(f"Completed scrape for {scraper.store_id}: {result.deals_count} deals, {len(result.errors)} errors")
                return result
            except Exception as e:
                logger.error(f"Scraper {scraper.store_id} raised exception: {e}")
                return ScrapeResult(
                    store_id=scraper.store_id,
                    deals=[],
                    errors=[f"Scraper exception: {type(e).__name__}: {e}"]
                )
    
    # Run all scrapers concurrently
    tasks = [run_scraper(scraper) for scraper in scrapers]
    results = await asyncio.gather(*tasks, return_exceptions=False)
    
    return list(results)


def run_all_scrapers_sync(
    scrapers: Sequence[ScraperProtocol],
    max_workers: int = 10,
) -> list[ScrapeResult]:
    """Synchronous wrapper for run_all_scrapers using asyncio.run.
    
    This is useful for calling from synchronous code (like the main run_once method).
    """
    return asyncio.run(run_all_scrapers(scrapers, max_workers))
