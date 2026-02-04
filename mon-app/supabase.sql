-- ============================================
-- TABLES PRINCIPALES
-- ============================================

-- Table des plans d'abonnement
CREATE TABLE subscription_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  price_monthly DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_yearly DECIMAL(10,2) NOT NULL DEFAULT 0,
  max_products INTEGER,
  max_categories INTEGER,
  can_live_stream BOOLEAN DEFAULT false,
  can_negotiation BOOLEAN DEFAULT false,
  can_audio_per_category BOOLEAN DEFAULT false,
  can_360_view BOOLEAN DEFAULT false,
  live_credits_included INTEGER DEFAULT 0,
  features JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des propriétaires de boutique
CREATE TABLE shop_owners (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  whatsapp_number TEXT,
  shop_name TEXT NOT NULL,
  shop_slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  
  -- Abonnement
  subscription_plan_id UUID REFERENCES subscription_plans(id),
  subscription_status TEXT DEFAULT 'trial', -- trial, active, expired, cancelled
  subscription_start_date TIMESTAMP WITH TIME ZONE,
  subscription_end_date TIMESTAMP WITH TIME ZONE,
  
  -- Crédits Live
  live_credits DECIMAL(10,2) DEFAULT 0,
  total_live_minutes_used INTEGER DEFAULT 0,
  
  -- Thème et personnalisation
  theme_primary_color TEXT DEFAULT '#2563eb',
  theme_secondary_color TEXT DEFAULT '#1e40af',
  theme_background_type TEXT DEFAULT 'gradient', -- gradient, solid, image
  theme_background_value TEXT,
  
  -- Popup
  popup_enabled BOOLEAN DEFAULT false,
  popup_title TEXT,
  popup_content TEXT,
  popup_image_url TEXT,
  popup_show_on_load BOOLEAN DEFAULT true,
  
  -- Audio global
  global_audio_enabled BOOLEAN DEFAULT false,
  global_audio_url TEXT,
  global_audio_autoplay BOOLEAN DEFAULT false,
  audio_per_category_enabled BOOLEAN DEFAULT false,
  
  -- Statut
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  
  -- Métadonnées
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des catégories/rayons
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  icon TEXT DEFAULT '📦',
  description TEXT,
  display_order INTEGER DEFAULT 0,
  
  -- Audio spécifique à la catégorie
  category_audio_url TEXT,
  category_audio_autoplay BOOLEAN DEFAULT false,
  
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(shop_owner_id, slug)
);

-- Table des produits
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  
  -- Informations de base
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  sku TEXT,
  material TEXT,
  main_color TEXT DEFAULT '#2563eb',
  
  -- Stock
  stock_quantity INTEGER DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 5,
  
  -- Vue 360°
  has_360_view BOOLEAN DEFAULT false,
  spritesheet_url TEXT,
  spritesheet_frames INTEGER DEFAULT 36,
  
  -- Métadonnées
  is_featured BOOLEAN DEFAULT false,
  is_available BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des images de produits
CREATE TABLE product_images (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des hotspots 360°
CREATE TABLE product_hotspots (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  frame_index INTEGER NOT NULL,
  x_percent DECIMAL(5,2) NOT NULL,
  y_percent DECIMAL(5,2) NOT NULL,
  title TEXT,
  description TEXT,
  icon TEXT DEFAULT '📍',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des clients
CREATE TABLE customers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE,
  phone TEXT,
  full_name TEXT,
  address TEXT,
  city TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'France',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des commandes
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  order_number TEXT UNIQUE NOT NULL,
  
  -- Montants
  subtotal DECIMAL(10,2) NOT NULL,
  shipping_cost DECIMAL(10,2) DEFAULT 0,
  tax_amount DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  
  -- Statut
  status TEXT DEFAULT 'pending', -- pending, confirmed, shipped, delivered, cancelled
  payment_status TEXT DEFAULT 'pending', -- pending, paid, failed, refunded
  payment_method TEXT,
  
  -- Livraison
  shipping_address TEXT,
  shipping_city TEXT,
  shipping_postal_code TEXT,
  tracking_number TEXT,
  
  -- Notes
  customer_notes TEXT,
  internal_notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des articles de commande
CREATE TABLE order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_price DECIMAL(10,2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des sessions de négociation
CREATE TABLE negotiation_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT UNIQUE NOT NULL,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  client_id UUID NOT NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  
  -- Prix
  initial_price DECIMAL(10,2) NOT NULL,
  offered_price DECIMAL(10,2),
  final_price DECIMAL(10,2),
  
  -- Statut
  status TEXT DEFAULT 'pending', -- pending, counter_offered, accepted, rejected, expired
  
  -- Timing
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '48 hours'),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des messages de chat
CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  sender_name TEXT,
  sender_color TEXT,
  recipient_id UUID,
  session_id TEXT,
  
  -- Contenu
  content TEXT NOT NULL,
  media_url TEXT,
  media_type TEXT DEFAULT 'text', -- text, image, video, audio, file
  
  -- Métadonnées
  is_read BOOLEAN DEFAULT false,
  is_system_message BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des réactions de chat
CREATE TABLE chat_reactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  sender_id UUID,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des streams live
CREATE TABLE live_streams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  
  -- Statut
  is_live BOOLEAN DEFAULT false,
  
  -- Timing
  started_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER DEFAULT 0,
  
  -- Métriques
  viewer_count INTEGER DEFAULT 0,
  peak_viewers INTEGER DEFAULT 0,
  total_views INTEGER DEFAULT 0,
  
  -- Crédits
  credits_consumed DECIMAL(10,2) DEFAULT 0,
  
  -- Produit épinglé
  pinned_product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  
  -- Streaming
  stream_url TEXT,
  stream_key TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des favoris
CREATE TABLE favorites (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id, product_id)
);

-- Table du panier
CREATE TABLE cart_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id, product_id)
);

