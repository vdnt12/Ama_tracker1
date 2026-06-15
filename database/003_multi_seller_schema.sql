-- Multi-Seller E-commerce Schema
-- This migration creates the proper data model for product-seller relationships

-- Drop existing tables if they exist (clean slate)
DROP TABLE IF EXISTS price_snapshots CASCADE;
DROP TABLE IF EXISTS tracked_items CASCADE;
DROP TABLE IF EXISTS alerts CASCADE;
DROP TABLE IF EXISTS listings CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS sellers CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Categories table
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    asin VARCHAR(20) UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    brand VARCHAR(255),
    image_url TEXT,
    images TEXT[], -- Array of image URLs
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    rating DECIMAL(3, 2) DEFAULT 0,
    reviews_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for products
CREATE INDEX idx_products_asin ON products(asin);
CREATE INDEX idx_products_title ON products USING gin(to_tsvector('english', title));
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_brand ON products(brand);
CREATE INDEX idx_products_rating ON products(rating DESC);

-- Sellers table
CREATE TABLE sellers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    rating DECIMAL(3, 2) DEFAULT 0,
    reviews_count INTEGER DEFAULT 0,
    fulfillment_type VARCHAR(50) DEFAULT 'FBM', -- FBA (Fulfilled by Amazon) or FBM (Fulfilled by Merchant)
    trust_score DECIMAL(3, 2) DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    return_policy TEXT,
    delivery_speed VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for sellers
CREATE INDEX idx_sellers_name ON sellers(name);
CREATE INDEX idx_sellers_rating ON sellers(rating DESC);
CREATE INDEX idx_sellers_fulfillment ON sellers(fulfillment_type);

-- ProductListings table (JOIN table between products and sellers)
CREATE TABLE product_listings (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    seller_id INTEGER NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    total_price DECIMAL(10, 2) GENERATED ALWAYS AS (price + shipping_cost) STORED,
    stock_status VARCHAR(50) DEFAULT 'IN_STOCK', -- IN_STOCK, OUT_OF_STOCK, LIMITED
    stock_quantity INTEGER DEFAULT 0,
    delivery_days INTEGER,
    delivery_estimate VARCHAR(100),
    is_prime BOOLEAN DEFAULT FALSE,
    is_buy_box_winner BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(product_id, seller_id)
);

-- Indexes for product_listings
CREATE INDEX idx_listings_product ON product_listings(product_id);
CREATE INDEX idx_listings_seller ON product_listings(seller_id);
CREATE INDEX idx_listings_total_price ON product_listings(total_price);
CREATE INDEX idx_listings_buybox ON product_listings(is_buy_box_winner) WHERE is_buy_box_winner = TRUE;
CREATE INDEX idx_listings_stock ON product_listings(stock_status);

-- Users table (for authentication and preferences)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Recently viewed products (for user session/history)
CREATE TABLE recently_viewed (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, product_id)
);

CREATE INDEX idx_recently_viewed_user ON recently_viewed(user_id, viewed_at DESC);

-- Insert sample categories
INSERT INTO categories (name, slug) VALUES
('Electronics', 'electronics'),
('Books', 'books'),
('Clothing', 'clothing'),
('Home & Kitchen', 'home-kitchen'),
('Sports', 'sports'),
('Toys', 'toys');

-- Insert sample sellers
INSERT INTO sellers (name, slug, rating, reviews_count, fulfillment_type, trust_score, is_verified, delivery_speed) VALUES
('Amazon Retail', 'amazon-retail', 4.8, 150000, 'FBA', 0.95, TRUE, '1-2 days'),
('Cloudtail India', 'cloudtail-india', 4.7, 120000, 'FBA', 0.92, TRUE, '2-3 days'),
('Appario Retail', 'appario-retail', 4.6, 95000, 'FBA', 0.88, TRUE, '2-3 days'),
('RetailNet', 'retailnet', 4.5, 80000, 'FBM', 0.85, FALSE, '4-5 days'),
('Prime Deals', 'prime-deals', 4.4, 65000, 'FBA', 0.82, TRUE, '3-4 days');

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sellers_updated_at BEFORE UPDATE ON sellers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_listings_updated_at BEFORE UPDATE ON product_listings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
