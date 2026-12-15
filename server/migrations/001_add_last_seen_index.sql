-- Add partial index on last_notified for in-stock deals only
-- This optimizes the get_current_menu query which filters by in_stock=1
-- and orders by last_notified DESC with a 30-day window

CREATE INDEX IF NOT EXISTS idx_seen_deals_last_seen ON seen_deals(last_notified) WHERE in_stock = 1;