-- Table des transactions de crédits
CREATE TABLE credit_transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  transaction_type TEXT NOT NULL, -- purchase, consumption, refund, bonus
  description TEXT,
  payment_method TEXT,
  payment_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
-- ============================================
-- INDEX
-- ============================================

-- Shop Owners
CREATE INDEX idx_shop_owners_slug ON shop_owners(shop_slug);
CREATE INDEX idx_shop_owners_email ON shop_owners(email);
CREATE INDEX idx_shop_owners_subscription ON shop_owners(subscription_plan_id);

-- Categories
CREATE INDEX idx_categories_shop_owner ON categories(shop_owner_id);
CREATE INDEX idx_categories_slug ON categories(shop_owner_id, slug);
CREATE INDEX idx_categories_display_order ON categories(shop_owner_id, display_order);

-- Products
CREATE INDEX idx_products_shop_owner ON products(shop_owner_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_available ON products(is_available);
CREATE INDEX idx_products_featured ON products(is_featured);
CREATE INDEX idx_products_stock ON products(stock_quantity);

-- Product Images
CREATE INDEX idx_product_images_product ON product_images(product_id);
CREATE INDEX idx_product_images_primary ON product_images(product_id, is_primary);

-- Product Hotspots
CREATE INDEX idx_product_hotspots_product ON product_hotspots(product_id);

-- Orders
CREATE INDEX idx_orders_shop_owner ON orders(shop_owner_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_number ON orders(order_number);

-- Order Items
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- Negotiations
CREATE INDEX idx_negotiation_sessions_shop_owner ON negotiation_sessions(shop_owner_id);
CREATE INDEX idx_negotiation_sessions_client ON negotiation_sessions(client_id);
CREATE INDEX idx_negotiation_sessions_session_id ON negotiation_sessions(session_id);
CREATE INDEX idx_negotiation_sessions_status ON negotiation_sessions(status);

-- Chat Messages
CREATE INDEX idx_chat_messages_shop_owner ON chat_messages(shop_owner_id);
CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_recipient ON chat_messages(recipient_id);
CREATE INDEX idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at DESC);

-- Chat Reactions
CREATE INDEX idx_chat_reactions_shop_owner ON chat_reactions(shop_owner_id);
CREATE INDEX idx_chat_reactions_created_at ON chat_reactions(created_at DESC);

-- Live Streams
CREATE INDEX idx_live_streams_shop_owner ON live_streams(shop_owner_id);
CREATE INDEX idx_live_streams_is_live ON live_streams(is_live);
CREATE INDEX idx_live_streams_created_at ON live_streams(created_at DESC);

-- Favorites
CREATE INDEX idx_favorites_user ON favorites(user_id);
CREATE INDEX idx_favorites_product ON favorites(product_id);

-- Cart Items
CREATE INDEX idx_cart_items_user ON cart_items(user_id);
CREATE INDEX idx_cart_items_product ON cart_items(product_id);

-- Credit Transactions
CREATE INDEX idx_credit_transactions_shop_owner ON credit_transactions(shop_owner_id);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
-- ============================================
-- FUNCTIONS
-- ============================================

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour générer un numéro de commande unique
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  new_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour calculer le total d'une commande
CREATE OR REPLACE FUNCTION calculate_order_total()
RETURNS TRIGGER AS $$
BEGIN
  NEW.total_amount = NEW.subtotal + NEW.shipping_cost + NEW.tax_amount;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TRIGGERS
-- ============================================

-- Triggers pour updated_at
CREATE TRIGGER update_shop_owners_updated_at
  BEFORE UPDATE ON shop_owners
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cart_items_updated_at
  BEFORE UPDATE ON cart_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger pour générer le numéro de commande
CREATE TRIGGER generate_order_number_trigger
  BEFORE INSERT ON orders
  FOR EACH ROW
  WHEN (NEW.order_number IS NULL)
  EXECUTE FUNCTION (
    SELECT 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0')
  );

-- Trigger pour calculer le total de la commande
CREATE TRIGGER calculate_order_total_trigger
  BEFORE INSERT OR UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION calculate_order_total();
  -- ============================================
-- ACTIVER RLS SUR TOUTES LES TABLES
-- ============================================

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE negotiation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLICIES - SUBSCRIPTION PLANS
-- ============================================

-- Tout le monde peut voir les plans actifs
CREATE POLICY "Anyone can view active subscription plans"
  ON subscription_plans FOR SELECT
  USING (is_active = true);

-- ============================================
-- POLICIES - SHOP OWNERS
-- ============================================

-- Les shop owners peuvent voir leur propre profil
CREATE POLICY "Shop owners can view their own profile"
  ON shop_owners FOR SELECT
  USING (auth.uid() = id);

-- Les shop owners peuvent mettre à jour leur propre profil
CREATE POLICY "Shop owners can update their own profile"
  ON shop_owners FOR UPDATE
  USING (auth.uid() = id);

-- Tout le monde peut voir les boutiques actives (pour la vitrine publique)
CREATE POLICY "Anyone can view active shops"
  ON shop_owners FOR SELECT
  USING (is_active = true);

-- ============================================
-- POLICIES - CATEGORIES
-- ============================================

-- Tout le monde peut voir les catégories actives
CREATE POLICY "Anyone can view active categories"
  ON categories FOR SELECT
  USING (is_active = true);

-- Les shop owners peuvent gérer leurs catégories
CREATE POLICY "Shop owners can manage their categories"
  ON categories FOR ALL
  USING (auth.uid() = shop_owner_id);

-- ============================================
-- POLICIES - PRODUCTS
-- ============================================

-- Tout le monde peut voir les produits disponibles
CREATE POLICY "Anyone can view available products"
  ON products FOR SELECT
  USING (is_available = true);

-- Les shop owners peuvent gérer leurs produits
CREATE POLICY "Shop owners can manage their products"
  ON products FOR ALL
  USING (auth.uid() = shop_owner_id);

-- ============================================
-- POLICIES - PRODUCT IMAGES
-- ============================================

-- Tout le monde peut voir les images de produits
CREATE POLICY "Anyone can view product images"
  ON product_images FOR SELECT
  USING (true);

-- Les shop owners peuvent gérer les images de leurs produits
CREATE POLICY "Shop owners can manage their product images"
  ON product_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND products.shop_owner_id = auth.uid()
    )
  );

