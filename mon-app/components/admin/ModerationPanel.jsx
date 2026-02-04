import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  Shield, Power, Video, MessageCircle, Music, 
  AlertTriangle, Check, X, Eye, Lock, Unlock
} from 'lucide-react';

const ModerationPanel = () => {
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchShops();
  }, []);

  const fetchShops = async () => {
    const { data } = await supabase
      .from('shop_owners')
      .select('*, subscription_plans(*)')
      .order('shop_name');
    setShops(data || []);
    setLoading(false);
  };

  const toggleFeature = async (shopId, feature, currentValue) => {
    const updates = { [feature]: !currentValue };
    
    await supabase
      .from('shop_owners')
      .update(updates)
      .eq('id', shopId);

    fetchShops();
  };

  const suspendShop = async (shopId, reason) => {
    if (!confirm('Suspendre cette boutique ? Elle sera désactivée immédiatement.')) {
      return;
    }

    await supabase
      .from('shop_owners')
      .update({ 
        is_active: false,
        suspension_reason: reason,
        suspended_at: new Date().toISOString()
      })
      .eq('id', shopId);

    fetchShops();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h2 className="text-3xl font-black mb-2">Panel de Modération</h2>
        <p className="text-white/40">Gérer les fonctionnalités et permissions des boutiques</p>
      </div>

      {/* Shops List */}
      <div className="grid grid-cols-2 gap-6">
        {shops.map(shop => (
          <motion.div
            key={shop.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white/5 border border-white/10 rounded-3xl p-6"
          >
            {/* Shop Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-3">
                {shop.logo_url ? (
                  <img src={shop.logo_url} className="w-12 h-12 rounded-xl object-cover" alt="" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                    <Shield size={24} />
                  </div>
                )}
                <div>
                  <div className="font-black text-lg">{shop.shop_name}</div>
                  <div className="text-xs text-white/40">{shop.subscription_plans?.display_name}</div>
                </div>
              </div>

              {shop.is_active ? (
                <span className="flex items-center gap-2 text-green-400 text-sm">
                  <Check size={16} /> Active
                </span>
              ) : (
                <span className="flex items-center gap-2 text-red-400 text-sm">
                  <X size={16} /> Suspendue
                </span>
              )}
            </div>

            {/* Feature Toggles */}
            <div className="space-y-3 mb-6">
              <FeatureToggle
                icon={Video}
                label="Live Streaming"
                enabled={shop.subscription_plans?.can_live_stream && shop.is_active}
                disabled={!shop.subscription_plans?.can_live_stream}
                onToggle={() => toggleFeature(shop.id, 'can_live_stream_override', shop.can_live_stream_override)}
              />

              <FeatureToggle
                icon={MessageCircle}
                label="Chat en Direct"
                enabled={shop.is_active}
                onToggle={() => toggleFeature(shop.id, 'chat_enabled', shop.chat_enabled)}
              />

              <FeatureToggle
                icon={Music}
                label="Mode Audio"
                enabled={shop.audio_per_category_enabled}
                disabled={!shop.subscription_plans?.can_audio_per_category}
                onToggle={() => toggleFeature(shop.id, 'audio_per_category_enabled', shop.audio_per_category_enabled)}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedShop(shop)}
                className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold flex items-center justify-center gap-2"
              >
                <Eye size={16} /> Détails
              </button>
              
              {shop.is_active ? (
                <button
                  onClick={() => suspendShop(shop.id, 'Violation des conditions')}
                  className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 rounded-xl text-red-400 font-bold flex items-center gap-2"
                >
                  <Lock size={16} /> Suspendre
                </button>
              ) : (
                <button
                  onClick={() => toggleFeature(shop.id, 'is_active', shop.is_active)}
                  className="px-4 py-2 bg-green-600/20 hover:bg-green-600/30 rounded-xl text-green-400 font-bold flex items-center gap-2"
                >
                  <Unlock size={16} /> Réactiver
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Shop Details Modal */}
      {selectedShop && (
        <ShopModerationModal
          shop={selectedShop}
          onClose={() => setSelectedShop(null)}
          onUpdate={fetchShops}
        />
      )}
    </div>
  );
};

const FeatureToggle = ({ icon: Icon, label, enabled, disabled, onToggle }) => (
  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
    <div className="flex items-center gap-3">
      <Icon size={18} className={enabled ? 'text-green-400' : 'text-white/40'} />
      <span className="font-bold text-sm">{label}</span>
    </div>
    
    <button
      onClick={onToggle}
      disabled={disabled}
      className={`relative w-12 h-6 rounded-full transition-colors ${
        disabled ? 'bg-white/10 cursor-not-allowed' :
        enabled ? 'bg-green-600' : 'bg-white/20'
      }`}
    >
      <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
        enabled ? 'translate-x-6' : 'translate-x-0'
      }`} />
    </button>
  </div>
);

const ShopModerationModal = ({ shop, onClose, onUpdate }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        onClick={e => e.stopPropagation()}
        className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-2xl w-full"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-black">Modération: {shop.shop_name}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        <div className="space-y-4">
          <DetailRow label="Email" value={shop.email} />
          <DetailRow label="Téléphone" value={shop.phone || '-'} />
          <DetailRow label="Plan" value={shop.subscription_plans?.display_name} />
          <DetailRow label="Crédits Live" value={`${shop.live_credits || 0} crédits`} />
          <DetailRow 
            label="Statut" 
            value={shop.is_active ? 
              <span className="text-green-400">✓ Active</span> : 
              <span className="text-red-400">✗ Suspendue</span>
            } 
          />
          <DetailRow 
            label="Créée le" 
            value={new Date(shop.created_at).toLocaleDateString('fr-FR')} 
          />
        </div>

        <button
          onClick={onClose}
          className="w-full mt-6 py-3 bg-white/10 hover:bg-white/20 rounded-2xl font-bold"
        >
          Fermer
        </button>
      </motion.div>
    </motion.div>
  );
};

const DetailRow = ({ label, value }) => (
  <div className="flex items-start gap-4">
    <div className="text-sm text-white/40 font-bold min-w-[120px]">{label}</div>
    <div className="font-bold text-white flex-1">{value}</div>
  </div>
);

export default ModerationPanel;