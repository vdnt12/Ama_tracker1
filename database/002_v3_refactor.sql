-- v3 Refactor: ASIN-Based Buy Box & Price Tracking Tool
-- This migration removes transactional features and implements the new ASIN-centric model

-- Drop old transactional tables (no longer needed in v3)
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS addresses CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS buy_box_overrides CASCADE;

-- Drop old products and listings tables (will be recreated with new schema)
DROP TABLE IF EXISTS product_listings CASCADE;
DROP TABLE IF EXISTS products CASCADE;

-- Update users table to add notification preferences
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_email BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_inapp BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS alert_types_enabled TEXT[] DEFAULT ARRAY['buybox_change','price_decrease'];
ALTER TABLE users ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light';

-- Create new products table with ASIN as primary key
CREATE TABLE products (
  asin TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  image_url TEXT,
  avg_rating NUMERIC(2,1),
  review_count INT,
  last_refreshed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Full-text search index on products (ASIN + title + brand)
CREATE INDEX idx_products_search ON products USING gin(to_tsvector('english', title || ' ' || COALESCE(brand, '')));
CREATE INDEX idx_products_trgm ON products USING gin(title gin_trgm_ops);
CREATE INDEX idx_products_asin_trgm ON products USING gin(asin gin_trgm_ops);

-- Update sellers table (simplified)
ALTER TABLE sellers DROP COLUMN IF EXISTS gstin;
ALTER TABLE sellers DROP COLUMN IF EXISTS pan;
ALTER TABLE sellers DROP COLUMN IF EXISTS return_policy_summary;
ALTER TABLE sellers DROP COLUMN IF EXISTS is_verified;

-- Create new listings table (renamed from product_listings)
CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  asin TEXT NOT NULL REFERENCES products(asin) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  price NUMERIC(10,2) NOT NULL,
  shipping_cost NUMERIC(10,2) DEFAULT 0,
  total_price NUMERIC(10,2) GENERATED ALWAYS AS (price + shipping_cost) STORED,
  stock_status TEXT CHECK (stock_status IN ('in_stock','low_stock','out_of_stock')) DEFAULT 'in_stock',
  delivery_days INT,
  is_buy_box_winner BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(asin, seller_id)
);

-- Index for Buy Box queries
CREATE INDEX idx_listings_buybox ON listings(asin, is_buy_box_winner);
CREATE INDEX idx_listings_seller ON listings(seller_id);
CREATE INDEX idx_listings_asin ON listings(asin);

-- Create price_snapshots table for history tracking
CREATE TABLE price_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  asin TEXT NOT NULL REFERENCES products(asin) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  total_price NUMERIC(10,2),
  is_buy_box_winner BOOLEAN,
  stock_status TEXT,
  snapshot_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for snapshot queries
CREATE INDEX idx_snapshots_asin ON price_snapshots(asin, snapshot_at DESC);
CREATE INDEX idx_snapshots_asin_seller ON price_snapshots(asin, seller_id, snapshot_at DESC);

-- Create tracked_items table
CREATE TABLE tracked_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asin TEXT NOT NULL REFERENCES products(asin) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, asin)
);

CREATE INDEX idx_tracked_items_user ON tracked_items(user_id);
CREATE INDEX idx_tracked_items_asin ON tracked_items(asin);

-- Create alerts table
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asin TEXT NOT NULL REFERENCES products(asin) ON DELETE CASCADE,
  alert_type TEXT CHECK (alert_type IN ('buybox_change','price_increase','price_decrease','stock_change','new_seller')),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for alert queries
CREATE INDEX idx_alerts_user ON alerts(user_id, created_at DESC);
CREATE INDEX idx_alerts_user_unread ON alerts(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_alerts_asin ON alerts(asin, created_at DESC);

-- Insert sample product with ASIN
INSERT INTO products (asin, title, brand, category, image_url, avg_rating, review_count)
VALUES 
  ('B08N5KWB9H', 'Apple iPhone 13 (128GB) - Midnight', 'Apple', 'Mobile Phones', 'https://example.com/iphone13.jpg', 4.5, 1250),
  ('B09JQL3X5P', 'Samsung Galaxy S23 5G (256GB) - Phantom Black', 'Samsung', 'Mobile Phones', 'https://example.com/galaxys23.jpg', 4.3, 890)
ON CONFLICT (asin) DO NOTHING;

-- Insert sample listings
INSERT INTO listings (asin, seller_id, price, shipping_cost, stock_status, delivery_days, is_buy_box_winner)
SELECT 
  p.asin,
  s.id,
  CASE WHEN p.asin = 'B08N5KWB9H' THEN 59900 ELSE 64999 END,
  0,
  'in_stock',
  2,
  true
FROM products p
CROSS JOIN sellers s
WHERE p.asin IN ('B08N5KWB9H', 'B09JQL3X5P')
ON CONFLICT (asin, seller_id) DO NOTHING;
