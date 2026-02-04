import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { 
  Plus, Edit2, Trash2, Package, Layers, Bell, Palette,
  Radio, BarChart3, Users, ShoppingBag
} from 'lucide-react';
import {
  ProductEditorModal,
  CategoryEditorModal,
  PopupEditorModal,
  ThemeEditorModal
} from './EditorModals';

export const AdminDashboard = ({ shopOwnerId }) => {
  const [shopData, setShopData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('products');
  
  // Modals state
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showPopupEditor, setShowPopupEditor] = useState(false);
  const [showThemeEditor, setShowThemeEditor] = useState(false);

  useEffect(() => {
    fetchShopData();
    fetchCategories();
    fetchProducts();
  }, [shopOwnerId]);

  const fetchShopData = async () => {
    const { data } = await supabase
      .from('shop_owners')
      .select('*')
      .eq('id', shopOwnerId)
      .single();
    setShopData(data);
  };

  const fetchCategories = async () => {
    const { data } = await supabase
      .from('categories')
      .select('*')
      .eq('shop_owner_id', shopOwnerId)
      .order('display_order');
    setCategories(data || []);
  };

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, images:product_images(*), category:categories(name)')
      .eq('shop_owner_id', shopOwnerId)
      .order('created_at', { ascending: false });
    setProducts(data || []);
  };

  const saveProduct = async (productData) => {
    const { images, ...product } = productData;
    
    if (product.id) {
      // Update
      await supabase
        .from('products')
        .update(product)
        .eq('id', product.id);
      
      // Update images
      await supabase
        .from('product_images')
        .delete()
        .eq('product_id', product.id);
      
      if (images.length > 0) {
        await supabase
          .from('product_images')
          .insert(images.map(img => ({ ...img, product_id: product.id })));
      }
    } else {
      // Insert
      const { data: newProduct } = await supabase
        .from('products')
        .insert([{ ...product, shop_owner_id: shopOwnerId }])
        .select()
        .single();
      
      if (images.length > 0) {
        await supabase
          .from('product_images')
          .insert(images.map(img => ({ ...img, product_id: newProduct.id })));
      }
    }
    
    fetchProducts();
    setEditingProduct(null);
  };

  const deleteProduct = async (id) => {
    if (confirm('Supprimer ce produit ?')) {
      await supabase.from('products').delete().eq('id', id);
      fetchProducts();
    }
  };

  const saveCategory = async (categoryData) => {
    if (categoryData.id) {
      await supabase
        .from('categories')
        .update(categoryData)
        .eq('id', categoryData.id);
    } else {
      await supabase
        .from('categories')
        .insert([{ ...categoryData, shop_owner_id: shopOwnerId }]);
    }
    
    fetchCategories();
    setEditingCategory(null);
  };

  const deleteCategory = async (id) => {
    if (confirm('Supprimer cette catégorie ?')) {
      await supabase.from('categories').delete().eq('id', id);
      fetchCategories();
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
    
    fetchShopData();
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
    
    fetchShopData();
    setShowThemeEditor(false);
  };

  if (!shopData) return <div className="h-screen bg-[#020202] text-white flex items-center justify-center">Chargement...</div>;

  return (
    <div className="min-h-screen bg-[#020202] text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/40 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {shopData.logo_url && (
              <img src={shopData.logo_url} className="w-12 h-12 rounded-xl object-cover" alt="" />
            )}
            <div>
              <h1 className="text-2xl font-black">{shopData.shop_name}</h1>
              <p className="text-sm text-white/40">Dashboard Admin</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowThemeEditor(true)}
              className="px-4 py-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-xl font-bold flex items-center gap-2"
            >
              <Palette size={18} /> Thème
            </button>
            <button
              onClick={() => setShowPopupEditor(true)}
              className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 rounded-xl font-bold flex items-center gap-2"
            >
              <Bell size={18} /> Popup
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-6">
            {[
              { id: 'products', label: 'Produits', icon: Package },
              { id: 'categories', label: 'Rayons', icon: Layers },
              { id: 'stats', label: 'Statistiques', icon: BarChart3 }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 font-bold flex items-center gap-2 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-white'
                    : 'border-transparent text-white/40 hover:text-white'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* TAB: Produits */}
        {activeTab === 'products' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-black">Gestion des Produits</h2>
              <button
                onClick={() => setEditingProduct({})}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-black flex items-center gap-2"
              >
                <Plus size={20} /> Nouveau Produit
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {products.map(product => (
                <motion.div
                  key={product.id}
                  whileHover={{ scale: 1.02 }}
                  className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden"
                >
                  {product.images?.[0] && (
                    <img
                      src={product.images[0].image_url}
                      className="w-full h-48 object-cover"
                      alt=""
                    />
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-black leading-tight">{product.name}</h3>
                      <span className="text-blue-400 font-black text-lg">{product.price}€</span>
                    </div>
                    <p className="text-sm text-white/40 mb-1">{product.category?.name}</p>
                    <p className="text-xs text-white/60 mb-4">Stock: {product.stock_quantity}</p>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => setEditingProduct(product)}
                        className="flex-1 py-2 bg-blue-600/20 hover:bg-blue-600/30 rounded-lg font-bold flex items-center justify-center gap-2"
                      >
                        <Edit2 size={14} /> Modifier
                      </button>
                      <button
                        onClick={() => deleteProduct(product.id)}
                        className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: Catégories */}
        {activeTab === 'categories' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-black">Gestion des Rayons</h2>
              <button
                onClick={() => setEditingCategory({})}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-xl font-black flex items-center gap-2"
              >
                <Plus size={20} /> Nouveau Rayon
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {categories.map(category => (
                <div
                  key={category.id}
                  className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-4xl">{category.icon}</div>
                    <div>
                      <h3 className="font-black text-lg">{category.name}</h3>
                      <p className="text-sm text-white/40">{category.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingCategory(category)}
                      className="p-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => deleteCategory(category.id)}
                      className="p-2 bg-red-600/20 hover:bg-red-600/30 rounded-lg"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: Statistiques */}
        {activeTab === 'stats' && (
          <div>
            <h2 className="text-2xl font-black mb-6">Statistiques</h2>
            
            <div className="grid grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-blue-600/20 to-blue-600/5 border border-blue-500/30 rounded-2xl p-6">
                <div className="text-blue-400 mb-2"><Package size={24} /></div>
                <div className="text-3xl font-black mb-1">{products.length}</div>
                <div className="text-sm text-white/60">Produits</div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-600/20 to-purple-600/5 border border-purple-500/30 rounded-2xl p-6">
                <div className="text-purple-400 mb-2"><Layers size={24} /></div>
                <div className="text-3xl font-black mb-1">{categories.length}</div>
                <div className="text-sm text-white/60">Rayons</div>
              </div>
              
              <div className="bg-gradient-to-br from-green-600/20 to-green-600/5 border border-green-500/30 rounded-2xl p-6">
                <div className="text-green-400 mb-2"><ShoppingBag size={24} /></div>
                <div className="text-3xl font-black mb-1">0</div>
                <div className="text-sm text-white/60">Ventes</div>
              </div>
              
              <div className="bg-gradient-to-br from-orange-600/20 to-orange-600/5 border border-orange-500/30 rounded-2xl p-6">
                <div className="text-orange-400 mb-2"><Users size={24} /></div>
                <div className="text-3xl font-black mb-1">0</div>
                <div className="text-sm text-white/60">Visiteurs</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {editingProduct !== null && (
        <ProductEditorModal
          product={editingProduct.id ? editingProduct : null}
          categories={categories}
          onClose={() => setEditingProduct(null)}
          onSave={saveProduct}
        />
      )}

      {editingCategory !== null && (
        <CategoryEditorModal
          category={editingCategory.id ? editingCategory : null}
          onClose={() => setEditingCategory(null)}
          onSave={saveCategory}
          canAudio={shopData.audio_per_category_enabled}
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
    </div>
  );
};

export default AdminDashboard;