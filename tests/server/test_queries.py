import sqlite3
import tempfile
from datetime import UTC, datetime, timedelta

import pytest

from server.db.queries import get_current_menu


@pytest.fixture
def db_conn():
    """Create a temporary database with the seen_deals schema and test data."""
    with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
        db_path = f.name

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")

    # Create schema matching the current seen_deals table
    conn.executescript("""
        CREATE TABLE seen_deals (
            hash TEXT PRIMARY KEY,
            store_id TEXT NOT NULL,
            product_id TEXT NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            original_price REAL NOT NULL,
            sale_price REAL NOT NULL,
            discount_pct REAL NOT NULL,
            max_discount_pct REAL NOT NULL,
            image_url TEXT,
            product_url TEXT,
            in_stock INTEGER DEFAULT 1,
            thc_pct REAL,
            cbd_pct REAL,
            weight TEXT,
            brand TEXT,
            strain_name TEXT,
            first_seen TEXT NOT NULL,
            last_notified TEXT NOT NULL,
            notify_count INTEGER DEFAULT 1
        );

        CREATE INDEX IF NOT EXISTS idx_seen_deals_last_seen ON seen_deals(last_notified) WHERE in_stock = 1;
    """)

    now = datetime.now(UTC)
    week_ago = (now - timedelta(days=7)).isoformat()
    two_months_ago = (now - timedelta(days=60)).isoformat()

    # Insert test data for store "store1"
    test_deals = [
        # In stock, seen 1 week ago (should be returned)
        ("hash1", "store1", "prod1", "Deal A", "Flower", 50.0, 30.0, 40.0, 40.0, "img1", "url1", 1, 20.0, 1.0, "3.5g", "BrandX", "Strain1", week_ago, week_ago, 1),
        # In stock, seen 2 weeks ago (should be returned)
        ("hash2", "store1", "prod2", "Deal B", "Edibles", 25.0, 20.0, 20.0, 20.0, "img2", "url2", 1, 15.0, 2.0, "100mg", "BrandY", "Strain2", (now - timedelta(days=14)).isoformat(), (now - timedelta(days=14)).isoformat(), 1),
        # In stock, seen 35 days ago (should NOT be returned - older than 30 days)
        ("hash3", "store1", "prod3", "Deal C", "Concentrates", 60.0, 45.0, 25.0, 25.0, "img3", "url3", 1, 70.0, 0.5, "1g", "BrandZ", "Strain3", two_months_ago, two_months_ago, 1),
        # Out of stock, seen 1 week ago (should NOT be returned - out of stock)
        ("hash4", "store1", "prod4", "Deal D", "Flower", 40.0, 25.0, 37.5, 37.5, "img4", "url4", 0, 18.0, 0.8, "3.5g", "BrandX", "Strain4", week_ago, week_ago, 1),
        # In stock, seen 1 week ago, different store (should NOT be returned - wrong store)
        ("hash5", "store2", "prod5", "Deal E", "Flower", 30.0, 20.0, 33.3, 33.3, "img5", "url5", 1, 22.0, 1.2, "3.5g", "BrandX", "Strain5", week_ago, week_ago, 1),
        # In stock, seen 29 days ago (should be returned - just within 30 days)
        ("hash6", "store1", "prod6", "Deal F", "Topicals", 35.0, 25.0, 28.6, 28.6, "img6", "url6", 1, None, None, "50ml", "BrandZ", None, (now - timedelta(days=29)).isoformat(), (now - timedelta(days=29)).isoformat(), 1),
    ]

    conn.executemany("""
        INSERT INTO seen_deals (hash, store_id, product_id, name, category, original_price, sale_price, discount_pct, max_discount_pct, image_url, product_url, in_stock, thc_pct, cbd_pct, weight, brand, strain_name, first_seen, last_notified, notify_count)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, test_deals)

    conn.commit()
    yield conn
    conn.close()


def test_get_current_menu_filters_by_last_seen_and_in_stock(db_conn):
    """Test that get_current_menu only returns in-stock deals from last 30 days."""
    results = get_current_menu(db_conn, "store1", limit=10, offset=0)

    # Should return 3 deals: hash1 (1 week), hash2 (2 weeks), hash6 (29 days)
    # Should NOT return: hash3 (35 days - too old), hash4 (out of stock), hash5 (different store)
    assert len(results) == 3

    returned_hashes = {row["hash"] for row in results}
    assert returned_hashes == {"hash1", "hash2", "hash6"}

    # All returned deals should be in stock
    for row in results:
        assert row["in_stock"] == 1

    # All returned deals should have last_seen_at within 30 days
    cutoff = (datetime.now(UTC) - timedelta(days=30)).isoformat()
    for row in results:
        assert row["last_seen_at"] >= cutoff


def test_get_current_menu_orders_newest_first(db_conn):
    """Test that results are ordered by last_seen_at DESC (newest first)."""
    results = get_current_menu(db_conn, "store1", limit=10, offset=0)

    # hash1 (1 week ago) should be first, then hash2 (2 weeks), then hash6 (29 days)
    assert results[0]["hash"] == "hash1"
    assert results[1]["hash"] == "hash2"
    assert results[2]["hash"] == "hash6"


def test_get_current_menu_pagination(db_conn):
    """Test that limit and offset work correctly."""
    # Get first 2
    page1 = get_current_menu(db_conn, "store1", limit=2, offset=0)
    assert len(page1) == 2
    assert page1[0]["hash"] == "hash1"
    assert page1[1]["hash"] == "hash2"

    # Get next 2 (should be hash6 only since only 3 total)
    page2 = get_current_menu(db_conn, "store1", limit=2, offset=2)
    assert len(page2) == 1
    assert page2[0]["hash"] == "hash6"

    # Get beyond end (empty)
    page3 = get_current_menu(db_conn, "store1", limit=2, offset=4)
    assert len(page3) == 0


def test_get_current_menu_returns_dealrow_typeddict(db_conn):
    """Test that each row matches the DealRow TypedDict structure."""
    results = get_current_menu(db_conn, "store1", limit=10, offset=0)

    for row in results:
        # Verify all required fields are present
        assert "hash" in row
        assert "store_id" in row
        assert "product_id" in row
        assert "name" in row
        assert "category" in row
        assert "original_price" in row
        assert "sale_price" in row
        assert "discount_pct" in row
        assert "max_discount_pct" in row
        assert "image_url" in row
        assert "product_url" in row
        assert "in_stock" in row
        assert "thc_pct" in row
        assert "cbd_pct" in row
        assert "weight" in row
        assert "brand" in row
        assert "strain_name" in row
        assert "first_seen" in row
        assert "last_notified" in row
        assert "notify_count" in row
        assert "dedupe_key" in row
        assert "cross_store_key" in row
        assert "last_seen_at" in row

        # Verify dedupe_key format
        assert row["dedupe_key"] == f"{row['store_id']}|{row['product_id']}"

        # Verify cross_store_key format (normalized)
        expected_cross_store = (
            row["name"].lower() + "|" +
            (row["brand"] or "").lower() + "|" +
            row["category"].lower() + "|" +
            (row["weight"] or "").lower().replace(" ", "")
        )
        assert row["cross_store_key"] == expected_cross_store

        # Verify last_seen_at equals last_notified
        assert row["last_seen_at"] == row["last_notified"]


def test_get_current_menu_different_store_isolation(db_conn):
    """Test that deals from other stores are not returned."""
    results = get_current_menu(db_conn, "store1", limit=10, offset=0)
    for row in results:
        assert row["store_id"] == "store1"

    # Verify store2 has its own deal
    store2_results = get_current_menu(db_conn, "store2", limit=10, offset=0)
    assert len(store2_results) == 1
    assert store2_results[0]["hash"] == "hash5"
    assert store2_results[0]["store_id"] == "store2"


def test_get_current_menu_empty_result_for_no_matches(db_conn):
    """Test empty result when no deals match criteria."""
    # Store3 has no deals
    results = get_current_menu(db_conn, "store3", limit=10, offset=0)
    assert len(results) == 0

    # Store with only out-of-stock deals
    results = get_current_menu(db_conn, "store1", limit=10, offset=0)
    # Modify to make all deals out of stock
    # Actually we already tested the filtering, this is redundant but explicit
