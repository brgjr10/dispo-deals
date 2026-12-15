import hashlib
import pytest
from models import Deal
from datetime import UTC, datetime


# We'll import after creating the module
def compute_dedupe_key(deal: Deal) -> str:
    """SHA256(normalized_name + normalized_brand + unit_size) truncated to 16 chars."""
    from server.scrapers.dedupe import compute_dedupe_key as _compute_dedupe_key
    return _compute_dedupe_key(deal)


def compute_cross_store_key(dedupe_key: str, store_id: str) -> str:
    """SHA256(dedupe_key + store_id) truncated to 16 chars."""
    from server.scrapers.dedupe import compute_cross_store_key as _compute_cross_store_key
    return _compute_cross_store_key(dedupe_key, store_id)


def normalize(text: str) -> str:
    """Normalize: lowercase, strip, collapse whitespace, remove non-alphanumeric except spaces."""
    from server.scrapers.dedupe import normalize as _normalize
    return _normalize(text)


class TestNormalize:
    def test_lowercase(self):
        assert normalize("UPPERCASE") == "uppercase"

    def test_strip_whitespace(self):
        assert normalize("  spaced  ") == "spaced"

    def test_collapse_whitespace(self):
        assert normalize("multi   space") == "multi space"
        assert normalize("tab\t\tseparated") == "tab separated"
        assert normalize("newline\n\nbroken") == "newline broken"

    def test_remove_non_alphanumeric_except_spaces(self):
        assert normalize("Brand-X!") == "brandx"
        assert normalize("Item @#$%^&*()") == "item"
        assert normalize("3.5g (Indica)") == "35g indica"
        assert normalize("Rove's Best") == "roves best"

    def test_empty_string(self):
        assert normalize("") == ""
        assert normalize("   ") == ""

    def test_numbers_preserved(self):
        assert normalize("Product 123") == "product 123"
        assert normalize("3.5g") == "35g"


class TestComputeDedupeKey:
    def test_basic_normalization(self):
        deal = Deal(
            store_id="store1",
            product_id="prod1",
            name="  Rove  Punch  ",
            brand="Rove",
            weight="3.5g",
            category="Flower",
            original_price=50.0,
            sale_price=30.0,
            discount_pct=40.0,
            image_url="",
            product_url="",
        )
        key = compute_dedupe_key(deal)
        # Should be SHA256("rove punch" + "rove" + "35g") truncated to 16 chars
        expected = hashlib.sha256(b"rove punch" + b"rove" + b"35g").hexdigest()[:16]
        assert key == expected

    def test_normalizes_name_brand_unit(self):
        deal = Deal(
            store_id="store1",
            product_id="prod1",
            name="Blue Dream",
            brand="Cresco",
            weight="1g",
            category="Flower",
            original_price=40.0,
            sale_price=25.0,
            discount_pct=37.5,
            image_url="",
            product_url="",
        )
        key = compute_dedupe_key(deal)
        expected = hashlib.sha256(b"blue dream" + b"cresco" + b"1g").hexdigest()[:16]
        assert key == expected

    def test_same_product_different_casing(self):
        deal1 = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand="Cresco", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        deal2 = Deal(
            store_id="store1", product_id="prod2",
            name="blue dream", brand="cresco", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        deal3 = Deal(
            store_id="store1", product_id="prod3",
            name="  BLUE   DREAM  ", brand="  CRESCO  ", weight="  1g  ",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        assert compute_dedupe_key(deal1) == compute_dedupe_key(deal2) == compute_dedupe_key(deal3)

    def test_different_weight_different_key(self):
        deal1 = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand="Cresco", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        deal2 = Deal(
            store_id="store1", product_id="prod2",
            name="Blue Dream", brand="Cresco", weight="3.5g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        assert compute_dedupe_key(deal1) != compute_dedupe_key(deal2)

    def test_different_brand_different_key(self):
        deal1 = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand="Cresco", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        deal2 = Deal(
            store_id="store1", product_id="prod2",
            name="Blue Dream", brand="Rove", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        assert compute_dedupe_key(deal1) != compute_dedupe_key(deal2)

    def test_none_brand_handled(self):
        deal = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand=None, weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        key = compute_dedupe_key(deal)
        expected = hashlib.sha256(b"blue dream" + b"" + b"1g").hexdigest()[:16]
        assert key == expected

    def test_none_weight_handled(self):
        deal = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand="Cresco", weight=None,
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        key = compute_dedupe_key(deal)
        expected = hashlib.sha256(b"blue dream" + b"cresco" + b"").hexdigest()[:16]
        assert key == expected

    def test_special_characters_in_name_brand_weight(self):
        deal = Deal(
            store_id="store1", product_id="prod1",
            name="Rove's \"Best\" #1", brand="Rove's", weight="3.5g (Indica)",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        key = compute_dedupe_key(deal)
        expected = hashlib.sha256(b"roves best 1" + b"roves" + b"35g indica").hexdigest()[:16]
        assert key == expected


class TestComputeCrossStoreKey:
    def test_basic(self):
        dedupe_key = "abcdef1234567890"
        store_id = "store1"
        key = compute_cross_store_key(dedupe_key, store_id)
        expected = hashlib.sha256(b"abcdef1234567890store1").hexdigest()[:16]
        assert key == expected

    def test_different_store_different_key(self):
        dedupe_key = "abcdef1234567890"
        assert compute_cross_store_key(dedupe_key, "store1") != compute_cross_store_key(dedupe_key, "store2")

    def test_same_dedupe_key_same_store_same_result(self):
        dedupe_key = "abcdef1234567890"
        assert compute_cross_store_key(dedupe_key, "store1") == compute_cross_store_key(dedupe_key, "store1")


class TestIntegrationWithDealModel:
    def test_deal_has_dedupe_key_property(self):
        """Deal model should have dedupe_key property after implementation."""
        deal = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand="Cresco", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        # This will fail until we add the property to Deal model
        assert hasattr(deal, 'dedupe_key')
        assert deal.dedupe_key == compute_dedupe_key(deal)

    def test_deal_has_cross_store_key_property(self):
        """Deal model should have cross_store_key property after implementation."""
        deal = Deal(
            store_id="store1", product_id="prod1",
            name="Blue Dream", brand="Cresco", weight="1g",
            category="Flower", original_price=40.0, sale_price=25.0,
            discount_pct=37.5, image_url="", product_url=""
        )
        # This will fail until we add the property to Deal model
        assert hasattr(deal, 'cross_store_key')
        assert deal.cross_store_key == compute_cross_store_key(deal.dedupe_key, deal.store_id)
