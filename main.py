#!/usr/bin/env python3
import argparse
import asyncio
import logging
import signal
import sys
import threading
from datetime import UTC, date, datetime, timedelta

from config import Config
from models import Deal, NotificationMode, StoreConfig, WeeklySnapshot
from notifier import WebhookNotifier
from scrapers import create_scraper
from server.db.pool import init_pool
from server.scrapers.runner import ScraperAdapter, run_all_scrapers_sync
from storage import SQLiteStorage
from utils import compute_weekly_diff
from utils.diff import WeeklyDiff
from utils.strain_match import ResolutionStats, StrainResolver, enrich_deals


def setup_logging(level: str):
    logging.basicConfig(
        level=getattr(logging, level.upper(), logging.INFO),
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
    )


def store_is_due(store: StoreConfig, last_scrape_at: datetime | None, now: datetime) -> bool:
    """Whether a store is due for scraping under its per-store interval.

    A store with no ``scrape_interval_hours`` is always due (scraped every run).
    Otherwise it is due only when it has never been scraped or the interval has
    elapsed. This is a throttle, not change detection: it avoids re-fetching a
    slow-moving store more often than configured, trading a little freshness for
    speed. Dispensaries and deal-heavy stores leave the interval unset.
    """
    interval = getattr(store, "scrape_interval_hours", None)
    if not interval:
        return True
    if last_scrape_at is None:
        return True
    if last_scrape_at.tzinfo is None:
        last_scrape_at = last_scrape_at.replace(tzinfo=UTC)
    return now - last_scrape_at >= timedelta(hours=float(interval))


def store_is_due_initial(
    store: StoreConfig,
    last_scrape_at: datetime | None,
    now: datetime,
    window_hours: int = 1,
    product_count: int = 0,
) -> bool:
    """Whether a store should be scraped on initial/on-launch run.

    Unlike the scheduled throttle, this only skips stores scraped within
    the last `window_hours` (default 1 hour) to avoid re-scraping right
    after a container restart.

    A store with nothing saved is never skipped, however recently it was
    scraped. A scrape that recorded zero products — a block, a timeout, a
    fetch that returned an empty menu — still stamps the store as fresh, and
    the throttle would then hold it empty until the window elapsed, so the
    store silently disappears from the dashboard. Skipping is only safe once
    the store actually has a menu.

    ``product_count`` defaults to 0 so a caller that does not know the store's
    size gets the safe answer (scrape it) rather than a silent skip.
    """
    if last_scrape_at is None:
        return True
    if product_count <= 0:
        return True
    if last_scrape_at.tzinfo is None:
        last_scrape_at = last_scrape_at.replace(tzinfo=UTC)
    return now - last_scrape_at >= timedelta(hours=window_hours)


