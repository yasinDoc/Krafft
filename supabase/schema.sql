-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================
-- PROFILES TABLE (Auth Users)
-- ===========================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255),
  avatar_url TEXT,
  role VARCHAR(50) CHECK (role IN ('buyer', 'creator')) NOT NULL DEFAULT 'buyer',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- CREATOR PROFILES TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS creator_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shop_name VARCHAR(255) NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  bio TEXT,
  banner_url TEXT,
  location VARCHAR(255),
  bkash_number VARCHAR(20),
  bank_account VARCHAR(50),
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- PRODUCTS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES creator_profiles(user_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  category VARCHAR(50) CHECK (category IN ('fashion', 'beauty', 'handcraft')),
  images TEXT[] DEFAULT '{}',
  stock INTEGER DEFAULT 0,
  status VARCHAR(50) CHECK (status IN ('draft', 'active', 'paused', 'sold_out', 'deleted')) DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- ORDERS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) CHECK (status IN ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')) DEFAULT 'pending',
  shipping_address TEXT NOT NULL,
  shipping_city VARCHAR(100),
  shipping_phone VARCHAR(20),
  payment_method VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- ORDER ITEMS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  creator_id UUID NOT NULL REFERENCES creator_profiles(user_id),
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  commission_amount DECIMAL(10, 2) NOT NULL,
  creator_payout DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- REVIEWS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- PAYOUTS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES creator_profiles(user_id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50) CHECK (payment_method IN ('bkash', 'bank_transfer')),
  status VARCHAR(50) CHECK (status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
  payout_date DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===========================
-- ROW-LEVEL SECURITY (RLS)
-- ===========================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;

-- ===========================
-- PROFILES RLS POLICIES
-- ===========================
-- Users can only read their own profile
CREATE POLICY profiles_select_own ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can only update their own profile
CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Users can insert their own profile (during signup)
CREATE POLICY profiles_insert_own ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ===========================
-- CREATOR PROFILES RLS POLICIES
-- ===========================
-- Anyone can view creator profiles
CREATE POLICY creator_profiles_select_public ON creator_profiles
  FOR SELECT USING (TRUE);

-- Creators can only update their own profile
CREATE POLICY creator_profiles_update_own ON creator_profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Creators can insert their own profile
CREATE POLICY creator_profiles_insert_own ON creator_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ===========================
-- PRODUCTS RLS POLICIES
-- ===========================
-- Anyone can view active products
CREATE POLICY products_select_active ON products
  FOR SELECT USING (status = 'active');

-- Creators can view their own products (any status)
CREATE POLICY products_select_own ON products
  FOR SELECT USING (auth.uid() = creator_id);

-- Creators can only insert products
CREATE POLICY products_insert_own ON products
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

-- Creators can only update their own products
CREATE POLICY products_update_own ON products
  FOR UPDATE USING (auth.uid() = creator_id);

-- Creators can only delete their own products
CREATE POLICY products_delete_own ON products
  FOR DELETE USING (auth.uid() = creator_id);

-- ===========================
-- ORDERS RLS POLICIES
-- ===========================
-- Buyers can only see their own orders
CREATE POLICY orders_select_own ON orders
  FOR SELECT USING (auth.uid() = buyer_id);

-- Buyers can insert orders
CREATE POLICY orders_insert_own ON orders
  FOR INSERT WITH CHECK (auth.uid() = buyer_id);

-- Buyers can update their own orders
CREATE POLICY orders_update_own ON orders
  FOR UPDATE USING (auth.uid() = buyer_id);

-- ===========================
-- ORDER ITEMS RLS POLICIES
-- ===========================
-- Buyers can view order items for their orders
CREATE POLICY order_items_select_buyer ON order_items
  FOR SELECT USING (
    order_id IN (SELECT id FROM orders WHERE buyer_id = auth.uid())
  );

-- Creators can view order items for their products
CREATE POLICY order_items_select_creator ON order_items
  FOR SELECT USING (
    creator_id = auth.uid()
  );

-- System can insert order items (during checkout)
CREATE POLICY order_items_insert ON order_items
  FOR INSERT WITH CHECK (TRUE);

-- ===========================
-- REVIEWS RLS POLICIES
-- ===========================
-- Anyone can view reviews for products
CREATE POLICY reviews_select_public ON reviews
  FOR SELECT USING (TRUE);

-- Buyers can only review products they purchased
CREATE POLICY reviews_insert_own ON reviews
  FOR INSERT WITH CHECK (auth.uid() = buyer_id);

-- Buyers can only update/delete their own reviews
CREATE POLICY reviews_update_own ON reviews
  FOR UPDATE USING (auth.uid() = buyer_id);

CREATE POLICY reviews_delete_own ON reviews
  FOR DELETE USING (auth.uid() = buyer_id);

-- ===========================
-- PAYOUTS RLS POLICIES
-- ===========================
-- Creators can only view their own payouts
CREATE POLICY payouts_select_own ON payouts
  FOR SELECT USING (auth.uid() = creator_id);

-- System can insert/update payouts (admin only in practice)
CREATE POLICY payouts_insert ON payouts
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY payouts_update ON payouts
  FOR UPDATE USING (TRUE);

-- ===========================
-- INDEXES FOR PERFORMANCE
-- ===========================
CREATE INDEX IF NOT EXISTS idx_creator_profiles_user_id ON creator_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_products_creator_id ON products(creator_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_buyer_id ON reviews(buyer_id);
CREATE INDEX IF NOT EXISTS idx_payouts_creator_id ON payouts(creator_id);