-- ============================================
-- POLICIES - PRODUCT HOTSPOTS
-- ============================================

-- Tout le monde peut voir les hotspots
CREATE POLICY "Anyone can view product hotspots"
  ON product_hotspots FOR SELECT
  USING (true);

-- Les shop owners peuvent gérer les hotspots de leurs produits
CREATE POLICY "Shop owners can manage their product hotspots"
  ON product_hotspots FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_hotspots.product_id
      AND products.shop_owner_id = auth.uid()
    )
  );

-- ============================================
-- POLICIES - CUSTOMERS
-- ============================================

-- Les clients peuvent voir leur propre profil
CREATE POLICY "Customers can view their own profile"
  ON customers FOR SELECT
  USING (auth.uid() = id);

-- Les clients peuvent mettre à jour leur profil
CREATE POLICY "Customers can update their own profile"
  ON customers FOR UPDATE
  USING (auth.uid() = id);

-- Les clients peuvent créer leur profil
CREATE POLICY "Anyone can create a customer profile"
  ON customers FOR INSERT
  WITH CHECK (true);

-- ============================================
-- POLICIES - ORDERS
-- ============================================

-- Les clients peuvent voir leurs commandes
CREATE POLICY "Customers can view their own orders"
  ON orders FOR SELECT
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE id = auth.uid()
    )
  );

