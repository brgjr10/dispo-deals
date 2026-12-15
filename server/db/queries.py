import sqlite3
from datetime import UTC, datetime, timedelta
from typing import TypedDict

from server.db.pool import get_pool


class DealRow(TypedDict):
    """TypedDict representing a row from seen_deals table with all fields."""
    hash: str
    store_id: str
    product_id: str
    name: str
    category: str
    original_price: float
    sale_price: float
    discount_pct: float
    max_discount_pct: float
    image_url: str
    product_url: str
    in_stock: int
    thc_pct: float | None
    cbd_pct: float | None
    weight: str | None
    brand: str | None
    strain_name: str | None
    first_seen: str
    last_notified: str
    notify_count: int
    dedupe_key: str
    cross_store_key: str
    last_seen_at: str
    dominant_color: str | None


def get_current_menu(
    conn: sqlite3.Connection | None = None,
    store_id: str = "",
    limit: int = 100,
    offset: int = 0
) -> list[DealRow]:
    """
    Return only in-stock deals seen within last 30 days, newest first.

    Uses the partial index idx_seen_deals_last_seen for efficient filtering.
    The cross_store_key and dedupe_key are computed in SQL to match the
    application's deduplication logic.
    
    If conn is None, acquires a connection from the pool.
    """
    if conn is None:
        pool = get_pool()
        with pool.acquire_cm() as conn:
            return _get_current_menu_impl(conn, store_id, limit, offset)
    return _get_current_menu_impl(conn, store_id, limit, offset)


def _get_current_menu_impl(
    conn: sqlite3.Connection,
    store_id: str,
    limit: int,
    offset: int
) -> list[DealRow]:
    """Internal implementation that uses the provided connection."""
    cutoff = (datetime.now(UTC) - timedelta(days=30)).isoformat()

    query = """
        SELECT
            hash,
            store_id,
            product_id,
            name,
            category,
            original_price,
            sale_price,
            discount_pct,
            max_discount_pct,
            image_url,
            product_url,
            in_stock,
            thc_pct,
            cbd_pct,
            weight,
            brand,
            strain_name,
            first_seen,
            last_notified,
            notify_count,
            -- dedupe_key: store-specific unique key for deduplication
            store_id || '|' || product_id AS dedupe_key,
            -- cross_store_key: cross-store deduplication key (normalized)
            lower(name) || '|' || lower(brand) || '|' || lower(category) || '|' || REPLACE(lower(weight), ' ', '') AS cross_store_key,
            last_notified AS last_seen_at,
            -- dominant_color: extracted from product image for LQIP placeholder
            dominant_color
        FROM seen_deals
        WHERE store_id = ?
          AND in_stock = 1
          AND last_notified >= ?
        ORDER BY last_notified DESC
        LIMIT ? OFFSET ?
    """

    rows = conn.execute(query, (store_id, cutoff, limit, offset)).fetchall()
    return [DealRow(**dict(row)) for row in rows]