class DispoDeals:
    def __init__(self, config: Config):
        self.config = config
        self.storage = SQLiteStorage()
        self.notifier = WebhookNotifier(config, self.storage)
        self.running = True
        # Strains are optional: when Leafly is disabled the app behaves exactly
        # as it did before the integration was added.
        self.strain_resolver = self._build_strain_resolver()

        signal.signal(signal.SIGINT, self._signal_handler)
        signal.signal(signal.SIGTERM, self._signal_handler)

    def _build_strain_resolver(self) -> StrainResolver | None:
        leafly = getattr(self.config, "leafly", None)
        if not leafly or not leafly.enabled:
            logging.getLogger(__name__).info("Leafly strain import disabled")
            return None

        from utils.leafly import LeaflyClient

        client = LeaflyClient(
            search_endpoint=leafly.search_endpoint,
            site_url=leafly.site_url,
            timeout=leafly.timeout,
            max_retries=leafly.max_retries,
            request_delay_seconds=leafly.request_delay_seconds,
        )
        return StrainResolver(
            storage=self.storage,
            client=client,
            enabled=True,
            categories=list(leafly.categories),
            match_threshold=leafly.match_threshold,
            cache_days=leafly.cache_days,
        )

    def _signal_handler(self, signum, frame):
        logging.getLogger(__name__).info("Shutdown signal received")
        self.running = False

    def should_skip_initial_run(self, window_hours: int = 6) -> bool:
        """Check if a scrape was done within the last `window_hours`."""
        last_scrape = self.storage.get_most_recent_scrape_time()
        if not last_scrape:
            return False
        now = datetime.now(UTC)
        # Make last_scrape timezone-aware if it isn't
        if last_scrape.tzinfo is None:
            last_scrape = last_scrape.replace(tzinfo=UTC)
        elapsed = now - last_scrape
        if elapsed < timedelta(hours=window_hours):
            logging.getLogger(__name__).info(
                "Last scrape was %.1f hours ago (within %dh window), skipping initial run",
                elapsed.total_seconds() / 3600, window_hours
            )
            return True
        return False

    def run_once(self, initial_run: bool = False) -> bool:
        logger = logging.getLogger(__name__)
        logger.info("Starting dispo-deals run (initial_run=%s)", initial_run)

        all_new_deals = []
        store_results = {}

        # Collect stores to scrape
        stores_to_scrape = []
        for store in self.config.get_enabled_stores():
            now = datetime.now(UTC)
            last_scrape = self.storage.get_store_last_scrape(store.id)
            
            if initial_run:
                # On initial run: skip only stores scraped within the last
                # hour, and never one with nothing saved, or a scrape that
                # came back empty would leave the store stuck that way.
                saved_products = self.storage.count_store_products(store.id)
                if not store_is_due_initial(
                    store, last_scrape, now, window_hours=1,
                    product_count=saved_products,
                ):
                    if last_scrape is not None:
                        if last_scrape.tzinfo is None:
                            last_scrape = last_scrape.replace(tzinfo=UTC)
                        ago = (now - last_scrape).total_seconds() / 3600
                    else:
                        ago = 0.0
                    logger.info(
                        f"Skipping {store.name} on initial run: scraped {ago:.1f}h ago "
                        f"(within 1h initial-run window) with {saved_products} products saved"
                    )
                    store_results[store.id] = {"deals": [], "error": None, "skipped": True}
                    continue
            else:
                # Scheduled run: always scrape all stores (ignore per-store throttle)
                pass

            stores_to_scrape.append((store, now, last_scrape))

        if not stores_to_scrape:
            logger.info("No stores to scrape")
            return True

        # Create scrapers and adapters for parallel execution
        logger.info(f"Scraping {len(stores_to_scrape)} stores in parallel...")
        scrapers = []
        store_now_map = {}
        store_last_scrape_map = {}
        
        for store, now, last_scrape in stores_to_scrape:
            scraper = create_scraper(store, self.config)
            adapter = ScraperAdapter(scraper)
            scrapers.append(adapter)
            store_now_map[store.id] = now
            store_last_scrape_map[store.id] = last_scrape

        # Run all scrapers in parallel
        scrape_results = run_all_scrapers_sync(scrapers, max_workers=10)

        # Process results sequentially (enrichment, storage, etc.)
        for result in scrape_results:
            store_id = result.store_id
            now = store_now_map[store_id]
            last_scrape = store_last_scrape_map[store_id]
            store = self.config.get_store(store_id)
            
            if not store:
                logger.warning(f"Store {store_id} not found in config, skipping")
                continue

            if result.errors:
                error_msg = "; ".join(result.errors)
                logger.error(f"Error scraping {store.name}: {error_msg}")
                store_results[store_id] = {"deals": [], "error": error_msg}
                continue

            deals = result.deals

            if not deals:
                logger.warning(f"No deals found for {store.name}")
                store_results[store_id] = {"deals": [], "error": "No deals found"}
                # Still stamp the scrape time so we don't keep retrying empty stores
                self.storage.set_store_last_scrape(store_id, now)
                continue

            self._enrich_strains(deals)

            new_deals = self._process_deals(store, deals)
            all_new_deals.extend(new_deals)
            store_results[store_id] = {"deals": new_deals, "error": None}

            self._save_weekly_snapshot(store, deals)

            # Stamp a successful scrape so the throttle can skip it next run.
            self.storage.set_store_last_scrape(store_id, now)

        if all_new_deals:
            self._send_notifications(store_results)

        self._maybe_send_weekly_summary(store_results)

        # Sync cross-store favorites: when a store starts carrying a favorited product,
        # auto-add the favorite at the new store
        self._sync_cross_store_favorites()

        logger.info(f"Run complete. Found {len(all_new_deals)} new deals across {len(store_results)} stores")
        return True

    def _enrich_strains(self, deals: list[Deal]) -> ResolutionStats:
        """Match each product to a Leafly strain and stamp the name onto it."""
        if not self.strain_resolver:
            return ResolutionStats()

        stats = ResolutionStats()
        enrich_deals(deals, self.strain_resolver, stats)
        count = stats.as_dict()
        logging.getLogger(__name__).info(
            "Strain enrichment: %(resolved)s/%(looked_up)s products matched, "
            "%(api_calls)s Leafly requests, %(from_cache)s from cache",
            count,
        )
        return stats

    def import_strains(self) -> bool:
        """Backfill strains for products already stored.

        Products are keyed by their strain candidate, so this costs roughly one
        API call per distinct strain rather than per product; already-matched and
        already-missed candidates are served from the SQLite cache.
        """
        logger = logging.getLogger(__name__)
        if not self.strain_resolver:
            logger.error("Leafly strain import is unavailable (disabled in config)")
            return False

        deals = self.storage.get_deals_missing_strain(limit=100000)
        logger.info("Backfilling strains for %s products without a strain", len(deals))

        stats = ResolutionStats()
        updated = 0
        for deal in deals:
            strain = self.strain_resolver.resolve_for_product(
                deal.name, brand=deal.brand, category=deal.category
            )
            stats.record(deal.name, strain is not None)
            if strain and self.storage.set_deal_strain(deal.hash, strain.name):
                updated += 1

        logger.info(
            "Strain backfill complete: %s of %s matched, %s deals updated "
            "(%s cached strains, %s cached misses)",
            stats.resolved, stats.looked_up, updated,
            self.storage.count_strains(), self.storage.count_strain_misses(),
        )
        return True

    def enrich_strains(self, limit: int = 2000) -> bool:
        """Fill in flavours and the full description from each strain's page.

        Leafly's search endpoint returns effects, terpenes and potency but never
        flavours, so a second request per strain is what makes the imported
        profiles complete. Only strains missing flavours are fetched, and the
        results overwrite the cached profile.
        """
        logger = logging.getLogger(__name__)
        client = getattr(self.strain_resolver, "client", None)
        if not self.strain_resolver or not client:
            logger.error("Leafly strain import is unavailable (disabled in config)")
            return False

        pending = self.storage.get_strains_needing_detail(limit)
        logger.info("Enriching %s strains with detail-page data", len(pending))

        enriched = 0
        for strain in pending:
            if not strain.slug:
                continue
            try:
                detail = client.get_strain_by_slug(strain.slug)
            except Exception as e:
                logger.warning("Failed to fetch detail for %s: %s", strain.slug, e)
                continue
            if not detail:
                continue
            if self.storage.save_strain(client.merge_strain(strain, detail)):
                enriched += 1

        logger.info("Strain enrichment complete: %s of %s strains enriched", enriched, len(pending))
        return True

    def _process_deals(self, store: StoreConfig, deals: list[Deal]) -> list[Deal]:
        """Track every product, but only return the ones worth notifying about.

        Every product is persisted so the dashboard can browse the full menu,
        while `new_deals` stays restricted to genuine discounts. Without that
        split, the first run after a store starts reporting undiscounted stock
        would blast its whole catalogue to the webhook.
        """
        new_deals = []
        for deal in deals:
            if self.storage.is_new_deal(deal, self.config.deduplication.re_notify_on_deeper_discount):
                self.storage.save_seen_deal(deal)
                if deal.is_deal:
                    new_deals.append(deal)
            else:
                self.storage.update_seen_deal(deal, notify=False)
            # Record price history for every product so we can chart trends
            self.storage.record_price_history(deal)
            # Pre-warm image cache in background
            self._schedule_image_download(store, deal)
        return new_deals

    def _schedule_image_download(self, store: StoreConfig, deal: Deal) -> None:
        """Schedule background image download for a deal."""
        if not deal.image_url:
            return
        try:
            from server.images.cache import get_image_cache
            cache = get_image_cache(self.config.images.cache_dir)
            # Skip if already cached; avoids redundant downloads and the
            # unnecessary rename that _download_with_retry performs even when
            # the destination file already exists.
            if cache.get_cached_path(deal.dedupe_key) is not None:
                return
            # Run in a background thread with its own event loop so the
            # synchronous scraper isn't blocked by network I/O.  asyncio.create_task()
            # cannot be used here because run_once() has no running event loop.
            def _download():
                try:
                    asyncio.run(cache._download_with_retry(deal.image_url, deal.dedupe_key))
                except Exception as e:
                    logger.warning(f"Image download failed for {deal.dedupe_key}: {e}")
            threading.Thread(target=_download, daemon=True).start()
        except Exception as e:
            logger.warning(f"Failed to schedule image download for {deal.dedupe_key}: {e}")

    def _save_weekly_snapshot(self, store: StoreConfig, deals: list[Deal]):
        today = date.today()
        week_start = today - timedelta(days=today.weekday())

        # Always refresh the current week's snapshot after a successful scrape
        # so out-of-stock removals and new arrivals are reflected.  The previous
        # week's snapshot is retained separately for diff/comparison purposes.
        # The min_items_for_snapshot threshold guards against saving an
        # incomplete scrape, not against refreshing an existing one.
        snapshot = WeeklySnapshot(
            store_id=store.id,
            week_start=week_start,
            items=deals,
        )
        self.storage.save_weekly_snapshot(snapshot)

    def _send_notifications(self, store_results: dict):
        for store in self.config.get_webhook_stores():
            result = store_results.get(store.id, {})
            new_deals = result.get("deals", [])
            error = result.get("error")

            if error or not new_deals:
                continue

            if store.notification_mode == NotificationMode.PER_STORE:
                weekly_diff = self._get_weekly_diff(store)
                self.notifier.send_store_notification(store, new_deals, weekly_diff)
            else:
                for deal in new_deals:
                    self.notifier.send_product_notification(store, deal)

    def _get_weekly_diff(self, store: StoreConfig) -> WeeklyDiff | None:
        today = date.today()
        week_start = today - timedelta(days=today.weekday())
        prev_week_start = week_start - timedelta(weeks=1)

        current_snapshot = self.storage.get_weekly_snapshot(store.id, week_start)
        prev_snapshot = self.storage.get_weekly_snapshot(store.id, prev_week_start)

        if not current_snapshot:
            return None

        if not prev_snapshot:
            return compute_weekly_diff(current_snapshot.items, [])

        return compute_weekly_diff(current_snapshot.items, prev_snapshot.items)

    def _maybe_send_weekly_summary(self, store_results: dict):
        """Send each store's weekly menu digest, once per week, on the send day.

        This is a separate stream from the new-deal alerts: a digest goes out on
        a fixed weekday with every item marked new or carried over from last
        week, whereas a deal alert fires the moment a discount appears. The
        week is claimed from storage *before* the message is sent, so a crash,
        a retry, or another run later the same week cannot repeat it.
        """
        logger = logging.getLogger(__name__)
        weekly = self.config.weekly_menu
        if not weekly.enabled:
            return

        today = date.today()
        if today.weekday() != weekly.send_day:
            return

        week_start = today - timedelta(days=today.weekday())
        prev_week_start = week_start - timedelta(weeks=1)

        for store in self.config.get_webhook_stores():
            # A store whose scrape failed has no trustworthy snapshot this week.
            if store_results.get(store.id, {}).get("error"):
                continue

            # On the very first week there is no previous menu, so every item
            # would be marked new and the digest would carry no information.
            if weekly.require_previous_week:
                if not self.storage.get_weekly_snapshot(store.id, prev_week_start):
                    continue

            # Compute the diff BEFORE claiming the week: if there's nothing to
            # send, don't consume the claim.  The claim is also released if the
            # webhook send fails, so a transient outage doesn't permanently lose
            # the week's digest.
            diff = self._get_weekly_diff(store)
            if diff is None:
                continue

            if diff.new_count == 0 and diff.carryover_count == 0:
                continue

            if not self.storage.claim_weekly_summary(store.id, week_start):
                continue

            if self.notifier.send_weekly_summary(store, diff):
                logger.info(
                    "Sent weekly menu digest for %s (%s new, %s carryover)",
                    store.name, diff.new_count, diff.carryover_count,
                )
            else:
                logger.warning("Failed to send weekly menu digest for %s", store.name)
                # Release the claim so the next run can retry delivery.
                self.storage.release_weekly_summary(store.id, week_start)

    def _sync_cross_store_favorites(self):
        """Sync cross-store favorites after scrape.
        
        When a store starts carrying a product that's favorited at another store,
        auto-add the favorite at the new store. Uses the same cross_store_key
        logic as the dashboard/API.
        """
        logger = logging.getLogger(__name__)
        try:
            # Get all unique cross_store_keys from existing favorites
            fav_keys = set()
            with self.storage._get_connection() as conn:
                rows = conn.execute(
                    "SELECT DISTINCT cross_store_key FROM favorites WHERE cross_store_key IS NOT NULL"
                ).fetchall()
                fav_keys = {row[0] for row in rows}
            
            if not fav_keys:
                return
            
            # Get all current products grouped by cross_store_key
            product_keys = {}
            with self.storage._get_connection() as conn:
                rows = conn.execute("""
                    SELECT store_id, product_id, name, brand, category, weight
                    FROM seen_deals
                    WHERE in_stock = 1
                """).fetchall()
                
                for row in rows:
                    store_id, product_id, name, brand, category, weight = row
                    key = f"{(name or '').strip().lower()}|{(brand or '').strip().lower()}|{(category or '').strip().lower()}|{(weight or '').strip().lower().replace(' ', '')}"
                    if key in fav_keys:
                        product_keys.setdefault(key, []).append((store_id, product_id))
            
            # For each favorited key, add favorites at stores that don't have it yet
            added_count = 0
            now = datetime.now(UTC).isoformat()
            with self.storage._get_connection() as conn:
                for key, stores in product_keys.items():
                    existing_favs = set()
                    for store_id, product_id in stores:
                        # Check if already favorited at this store
                        row = conn.execute(
                            "SELECT 1 FROM favorites WHERE store_id = ? AND product_id = ?",
                            (store_id, product_id)
                        ).fetchone()
                        if row:
                            existing_favs.add((store_id, product_id))
                    
                    # Add missing favorites
                    for store_id, product_id in stores:
                        if (store_id, product_id) not in existing_favs:
                            conn.execute(
                                "INSERT OR REPLACE INTO favorites (store_id, product_id, cross_store_key, created_at) VALUES (?, ?, ?, ?)",
                                (store_id, product_id, key, now),
                            )
                            added_count += 1
                            logger.info(f"Auto-favorited {product_id} at {store_id} (cross-store sync)")
                    
                    if added_count:
                        conn.commit()
                        logger.info(f"Cross-store favorite sync: added {added_count} favorites")
                        
        except Exception as e:
            logger.warning(f"Cross-store favorite sync failed: {e}")

    def run_scheduler(self):
        import time

        import schedule

        schedule.every().day.at("06:00").do(self.run_once)
        schedule.every().day.at("12:00").do(self.run_once)
        schedule.every().day.at("18:00").do(self.run_once)
        schedule.every().day.at("00:00").do(self.run_once)

        logging.getLogger(__name__).info("Scheduler started. Press Ctrl+C to stop.")

        while self.running:
            schedule.run_pending()
            time.sleep(60)