-- Les shop owners peuvent voir les commandes de leur boutique
CREATE POLICY "Shop owners can view their shop orders"
  ON orders FOR SELECT
  USING (shop_owner_id = auth.uid());

-- Les shop owners peuvent mettre à jour leurs commandes
CREATE POLICY "Shop owners can update their shop orders"
  ON orders FOR UPDATE
  USING (shop_owner_id = auth.uid());

-- Les clients peuvent créer des commandes
CREATE POLICY "Customers can create orders"
  ON orders FOR INSERT
  WITH CHECK (true);

-- ============================================
-- POLICIES - ORDER ITEMS
-- ============================================

-- Les utilisateurs peuvent voir les items de leurs commandes
CREATE POLICY "Users can view their order items"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND (
        orders.customer_id = auth.uid()
        OR orders.shop_owner_id = auth.uid()
      )
    )
  );

-- Les utilisateurs peuvent créer des order items
CREATE POLICY "Users can create order items"
  ON order_items FOR INSERT
  WITH CHECK (true);

-- ============================================
-- POLICIES - NEGOTIATION SESSIONS
-- ============================================

-- Les clients peuvent voir leurs négociations
CREATE POLICY "Clients can view their negotiations"
  ON negotiation_sessions FOR SELECT
  USING (client_id = auth.uid());

-- Les shop owners peuvent voir les négociations de leur boutique
CREATE POLICY "Shop owners can view their shop negotiations"
  ON negotiation_sessions FOR SELECT
  USING (shop_owner_id = auth.uid());

-- Les clients peuvent créer des négociations
CREATE POLICY "Clients can create negotiations"
  ON negotiation_sessions FOR INSERT
  WITH CHECK (client_id = auth.uid());

-- Les shop owners peuvent mettre à jour les négociations
CREATE POLICY "Shop owners can update negotiations"
  ON negotiation_sessions FOR UPDATE
  USING (shop_owner_id = auth.uid());

-- ============================================
-- POLICIES - CHAT MESSAGES
-- ============================================

-- Tout le monde peut voir les messages publics
CREATE POLICY "Anyone can view public chat messages"
  ON chat_messages FOR SELECT
  USING (recipient_id IS NULL);

-- Les utilisateurs peuvent voir leurs messages privés
CREATE POLICY "Users can view their private messages"
  ON chat_messages FOR SELECT
  USING (
    sender_id = auth.uid()
    OR recipient_id = auth.uid()
  );

-- Les utilisateurs connectés peuvent envoyer des messages
CREATE POLICY "Authenticated users can send messages"
  ON chat_messages FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- POLICIES - CHAT REACTIONS
-- ============================================

-- Tout le monde peut voir les réactions
CREATE POLICY "Anyone can view chat reactions"
  ON chat_reactions FOR SELECT
  USING (true);

-- Les utilisateurs connectés peuvent envoyer des réactions
CREATE POLICY "Authenticated users can send reactions"
  ON chat_reactions FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- POLICIES - LIVE STREAMS
-- ============================================

-- Tout le monde peut voir les streams live actifs
CREATE POLICY "Anyone can view active live streams"
  ON live_streams FOR SELECT
  USING (is_live = true);

-- Les shop owners peuvent voir tous leurs streams
CREATE POLICY "Shop owners can view all their streams"
  ON live_streams FOR SELECT
  USING (shop_owner_id = auth.uid());

-- Les shop owners peuvent gérer leurs streams
CREATE POLICY "Shop owners can manage their streams"
  ON live_streams FOR ALL
  USING (shop_owner_id = auth.uid());

-- ============================================
-- POLICIES - FAVORITES
-- ============================================

-- Les utilisateurs peuvent voir leurs favoris
CREATE POLICY "Users can view their favorites"
  ON favorites FOR SELECT
  USING (user_id = auth.uid());

-- Les utilisateurs peuvent gérer leurs favoris
CREATE POLICY "Users can manage their favorites"
  ON favorites FOR ALL
  USING (user_id = auth.uid());

-- ============================================
-- POLICIES - CART ITEMS
-- ============================================

-- Les utilisateurs peuvent voir leur panier
CREATE POLICY "Users can view their cart"
  ON cart_items FOR SELECT
  USING (user_id = auth.uid());

-- Les utilisateurs peuvent gérer leur panier
CREATE POLICY "Users can manage their cart"
  ON cart_items FOR ALL
  USING (user_id = auth.uid());

