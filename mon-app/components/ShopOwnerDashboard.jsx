import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Package, Users, MessageSquare, Video, CreditCard, Settings, 
  Palette, Bell, BarChart3, Plus, Edit, Trash2, Eye, Radio, 
  ShoppingCart, Heart, DollarSign, Clock, TrendingUp, AlertCircle,
  Upload, Image, Save, X, Check, Gavel, Store, Lock, Mail, Phone,
  MapPin, Tag, Layers, Music, Camera, Sparkles, Grid, List, Search,
  Filter, Download, RefreshCw, ChevronRight, Maximize2
} from 'lucide-react';
import {
  ProductEditorModal,
  CategoryEditorModal,
  PopupEditorModal,
  ThemeEditorModal
} from './EditorModals';

const ShopOwnerDashboard = ({ shopOwnerId }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [shopData, setShopData] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [liveParticipants, setLiveParticipants] = useState([]);
  const [chatParticipants, setChatParticipants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({});
  
  // Modals
  const [showProductEditor, setShowProductEditor] = useState(null);
  const [showCategoryEditor, setShowCategoryEditor] = useState(null);
  const [showPopupEditor, setShowPopupEditor] = useState(false);
  const [showThemeEditor, setShowThemeEditor] = useState(false);
  const [showCreditPurchase, setShowCreditPurchase] = useState(false);
  const [showNegotiationDetail, setShowNegotiationDetail] = useState(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    fetchDashboardData();
    
    // Écoute en temps réel des négociations
    const channel = supabase
      .channel(`shop:${shopOwnerId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'negotiation_sessions',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, () => {
        fetchNegotiations();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [shopOwnerId]);

  const fetchDashboardData = async () => {
    // Données boutique
    const { data: shop } = await supabase
      .from('shop_owners')
      .select('*, subscription_plans(*)')
      .eq('id', shopOwnerId)
      .single();
    setShopData(shop);

    // Produits
    const { data: prods } = await supabase
      .from('products')
      .select('*, category:categories(name), images:product_images(*)')
      .eq('shop_owner_id', shopOwnerId)
      .order('created_at', { ascending: false });
    setProducts(prods || []);

    // Catégories
    const { data: cats } = await supabase
      .from('categories')
      .select('*')
      .eq('shop_owner_id', shopOwnerId)
      .order('display_order');
    setCategories(cats || []);

    // Négociations
    await fetchNegotiations();

    // Participants Live
    const { data: liveUsers } = await supabase
      .from('chat_messages')
      .select('sender_id, sender_name, sender_color, created_at')
      .eq('shop_owner_id', shopOwnerId)
      .order('created_at', { ascending: false });
    
    const uniqueLive = Array.from(new Map(liveUsers?.map(u => [u.sender_id, u])).values());
    setLiveParticipants(uniqueLive.slice(0, 50));

    // Commandes
    const { data: ordersData } = await supabase
      .from('orders')
      .select('*, customer:customers(full_name, phone)')
      .eq('shop_owner_id', shopOwnerId)
      .order('created_at', { ascending: false });
    setOrders(ordersData || []);

    calculateStats(prods, ordersData);
  };

  const fetchNegotiations = async () => {
    const { data: negs } = await supabase
      .from('negotiation_sessions')
      .select('*, product:products(name, price, images:product_images(image_url))')
      .eq('shop_owner_id', shopOwnerId)
      .order('started_at', { ascending: false });
    setNegotiations(negs || []);
  };

  const calculateStats = (prods, ordersData) => {
    setStats({
      totalProducts: prods?.length || 0,
      lowStockProducts: prods?.filter(p => p.stock_quantity < 5).length || 0,
      activeNegotiations: negotiations.filter(n => n.status === 'pending').length,
      totalOrders: ordersData?.length || 0,
      totalRevenue: ordersData?.reduce((sum, o) => sum + o.total_amount, 0) || 0
    });
  };

  const saveProduct = async (productData) => {
    const { images, ...product } = productData;
    
    if (product.id) {
      await supabase.from('products').update(product).eq('id', product.id);
      
      // Update images
      await supabase.from('product_images').delete().eq('product_id', product.id);
      if (images?.length > 0) {
        await supabase.from('product_images').insert(
          images.map(img => ({ ...img, product_id: product.id }))
        );
      }
    } else {
      const { data: newProduct } = await supabase
        .from('products')
        .insert([{ ...product, shop_owner_id: shopOwnerId }])
        .select()
        .single();
      
      if (images?.length > 0) {
        await supabase.from('product_images').insert(
          images.map(img => ({ ...img, product_id: newProduct.id }))
        );
      }
    }
    
    fetchDashboardData();
    setShowProductEditor(null);
  };

  const deleteProduct = async (productId) => {
    if (confirm('Supprimer ce produit ?')) {
      await supabase.from('products').delete().eq('id', productId);
      fetchDashboardData();
    }
  };

  const saveCategory = async (category) => {
    if (category.id) {
      await supabase.from('categories').update(category).eq('id', category.id);
    } else {
      await supabase.from('categories').insert([{ ...category, shop_owner_id: shopOwnerId }]);
    }
    fetchDashboardData();
    setShowCategoryEditor(null);
  };

  const deleteCategory = async (categoryId) => {
    if (confirm('Supprimer ce rayon ? Tous les produits associés seront supprimés.')) {
      await supabase.from('categories').delete().eq('id', categoryId);
      fetchDashboardData();
    }
  };

  const savePopup = async (popupData) => {
    await supabase
      .from('shop_owners')
      .update({
        popup_enabled: popupData.enabled,
        popup_title: popupData.title,
        popup_content: popupData.content,
        popup_image_url: popupData.image_url,
        popup_show_on_load: popupData.show_on_load
      })
      .eq('id', shopOwnerId);
    
    fetchDashboardData();
    setShowPopupEditor(false);
  };

  const saveTheme = async (themeData) => {
    await supabase
      .from('shop_owners')
      .update({
        theme_primary_color: themeData.primary_color,
        theme_secondary_color: themeData.secondary_color,
        theme_background_type: themeData.background_type,
        theme_background_value: themeData.background_value,
        logo_url: themeData.logo_url
      })
      .eq('id', shopOwnerId);
    
    fetchDashboardData();
    setShowThemeEditor(false);
  };

  const respondToNegotiation = async (negotiationId, offered_price, status) => {
    await supabase
      .from('negotiation_sessions')
      .update({ offered_price, status })
      .eq('id', negotiationId);
    
    fetchNegotiations();
    setShowNegotiationDetail(null);
  };

  const filteredProducts = products.filter(p =>
    p.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tabs = [
    { id: 'overview', icon: Home, label: 'Vue d\'ensemble' },
    { id: 'products', icon: Package, label: 'Produits', badge: stats.totalProducts },
    { id: 'categories', icon: Layers, label: 'Rayons', badge: categories.length },
    { id: 'negotiations', icon: Gavel, label: 'Négociations', badge: negotiations.filter(n => n.status === 'pending').length },
    { id: 'customers', icon: Users, label: 'Clients' },
    { id: 'orders', icon: ShoppingCart, label: 'Commandes', badge: orders.length },
    { id: 'live', icon: Video, label: 'Live & Chat' },
    { id: 'settings', icon: Settings, label: 'Paramètres' }
  ];

  if (!shopData) {
    return (
      <div className="h-screen bg-[#020202] text-white flex items-center justify-center">
        <div className="text-center">
          <Store size={64} className="mx-auto mb-4 opacity-20" />
          <p>Chargement du dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020202] text-white font-sans">
      
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-80 bg-black/40 backdrop-blur-xl border-r border-white/10 p-6 flex flex-col z-50 overflow-y-auto">
        
        {/* Logo & Shop Info */}
        <div className="mb-8 pb-6 border-b border-white/10">
          <div className="flex items-center gap-4 mb-4">
            {shopData?.logo_url ? (
              <img src={shopData.logo_url} className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-500/30" alt="Logo" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                <Store size={32} />
              </div>
            )}
            <div className="flex-1">
              <h2 className="font-black text-xl leading-tight">{shopData?.shop_name}</h2>
              <p className="text-xs text-white/40 mt-1">{shopData?.subscription_plans?.display_name || 'Free Plan'}</p>
            </div>
          </div>

          {/* Crédits Live */}
          <div className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 border border-yellow-500/30 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Video size={16} className="text-yellow-400" />
                <span className="text-xs text-white/60 font-bold">Crédits Live</span>
              </div>
              <button
                onClick={() => setShowCreditPurchase(true)}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <Plus size={14} className="text-yellow-400" />
              </button>
            </div>
            <div className="text-3xl font-black text-yellow-400 mb-1">
              {shopData?.live_credits || 0}
            </div>
            <div className="text-[10px] text-white/40">
              ≈ {Math.floor((shopData?.live_credits || 0) / 1)} min de live
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all relative group ${
                activeTab === tab.id ? 'text-white' : 'text-white/40 hover:text-white hover:bg-white/5'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTab" 
                  className="absolute inset-0 bg-white/10 rounded-2xl border border-white/10"
                />
              )}
              <tab.icon size={20} className="relative z-10" />
              <span className="relative z-10 font-bold text-sm flex-1 text-left">{tab.label}</span>
              
              {tab.badge > 0 && (
                <span className="relative z-10 bg-blue-600 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-black">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Quick Actions */}
        <div className="mt-auto pt-6 border-t border-white/10 space-y-2">
          <button 
            onClick={() => setShowProductEditor({})}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
          >
            <Plus size={18} /> Nouveau Produit
          </button>
          <button 
            onClick={() => setShowCategoryEditor({})}
            className="w-full py-3 bg-purple-600 hover:bg-purple-500 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
          >
            <Layers size={18} /> Nouveau Rayon
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-80 p-8">
        
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-black mb-2">
              {tabs.find(t => t.id === activeTab)?.label}
            </h1>
            <p className="text-white/40">
              Gérez votre boutique Elite Store
            </p>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={fetchDashboardData}
              className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-colors"
            >
              <RefreshCw size={20} />
            </button>
            <button className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-colors relative">
              <Bell size={20} />
              {negotiations.filter(n => n.status === 'pending').length > 0 && (
                <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-[#020202]" />
              )}
            </button>
          </div>
        </header>

        {/* Content */}
        <AnimatePresence mode="wait">
          
          {/* VUE D'ENSEMBLE */}
          {activeTab === 'overview' && (
            <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              
              {/* Stats Cards */}
              <div className="grid grid-cols-5 gap-6 mb-8">
                <div className="bg-gradient-to-br from-blue-600/20 to-blue-900/20 border border-blue-500/30 rounded-3xl p-6">
                  <Package className="text-blue-400 mb-3" size={32} />
                  <div className="text-3xl font-black mb-1">{stats.totalProducts}</div>
                  <div className="text-sm text-white/60">Produits</div>
                </div>

                <div className="bg-gradient-to-br from-orange-600/20 to-orange-900/20 border border-orange-500/30 rounded-3xl p-6">
                  <AlertCircle className="text-orange-400 mb-3" size={32} />
                  <div className="text-3xl font-black mb-1">{stats.lowStockProducts}</div>
                  <div className="text-sm text-white/60">Stock Faible</div>
                </div>

                <div className="bg-gradient-to-br from-purple-600/20 to-purple-900/20 border border-purple-500/30 rounded-3xl p-6">
                  <Gavel className="text-purple-400 mb-3" size={32} />
                  <div className="text-3xl font-black mb-1">{stats.activeNegotiations}</div>
                  <div className="text-sm text-white/60">Négociations</div>
                </div>

                <div className="bg-gradient-to-br from-green-600/20 to-green-900/20 border border-green-500/30 rounded-3xl p-6">
                  <ShoppingCart className="text-green-400 mb-3" size={32} />
                  <div className="text-3xl font-black mb-1">{stats.totalOrders}</div>
                  <div className="text-sm text-white/60">Commandes</div>
                </div>

                <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-900/20 border border-yellow-500/30 rounded-3xl p-6">
                  <DollarSign className="text-yellow-400 mb-3" size={32} />
                  <div className="text-3xl font-black mb-1">{stats.totalRevenue?.toFixed(0)}€</div>
                  <div className="text-sm text-white/60">Revenu Total</div>
                </div>
              </div>

              {/* Alertes Stock Faible */}
              {stats.lowStockProducts > 0 && (
                <div className="bg-orange-600/10 border border-orange-500/30 rounded-3xl p-6 mb-6">
                  <div className="flex items-center gap-3 mb-4">
                    <AlertCircle className="text-orange-400" size={24} />
                    <h3 className="font-black text-xl">⚠️ Alertes Stock Critique</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {products.filter(p => p.stock_quantity < 5).map(p => (
                      <div key={p.id} className="flex items-center justify-between bg-black/20 p-4 rounded-2xl">
                        <div className="flex items-center gap-3">
                          {p.images?.[0] && (
                            <div className="w-12 h-12 rounded-xl overflow-hidden" style={{ backgroundColor: p.main_color + '40' }}>
                              <img src={p.images[0].image_url} className="w-full h-full object-cover opacity-80" alt="" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold">{p.name}</div>
                            <div className="text-sm text-white/40">{p.category?.name}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-orange-400">{p.stock_quantity}</div>
                          <div className="text-xs text-white/40">restants</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Négociations en attente */}
              {negotiations.filter(n => n.status === 'pending').length > 0 && (
                <div className="bg-purple-600/10 border border-purple-500/30 rounded-3xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-black text-xl flex items-center gap-2">
                      <Gavel size={24} className="text-purple-400" />
                      Négociations en Attente
                    </h3>
                    <span className="bg-purple-600/20 text-purple-400 px-3 py-1 rounded-full text-sm font-black">
                      {negotiations.filter(n => n.status === 'pending').length} nouvelles
                    </span>
                  </div>
                  <div className="space-y-3">
                    {negotiations.filter(n => n.status === 'pending').slice(0, 3).map(neg => (
                      <button
                        key={neg.id}
                        onClick={() => setShowNegotiationDetail(neg)}
                        className="w-full flex items-center gap-4 bg-white/5 hover:bg-white/10 p-4 rounded-2xl transition-all text-left"
                      >
                        {neg.product?.images?.[0] && (
                          <img src={neg.product.images[0].image_url} className="w-16 h-16 rounded-xl object-cover" alt="" />
                        )}
                        <div className="flex-1">
                          <div className="font-bold mb-1">{neg.product?.name}</div>
                          <div className="text-sm text-white/60">
                            Client #{neg.client_id.slice(0, 8)} • {new Date(neg.started_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-white/40">Prix initial</div>
                          <div className="text-xl font-black text-blue-400">{neg.initial_price}€</div>
                        </div>
                        <ChevronRight className="text-white/40" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* PRODUITS */}
          {activeTab === 'products' && (
            <motion.div key="products" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              
              {/* Toolbar */}
              <div className="flex justify-between items-center mb-6">
                <div className="flex gap-3">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
                    <input
                      placeholder="Rechercher un produit..."
                      className="pl-12 pr-6 py-3 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500 w-96 text-white"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <button className="px-4 py-3 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center gap-2">
                    <Filter size={18} /> Filtrer
                  </button>
                </div>
                
                <div className="flex gap-3">
                  <div className="bg-white/5 p-1 rounded-xl flex gap-1">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white/10' : 'hover:bg-white/5'}`}
                    >
                      <Grid size={18} />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white/10' : 'hover:bg-white/5'}`}
                    >
                      <List size={18} />
                    </button>
                  </div>
                  <button
                    onClick={() => setShowProductEditor({})}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold flex items-center gap-2"
                  >
                    <Plus size={18} /> Nouveau Produit
                  </button>
                </div>
              </div>

              {/* Produits Grid */}
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-3 gap-6">
                  {filteredProducts.map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onEdit={() => setShowProductEditor(product)}
                      onDelete={() => deleteProduct(product.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredProducts.map(product => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      onEdit={() => setShowProductEditor(product)}
                      onDelete={() => deleteProduct(product.id)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* RAYONS/CATÉGORIES */}
          {activeTab === 'categories' && (
            <motion.div key="categories" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              
              <div className="flex justify-between items-center mb-6">
                <div className="bg-blue-600/10 border border-blue-500/30 px-4 py-2 rounded-full">
                  <p className="text-sm text-blue-400 font-bold">
                    {categories.length} / {shopData?.subscription_plans?.max_categories || '∞'} rayons utilisés
                  </p>
                </div>
                <button
                  onClick={() => setShowCategoryEditor({})}
                  disabled={categories.length >= (shopData?.subscription_plans?.max_categories || Infinity)}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-2xl font-bold flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus size={18} /> Nouveau Rayon
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {categories.map(cat => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    productsCount={products.filter(p => p.category_id === cat.id).length}
                    onEdit={() => setShowCategoryEditor(cat)}
                    onDelete={() => deleteCategory(cat.id)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* NÉGOCIATIONS */}
          {activeTab === 'negotiations' && (
            <motion.div key="negotiations" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="space-y-4">
                {negotiations.map(neg => (
                  <NegotiationCard
                    key={neg.id}
                    negotiation={neg}
                    onClick={() => setShowNegotiationDetail(neg)}
                  />
                ))}
                {negotiations.length === 0 && (
                  <div className="text-center py-20 text-white/40">
                    <Gavel size={64} className="mx-auto mb-4 opacity-20" />
                    <p className="text-lg font-bold">Aucune négociation en cours</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* CLIENTS */}
          {activeTab === 'customers' && (
            <motion.div key="customers" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
                  <h3 className="text-sm text-white/60 font-bold mb-4 uppercase tracking-wider">Participants Live</h3>
                  <div className="text-3xl font-black mb-2">{liveParticipants.length}</div>
                  <p className="text-xs text-white/40">Utilisateurs uniques</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
                  <h3 className="text-sm text-white/60 font-bold mb-4 uppercase tracking-wider">Clients Acheteurs</h3>
                  <div className="text-3xl font-black mb-2">{new Set(orders.map(o => o.customer_id)).size}</div>
                  <p className="text-xs text-white/40">Clients avec commandes</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
                <h3 className="text-sm text-white/60 font-bold mb-4 uppercase tracking-wider">Taux Conversion</h3>
                  <div className="text-3xl font-black mb-2">
                    {((new Set(orders.map(o => o.customer_id)).size / Math.max(liveParticipants.length, 1)) * 100).toFixed(1)}%
                  </div>
                  <p className="text-xs text-white/40">Visiteurs → Acheteurs</p>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
                <div className="p-6 border-b border-white/10">
                  <h3 className="font-black text-xl">Liste des Participants</h3>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4">
                    {liveParticipants.map((participant, i) => (
                      <div key={i} className="bg-white/5 p-4 rounded-2xl flex items-center gap-3">
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm"
                          style={{ backgroundColor: participant.sender_color }}
                        >
                          {participant.sender_name?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-sm">{participant.sender_name || 'Anonyme'}</div>
                          <div className="text-xs text-white/40">
                            {new Date(participant.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* COMMANDES */}
          {activeTab === 'orders' && (
            <motion.div key="orders" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr className="text-left text-xs uppercase tracking-wider text-white/60">
                      <th className="p-4">N° Commande</th>
                      <th className="p-4">Client</th>
                      <th className="p-4">Montant</th>
                      <th className="p-4">Statut</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id} className="border-t border-white/5 hover:bg-white/5">
                        <td className="p-4">
                          <span className="font-mono font-bold text-sm">{order.order_number}</span>
                        </td>
                        <td className="p-4">
                          <div>
                            <div className="font-bold text-sm">{order.customer?.full_name}</div>
                            <div className="text-xs text-white/40">{order.customer?.phone}</div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="text-xl font-black text-blue-400">{order.total_amount}€</span>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-black ${
                            order.status === 'confirmed' ? 'bg-green-600/20 text-green-400' :
                            order.status === 'pending' ? 'bg-orange-600/20 text-orange-400' :
                            'bg-gray-600/20 text-gray-400'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="p-4 text-sm text-white/60">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <button className="p-2 hover:bg-white/10 rounded-lg">
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {orders.length === 0 && (
                  <div className="text-center py-20 text-white/40">
                    <ShoppingCart size={64} className="mx-auto mb-4 opacity-20" />
                    <p className="text-lg font-bold">Aucune commande</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* PARAMÈTRES */}
          {activeTab === 'settings' && (
            <motion.div key="settings" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-4xl space-y-6">
              
              {/* Profil */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                  <Store size={20} /> Informations du Profil
                </h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs text-white/60 font-bold mb-2 block">Nom de la Boutique</label>
                    <input defaultValue={shopData?.shop_name} className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-white/60 font-bold mb-2 block">Email</label>
                    <input defaultValue={shopData?.email} className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-white/60 font-bold mb-2 block">Téléphone</label>
                    <input defaultValue={shopData?.phone} className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-white/60 font-bold mb-2 block">WhatsApp</label>
                    <input defaultValue={shopData?.whatsapp_number} className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white" />
                  </div>
                </div>
                <button className="mt-6 px-8 py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold">
                  Enregistrer
                </button>
              </div>

              {/* Thème */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-black flex items-center gap-2">
                    <Palette size={20} /> Personnalisation du Thème
                  </h3>
                  <button
                    onClick={() => setShowThemeEditor(true)}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-2xl font-bold"
                  >
                    Éditer le Thème
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl">
                    <div className="text-xs text-white/60 mb-2">Couleur Primaire</div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: shopData?.theme_primary_color }} />
                      <span className="font-mono text-sm">{shopData?.theme_primary_color}</span>
                    </div>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl">
                    <div className="text-xs text-white/60 mb-2">Couleur Secondaire</div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: shopData?.theme_secondary_color }} />
                      <span className="font-mono text-sm">{shopData?.theme_secondary_color}</span>
                    </div>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl">
                    <div className="text-xs text-white/60 mb-2">Logo</div>
                    {shopData?.logo_url ? (
                      <img src={shopData.logo_url} className="w-12 h-12 rounded-lg object-cover" alt="Logo" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center text-xs">Non défini</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Popup */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-black flex items-center gap-2">
                    <Bell size={20} /> Popup d'Annonce
                  </h3>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <span className="text-sm text-white/60">Activé</span>
                    <input type="checkbox" defaultChecked={shopData?.popup_enabled} className="w-6 h-6" />
                  </label>
                </div>
                <button
                  onClick={() => setShowPopupEditor(true)}
                  className="w-full py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold border-2 border-dashed border-white/20"
                >
                  Éditer le Popup
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* MODALS */}
      {showProductEditor !== null && (
        <ProductEditorModal
          product={showProductEditor.id ? showProductEditor : null}
          categories={categories}
          onClose={() => setShowProductEditor(null)}
          onSave={saveProduct}
        />
      )}

      {showCategoryEditor !== null && (
        <CategoryEditorModal
          category={showCategoryEditor.id ? showCategoryEditor : null}
          onClose={() => setShowCategoryEditor(null)}
          onSave={saveCategory}
          canAudio={shopData?.subscription_plans?.can_audio_per_category}
        />
      )}

      <PopupEditorModal
        isOpen={showPopupEditor}
        popupData={shopData}
        onClose={() => setShowPopupEditor(false)}
        onSave={savePopup}
      />

      <ThemeEditorModal
        isOpen={showThemeEditor}
        themeData={shopData}
        onClose={() => setShowThemeEditor(false)}
        onSave={saveTheme}
      />

      {showNegotiationDetail && (
        <NegotiationDetailModal
          negotiation={showNegotiationDetail}
          onClose={() => setShowNegotiationDetail(null)}
          onRespond={respondToNegotiation}
        />
      )}

      {showCreditPurchase && (
        <CreditPurchaseModal
          isOpen={showCreditPurchase}
          currentCredits={shopData?.live_credits || 0}
          onClose={() => setShowCreditPurchase(false)}
        />
      )}
    </div>
  );
};

// ============================================
// COMPOSANTS AUXILIAIRES
// ============================================

const ProductCard = ({ product, onEdit, onDelete }) => (
  <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all group">
    <div className="h-48 bg-gradient-to-br from-white/10 to-transparent relative" style={{ backgroundColor: product.main_color + '40' }}>
      {product.images?.[0] && (
        <img src={product.images[0].image_url} className="w-full h-full object-cover opacity-80" alt={product.name} />
      )}
      {product.has_360_view && (
        <div className="absolute top-3 right-3 bg-blue-600 px-2 py-1 rounded-lg text-xs font-black flex items-center gap-1">
          <Sparkles size={12} /> 360°
        </div>
      )}
    </div>
    <div className="p-6">
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-black text-lg leading-tight flex-1">{product.name}</h3>
        <span className={`px-2 py-1 rounded-full text-[10px] font-black ml-2 ${
          product.stock_quantity < 5 ? 'bg-red-600/20 text-red-400' : 'bg-green-600/20 text-green-400'
        }`}>
          {product.stock_quantity}
        </span>
      </div>
      <div className="text-sm text-white/40 mb-3">{product.category?.name}</div>
      <div className="text-2xl font-black text-blue-400 mb-4">{product.price}€</div>
      <div className="flex gap-2">
        <button onClick={onEdit} className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center gap-2">
          <Edit size={14} /> Modifier
        </button>
        <button onClick={onDelete} className="p-2 bg-red-600/20 hover:bg-red-600/30 rounded-xl">
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  </div>
);

const ProductRow = ({ product, onEdit, onDelete }) => (
  <div className="flex items-center gap-4 bg-white/5 border border-white/10 p-4 rounded-2xl hover:border-white/20 transition-all">
    <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0" style={{ backgroundColor: product.main_color + '40' }}>
      {product.images?.[0] && (
        <img src={product.images[0].image_url} className="w-full h-full object-cover opacity-80" alt="" />
      )}
    </div>
    <div className="flex-1">
      <div className="font-black mb-1">{product.name}</div>
      <div className="text-sm text-white/40">{product.category?.name}</div>
    </div>
    <div className="text-2xl font-black text-blue-400 w-24">{product.price}€</div>
    <div className={`px-3 py-1 rounded-full text-xs font-black w-24 text-center ${
      product.stock_quantity < 5 ? 'bg-red-600/20 text-red-400' : 'bg-green-600/20 text-green-400'
    }`}>
      Stock: {product.stock_quantity}
    </div>
    <div className="flex gap-2">
      <button onClick={onEdit} className="p-2 hover:bg-white/10 rounded-lg">
        <Edit size={16} />
      </button>
      <button onClick={onDelete} className="p-2 hover:bg-red-600/20 rounded-lg">
        <Trash2 size={16} className="text-red-400" />
      </button>
    </div>
  </div>
);

const CategoryCard = ({ category, productsCount, onEdit, onDelete }) => (
  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 hover:border-white/20 transition-all">
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center gap-3 flex-1">
        <span className="text-5xl">{category.icon}</span>
        <div>
          <h3 className="font-black text-xl mb-1">{category.name}</h3>
          <p className="text-sm text-white/40">{category.description}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={onEdit} className="p-2 bg-white/10 hover:bg-white/20 rounded-xl">
          <Edit size={16} />
        </button>
        <button onClick={onDelete} className="p-2 bg-red-600/20 hover:bg-red-600/30 rounded-xl">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
    <div className="flex items-center gap-4 pt-4 border-t border-white/10">
      <div className="bg-blue-600/10 px-3 py-1 rounded-full">
        <span className="text-sm font-bold text-blue-400">{productsCount} produits</span>
      </div>
      {category.category_audio_url && (
        <div className="bg-purple-600/10 px-3 py-1 rounded-full flex items-center gap-2">
          <Music size={14} className="text-purple-400" />
          <span className="text-xs font-bold text-purple-400">Audio</span>
        </div>
      )}
    </div>
  </div>
);

const NegotiationCard = ({ negotiation, onClick }) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-4 bg-white/5 border border-white/10 hover:border-purple-500/50 p-6 rounded-3xl transition-all text-left"
  >
    {negotiation.product?.images?.[0] && (
      <img src={negotiation.product.images[0].image_url} className="w-20 h-20 rounded-2xl object-cover" alt="" />
    )}
    <div className="flex-1">
      <div className="font-black text-lg mb-1">{negotiation.product?.name}</div>
      <div className="text-sm text-white/60 mb-2">
        Client #{negotiation.client_id.slice(0, 8)} • Session #{negotiation.session_id.slice(0, 8)}
      </div>
      <div className="flex items-center gap-3">
        <div className="text-xs text-white/40">Démarré le {new Date(negotiation.started_at).toLocaleDateString()}</div>
        <span className={`px-2 py-1 rounded-full text-xs font-black ${
          negotiation.status === 'pending' ? 'bg-orange-600/20 text-orange-400' :
          negotiation.status === 'accepted' ? 'bg-green-600/20 text-green-400' :
          'bg-red-600/20 text-red-400'
        }`}>
          {negotiation.status}
        </span>
      </div>
    </div>
    <div className="text-right">
      <div className="text-sm text-white/40 mb-1">Prix initial</div>
      <div className="text-3xl font-black text-blue-400">{negotiation.initial_price}€</div>
    </div>
    <ChevronRight className="text-white/40" />
  </button>
);

// Modals supplémentaires simples
const NegotiationDetailModal = ({ negotiation, onClose, onRespond }) => {
  if (!negotiation) return null;
  
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-8" onClick={onClose}>
      <div className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-2xl w-full" onClick={e => e.stopPropagation()}>
        <h3 className="text-2xl font-black mb-6">Détails de la Négociation</h3>
        <p className="text-white/60 mb-6">Fonctionnalité à développer</p>
        <button onClick={onClose} className="w-full py-3 bg-white/10 rounded-2xl font-bold">
          Fermer
        </button>
      </div>
    </div>
  );
};

const CreditPurchaseModal = ({ isOpen, currentCredits, onClose }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-8" onClick={onClose}>
      <div className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-2xl w-full" onClick={e => e.stopPropagation()}>
        <h3 className="text-2xl font-black mb-6">Acheter des Crédits Live</h3>
        <p className="text-white/60 mb-6">Crédits actuels: {currentCredits}</p>
        <p className="text-white/60 mb-6">Fonctionnalité de paiement à développer</p>
        <button onClick={onClose} className="w-full py-3 bg-white/10 rounded-2xl font-bold">
          Fermer
        </button>
      </div>
    </div>
  );
};

export default ShopOwnerDashboard;