def main():
    parser = argparse.ArgumentParser(description="Dispo Deals Notifier")
    parser.add_argument("--config", default="config.yaml", help="Path to config file")
    parser.add_argument("--once", action="store_true", help="Run once and exit")
    parser.add_argument("--dry-run", action="store_true", help="Dry run (no webhook sends)")
    parser.add_argument("--store", help="Run for specific store ID only")
    parser.add_argument("--test-webhook", action="store_true", help="Send test webhook")
    parser.add_argument(
        "--import-strains",
        action="store_true",
        help="Import Leafly strain data for products already in the database, then exit",
    )
    parser.add_argument(
        "--enrich-strains",
        action="store_true",
        help="Fetch full profiles (flavours, description) for cached strains, then exit",
    )
    parser.add_argument(
        "--no-enrich",
        action="store_true",
        help="With --import-strains, skip fetching full strain profiles",
    )
    parser.add_argument(
        "--strain-status",
        action="store_true",
        help="Report how many products carry a Leafly strain, then exit",
    )
    args = parser.parse_args()

    config = Config.load(args.config)
    if args.dry_run:
        config.dry_run = True

    if args.store:
        config.stores = [s for s in config.stores if s.id == args.store]
        if not config.stores:
            print(f"Store not found: {args.store}")
            return 1

    setup_logging(config.log_level)

    # Initialize the connection pool at startup
    init_pool()

    app = DispoDeals(config)

    if args.test_webhook:
        from models import Deal
        test_deal = Deal(
            store_id="culture-akron",
            product_id="test",
            name="Test Deal - Blue Dream",
            category="Flower",
            original_price=50.0,
            sale_price=35.0,
            discount_pct=30.0,
            image_url="",
            product_url="https://dutchie.com/stores/culture-cannabis-club-akron",
        )
        store = config.get_store("culture-akron") or config.stores[0]
        app.notifier.send_product_notification(store, test_deal)
        print("Test webhook sent")
        return 0

    if args.strain_status:
        print_strain_status(app.storage)
        return 0

    if args.enrich_strains:
        return 0 if app.enrich_strains() else 1

    if args.import_strains:
        if not app.import_strains():
            return 1
        if args.no_enrich:
            return 0
        return 0 if app.enrich_strains() else 1

    if args.once:
        success = app.run_once(initial_run=True)
        return 0 if success else 1
    else:
        # On scheduler startup, skip initial run if a scrape was done recently
        if app.should_skip_initial_run(window_hours=6):
            logging.getLogger(__name__).info("Skipping initial scrape, waiting for next scheduled run")
        else:
            logging.getLogger(__name__).info("No recent scrape found, running initial scrape")
            app.run_once(initial_run=True)
        app.run_scheduler()
        return 0