-- ============================================
-- POLICIES - CREDIT TRANSACTIONS
-- ============================================

-- Les shop owners peuvent voir leurs transactions
CREATE POLICY "Shop owners can view their transactions"
  ON credit_transactions FOR SELECT
  USING (shop_owner_id = auth.uid());

-- Les shop owners peuvent créer des transactions
CREATE POLICY "Shop owners can create transactions"
  ON credit_transactions FOR INSERT
  WITH CHECK (shop_owner_id = auth.uid());
  -- ============================================
-- DONNÉES INITIALES / DE TEST
-- ============================================

-- Plans d'abonnement
INSERT INTO subscription_plans (name, display_name, price_monthly, price_yearly, max_products, max_categories, can_live_stream, can_negotiation, can_audio_per_category, can_360_view, live_credits_included, features) VALUES
('free', 'Gratuit', 0, 0, 10, 3, false, false, false, false, 0, '{"support": "email"}'),
('starter', 'Débutant', 29.99, 299.90, 50, 10, true, true, false, false, 60, '{"support": "priority_email", "analytics": "basic"}'),
('pro', 'Professionnel', 79.99, 799.90, 200, 25, true, true, true, true, 200, '{"support": "phone", "analytics": "advanced", "custom_domain": true}'),
('enterprise', 'Entreprise', 199.99, 1999.90, NULL, NULL, true, true, true, true, 1000, '{"support": "dedicated", "analytics": "premium", "custom_domain": true, "white_label": true}');

-- Boutique de test
INSERT INTO shop_owners (
  email, 
  shop_name, 
  shop_slug, 
  subscription_plan_id,
  subscription_status,
  live_credits,
  theme_primary_color,
  theme_secondary_color
) VALUES (
  'demo@elitestore.com',
  'Elite Fashion Store',
  'demo-shop',
  (SELECT id FROM subscription_plans WHERE name = 'pro'),
  'active',
  100,
  '#2563eb',
  '#1e40af'
);
-- ============================================
-- MIGRATIONS / MISES À JOUR
-- ============================================

-- Ajouter une colonne si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'products' AND column_name = 'views_count'
  ) THEN
    ALTER TABLE products ADD COLUMN views_count INTEGER DEFAULT 0;
  END IF;
END $$;

-- Mettre à jour les valeurs par défaut
ALTER TABLE products ALTER COLUMN low_stock_threshold SET DEFAULT 5;

-- Ajouter un index manquant
CREATE INDEX IF NOT EXISTS idx_products_views ON products(views_count DESC);
-- ============================================
-- TABLES ADMIN
-- ============================================

-- Table des administrateurs
CREATE TABLE admins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT DEFAULT 'super_admin', -- super_admin, limited_admin
  permissions JSONB DEFAULT '{"can_create_shops": true, "can_manage_plans": true, "can_manage_credits": true, "can_moderate": true, "can_view_analytics": true}',
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES admins(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_login TIMESTAMP WITH TIME ZONE
);

-- Table des demandes d'ouverture de boutique
CREATE TABLE shop_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_name TEXT NOT NULL,
  business_type TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  manager_name TEXT NOT NULL,
  business_description TEXT,
  email TEXT,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  reviewed_by UUID REFERENCES admins(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des thèmes prédéfinis
CREATE TABLE theme_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  preview_image_url TEXT,
  primary_color TEXT NOT NULL,
  secondary_color TEXT NOT NULL,
  background_type TEXT DEFAULT 'gradient',
  background_value TEXT,
  is_premium BOOLEAN DEFAULT false,
  credit_cost INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des paramètres système
CREATE TABLE system_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES admins(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des logs d'actions admin
CREATE TABLE admin_action_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES admins(id),
  action_type TEXT NOT NULL, -- create_shop, modify_credits, moderate_shop, etc.
  target_type TEXT, -- shop, plan, user, etc.
  target_id UUID,
  action_details JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des paramètres Cloudflare Stream
CREATE TABLE cloudflare_stream_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID UNIQUE REFERENCES shop_owners(id) ON DELETE CASCADE,
  api_key TEXT,
  account_id TEXT,
  is_centralized BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_admins_email ON admins(email);
CREATE INDEX idx_admins_role ON admins(role);
CREATE INDEX idx_shop_requests_status ON shop_requests(status);
CREATE INDEX idx_admin_action_logs_admin ON admin_action_logs(admin_id);
CREATE INDEX idx_admin_action_logs_created_at ON admin_action_logs(created_at DESC);

-- RLS pour les tables admin
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE theme_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE cloudflare_stream_config ENABLE ROW LEVEL SECURITY;

-- Policies Admin
CREATE POLICY "Admins can view all admins"
  ON admins FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM admins WHERE id = auth.uid() AND is_active = true)
  );

