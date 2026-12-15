import hashlib
import re
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from models import Deal


def normalize(text: str) -> str:
    """Normalize: lowercase, strip, collapse whitespace, remove non-alphanumeric except spaces."""
    if not text:
        return ""
    # Lowercase and strip
    text = text.lower().strip()
    # Remove non-alphanumeric except spaces
    text = re.sub(r"[^a-z0-9\s]", "", text)
    # Collapse whitespace
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def compute_dedupe_key(deal: "Deal") -> str:
    """SHA256(normalized_name + normalized_brand + unit_size) truncated to 16 chars."""
    normalized_name = normalize(deal.name)
    normalized_brand = normalize(deal.brand or "")
    normalized_weight = normalize(deal.weight or "")
    combined = normalized_name + normalized_brand + normalized_weight
    return hashlib.sha256(combined.encode()).hexdigest()[:16]


def compute_cross_store_key(dedupe_key: str, store_id: str) -> str:
    """SHA256(dedupe_key + store_id) truncated to 16 chars."""
    combined = dedupe_key + store_id
    return hashlib.sha256(combined.encode()).hexdigest()[:16]
