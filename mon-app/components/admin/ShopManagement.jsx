import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  Store, Search, Filter, Plus, Edit, Trash2, Eye, 
  Power, CreditCard, Settings, Download, RefreshCw,
  AlertTriangle, CheckCircle, XCircle, MoreVertical
} from 'lucide-react';

const ShopManagement = ({ currentAdmin }) => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedShop, setSelectedShop] = useState(null);

  useEffect(() => {
    fetchShops();
  }, [filterStatus]);

  const fetchShops = async () => {
    setLoading(true);
    let query = supabase
      .from('shop_owners')
      .select('*, subscription_plans(*)')
      .order('created_at', { ascending: false });

    if (filterStatus !== 'all') {
      query = query.eq('is_active', filterStatus === 'active');
    }

    const { data } = await query;
    setShops(data || []);
    setLoading(false);
  };

  const toggleShopStatus = async (shopId, currentStatus) => {
    await supabase
      .from('shop_owners')
      .update({ is_active: !currentStatus })
      .eq('id', shopId);

    // Log de l'action
    await supabase.from('admin_action_logs').insert([{
      admin_id: currentAdmin.id,
      action_type: currentStatus ? 'deactivate_shop' : 'activate_shop',
      target_type: 'shop',
      target_id: shopId,
      action_details: { previous_status: currentStatus, new_status: !currentStatus }
    }]);

    fetchShops();
  };

  const deleteShop = async (shopId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette boutique ? Cette action est irréversible.')) {
      return;
    }

    await supabase.from('shop_owners').delete().eq('id', shopId);

    // Log
    await supabase.from('admin_action_logs').insert([{
      admin_id: currentAdmin.id,
      action_type: 'delete_shop',
      target_type: 'shop',
      target_id: shopId
    }]);

    fetchShops();
  };

  const filteredShops = shops.filter(shop =>
    shop.shop_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    shop.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header & Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black mb-2">Gestion des Boutiques</h2>
          <p className="text-white/40">{filteredShops.length} boutique(s) • {shops.filter(s => s.is_active).length} active(s)</p>
        </div>

        {currentAdmin.role === 'super_admin' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold flex items-center gap-2"
          >
            <Plus size={20} /> Créer une Boutique
          </button>
        )}
      </div>

      {/* Filters & Search */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par nom ou email..."
            className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500 text-white"
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500 text-white"
        >
          <option value="all">Tous les statuts</option>
          <option value="active">Actives</option>
          <option value="inactive">Inactives</option>
        </select>

        <button
          onClick={fetchShops}
          className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10"
        >
          <RefreshCw size={20} />
        </button>

        <button className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 flex items-center gap-2">
          <Download size={20} /> Exporter
        </button>
      </div>

      {/* Shops Table */}
      <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-white/5 border-b border-white/10">
            <tr className="text-left text-xs uppercase tracking-wider text-white/60">
              <th className="p-4">Boutique</th>
              <th className="p-4">Plan</th>
              <th className="p-4">Crédits Live</th>
              <th className="p-4">Contact</th>
              <th className="p-4">Statut</th>
              <th className="p-4">Créée le</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-white/40">
                  Chargement...
                </td>
              </tr>
            ) : filteredShops.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-white/40">
                  Aucune boutique trouvée
                </td>
              </tr>
            ) : (
              filteredShops.map(shop => (
                <tr key={shop.id} className="border-t border-white/5 hover:bg-white/5">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {shop.logo_url ? (
                        <img src={shop.logo_url} className="w-10 h-10 rounded-xl object-cover" alt="" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                          <Store size={20} />
                        </div>
                      )}
                      <div>
                        <div className="font-bold">{shop.shop_name}</div>
                        <div className="text-xs text-white/40">/{shop.shop_slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-3 py-1 bg-blue-600/20 text-blue-400 rounded-full text-xs font-bold">
                      {shop.subscription_plans?.display_name || 'Gratuit'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="font-black text-yellow-400">{shop.live_credits || 0}</div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm">{shop.email}</div>
                    <div className="text-xs text-white/40">{shop.phone}</div>
                  </td>
                  <td className="p-4">
                    {shop.is_active ? (
                      <span className="flex items-center gap-2 text-green-400 text-sm">
                        <CheckCircle size={16} /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 text-red-400 text-sm">
                        <XCircle size={16} /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-sm text-white/60">
                    {new Date(shop.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedShop(shop)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        title="Détails"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => toggleShopStatus(shop.id, shop.is_active)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        title={shop.is_active ? 'Désactiver' : 'Activer'}
                      >
                        <Power size={16} className={shop.is_active ? 'text-green-400' : 'text-red-400'} />
                      </button>
                      {currentAdmin.role === 'super_admin' && (
                        <>
                          <button
                            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => deleteShop(shop.id)}
                            className="p-2 hover:bg-red-600/20 rounded-lg transition-colors text-red-400"
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Création Boutique */}
      {showCreateModal && (
        <CreateShopModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchShops();
          }}
          currentAdmin={currentAdmin}
        />
      )}

      {/* Modal Détails Boutique */}
      {selectedShop && (
        <ShopDetailsModal
          shop={selectedShop}
          onClose={() => setSelectedShop(null)}
          onUpdate={fetchShops}
          currentAdmin={currentAdmin}
        />
      )}
    </div>
  );
};

// ============================================
// MODAL