CREATE POLICY "Super admins can manage admins"
  ON admins FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM admins 
      WHERE id = auth.uid() 
      AND role = 'super_admin' 
      AND is_active = true
    )
  );

-- Policies Shop Requests
CREATE POLICY "Anyone can create shop requests"
  ON shop_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view shop requests"
  ON shop_requests FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM admins WHERE id = auth.uid() AND is_active = true)
  );

CREATE POLICY "Admins can update shop requests"
  ON shop_requests FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM admins WHERE id = auth.uid() AND is_active = true)
  );

-- Données initiales
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('credit_per_minute', '{"live_video": 1}', 'Crédits consommés par minute de live vidéo'),
('cloudflare_stream', '{"centralized": true, "api_key": "", "account_id": ""}', 'Configuration Cloudflare Stream centralisée'),
('audio_mode_enabled', '{"enabled": true, "credit_cost": 0}', 'Mode audio global'),
('feature_costs', '{"negotiation": 0, "360_view": 50, "audio_per_product": 20}', 'Coûts en crédits des fonctionnalités');

INSERT INTO theme_templates (name, primary_color, secondary_color, background_type, background_value, is_premium, credit_cost) VALUES
('Ocean Blue', '#0EA5E9', '#0284C7', 'gradient', '', false, 0),
('Purple Dream', '#A855F7', '#7C3AED', 'gradient', '', false, 0),
('Sunset Orange', '#F97316', '#EA580C', 'gradient', '', false, 0),
('Forest Green', '#10B981', '#059669', 'gradient', '', false, 0),
('Royal Gold', '#F59E0B', '#D97706', 'gradient', '', true, 100),
('Diamond Black', '#1F2937', '#111827', 'gradient', '', true, 150);
-- ============================================
-- TABLES CHAT AUDIO
-- ============================================

-- Table des salles de chat audio
CREATE TABLE audio_chat_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_owner_id UUID NOT NULL REFERENCES shop_owners(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  total_participants INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des participants au chat audio
CREATE TABLE audio_chat_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES audio_chat_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  status TEXT DEFAULT 'connected', -- connected, muted, paused, in_private, ended
  is_talking BOOLEAN DEFAULT false,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  left_at TIMESTAMP WITH TIME ZONE,
  total_talk_time INTEGER DEFAULT 0, -- en secondes
  is_shop_owner BOOLEAN DEFAULT false
);

-- Table des conversations privées
CREATE TABLE audio_private_chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES audio_chat_rooms(id) ON DELETE CASCADE,
  shop_owner_id UUID NOT NULL,
  participant_id UUID NOT NULL REFERENCES audio_chat_participants(id),
  status TEXT DEFAULT 'active', -- active, ended
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE
);

-- Table des produits épinglés dans le chat
CREATE TABLE audio_chat_pinned_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES audio_chat_rooms(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  pinned_by UUID NOT NULL,
  pinned_by_name TEXT,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_audio_chat_rooms_shop_owner ON audio_chat_rooms(shop_owner_id);
CREATE INDEX idx_audio_chat_participants_room ON audio_chat_participants(room_id);
CREATE INDEX idx_audio_chat_participants_user ON audio_chat_participants(user_id);
CREATE INDEX idx_audio_private_chats_room ON audio_private_chats(room_id);
CREATE INDEX idx_audio_chat_pinned_products_room ON audio_chat_pinned_products(room_id);

-- RLS
ALTER TABLE audio_chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_private_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_chat_pinned_products ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view active audio rooms"
ON audio_chat_rooms FOR SELECT
USING (is_active = true);

CREATE POLICY "Shop owners can manage their audio rooms"
ON audio_chat_rooms FOR ALL
USING (auth.uid() = shop_owner_id);

CREATE POLICY "Participants can view their room participants"
ON audio_chat_participants FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM audio_chat_participants
    WHERE room_id = audio_chat_participants.room_id
    AND user_id = auth.uid()
  )
);

CREATE POLICY "Users can join audio rooms"
ON audio_chat_participants FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can update their own status"
ON audio_chat_participants FOR UPDATE
USING (user_id = auth.uid());