def print_strain_status(storage: SQLiteStorage):
    """Summarise strain coverage so an import can be checked without SQL."""
    conn = storage._get_connection()
    try:
        total = conn.execute("SELECT COUNT(*) FROM seen_deals").fetchone()[0]
        with_strain = conn.execute(
            "SELECT COUNT(*) FROM seen_deals WHERE strain_name IS NOT NULL AND strain_name != ''"
        ).fetchone()[0]
        per_store = conn.execute("""
            SELECT store_id,
                   COUNT(*) AS products,
                   SUM(CASE WHEN strain_name IS NOT NULL AND strain_name != '' THEN 1 ELSE 0 END) AS matched
            FROM seen_deals
            GROUP BY store_id
            ORDER BY products DESC
        """).fetchall()
    finally:
        conn.close()

    pct = (with_strain / total * 100) if total else 0.0
    print(f"Products with a strain: {with_strain} / {total} ({pct:.1f}%)")
    print(f"Cached strains:         {storage.count_strains()}")
    print(f"Cached misses:          {storage.count_strain_misses()}")
    print(f"Fresh strains:          {storage.count_fresh_strains()}")
    print("\nBy store:")
    for row in per_store:
        store_pct = (row["matched"] / row["products"] * 100) if row["products"] else 0.0
        print(
            f"  {row['store_id']:<20} {row['matched']:>5} / {row['products']:<5} "
            f"({store_pct:.1f}%)"
        )


if __name__ == "__main__":
    sys.exit(main())
