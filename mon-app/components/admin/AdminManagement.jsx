import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  Users, Plus, Edit, Trash2, Shield, Lock, 
  Unlock, Check, X, Mail, User
} from 'lucide-react';

const AdminManagement = ({ currentAdmin }) => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    const { data } = await supabase
      .from('admins')
      .select('*')
      .order('created_at', { ascending: false });
    setAdmins(data || []);
    setLoading(false);
  };

  const toggleAdminStatus = async (adminId, currentStatus) => {
    await supabase
      .from('admins')
      .update({ is_active: !currentStatus })
      .eq('id', adminId);
    
    fetchAdmins();
  };

  const deleteAdmin = async (adminId) => {
    if (adminId === currentAdmin.id) {
      alert('Vous ne pouvez pas supprimer votre propre compte admin !');
      return;
    }

    if (!confirm('Supprimer cet administrateur ?')) return;

    await supabase
      .from('admins')
      .delete()
      .eq('id', adminId);
    
    fetchAdmins();
  };

  const isSuperAdmin = currentAdmin.role === 'super_admin';

  return (
    <div className="space-y-6 max-w-6xl">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black mb-2">Gestion des Administrateurs</h2>
          <p className="text-white/40">{admins.length} administrateur(s)</p>
        </div>

        {isSuperAdmin && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold flex items-center gap-2"
          >
            <Plus size={20} /> Nouvel Admin
          </button>
        )}
      </div>

      {/* Admins Grid */}
      <div className="grid grid-cols-3 gap-6">
        {admins.map(admin => (
          <motion.div
            key={admin.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/5 border border-white/10 rounded-3xl p-6"
          >
            {/* Avatar & Info */}
            <div className="flex items-start gap-4 mb-6">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black ${
                admin.role === 'super_admin' 
                  ? 'bg-gradient-to-br from-yellow-600 to-orange-600' 
                  : 'bg-gradient-to-br from-blue-600 to-purple-600'
              }`}>
                {admin.full_name?.charAt(0) || 'A'}
              </div>
              <div className="flex-1">
                <h3 className="font-black text-lg mb-1">{admin.full_name}</h3>
                <p className="text-sm text-white/40 mb-2">{admin.email}</p>
                
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-black ${
                    admin.role === 'super_admin'
                      ? 'bg-yellow-600/20 text-yellow-400'
                      : 'bg-blue-600/20 text-blue-400'
                  }`}>
                    {admin.role === 'super_admin' ? 'Super Admin' : 'Admin Limité'}
                  </span>
                  
                  {admin.is_active ? (
                    <Check size={14} className="text-green-400" />
                  ) : (
                    <X size={14} className="text-red-400" />
                  )}
                </div>
              </div>
            </div>

            {/* Permissions */}
            {admin.role === 'limited_admin' && (
              <div className="bg-white/5 rounded-xl p-4 mb-4">
                <div className="text-xs text-white/40 font-bold mb-3 uppercase">Permissions</div>
                <div className="space-y-2 text-sm">
                  {admin.permissions?.can_create_shops && (
                    <div className="flex items-center gap-2">
                      <Check size={14} className="text-green-400" />
                      <span>Créer des boutiques</span>
                    </div>
                  )}
                  {!admin.permissions?.can_manage_plans && (
                    <div className="flex items-center gap-2 text-white/40">
                      <X size={14} className="text-red-400" />
                      <span>Gérer les plans</span>
                    </div>
                  )}
                  {!admin.permissions?.can_manage_credits && (
                    <div className="flex items-center gap-2 text-white/40">
                      <X size={14} className="text-red-400" />
                      <span>Gérer les crédits</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <div className="text-xs text-white/40 mb-1">Créé le</div>
                <div className="text-sm font-bold">
                  {new Date(admin.created_at).toLocaleDateString('fr-FR')}
                </div>
              </div>
              {admin.last_login && (
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <div className="text-xs text-white/40 mb-1">Dernière connexion</div>
                  <div className="text-sm font-bold">
                    {new Date(admin.last_login).toLocaleDateString('fr-FR')}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            {isSuperAdmin && admin.id !== currentAdmin.id && (
              <div className="flex gap-2">
                <button
                  onClick={() => toggleAdminStatus(admin.id, admin.is_active)}
                  className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  {admin.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                  {admin.is_active ? 'Désactiver' : 'Activer'}
                </button>
                <button
                  onClick={() => deleteAdmin(admin.id)}
                  className="p-2 bg-red-600/20 hover:bg-red-600/30 rounded-xl text-red-400"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}

            {admin.id === currentAdmin.id && (
              <div className="bg-blue-600/10 border border-blue-500/30 rounded-xl p-3 text-center">
                <span className="text-sm font-bold text-blue-400">Vous</span>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Create Admin Modal */}
      {showCreateModal && (
        <CreateAdminModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchAdmins();
          }}
          currentAdmin={currentAdmin}
        />
      )}
    </div>
  );
};

const CreateAdminModal = ({ onClose, onSuccess, currentAdmin }) => {
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    password: '',
    role: 'limited_admin',
    permissions: {
      can_create_shops: true,
      can_manage_plans: false,
      can_manage_credits: false,
      can_moderate: false,
      can_view_analytics: false
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Créer l'utilisateur dans Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: formData.email,
        password: formData.password,
        email_confirm: true
      });

      if (authError) throw authError;

      // Créer l'entrée dans la table admins
      const { error: insertError } = await supabase
        .from('admins')
        .insert([{
          email: formData.email,
          full_name: formData.full_name,
          role: formData.role,
          permissions: formData.permissions,
          created_by: currentAdmin.id,
          is_active: true
        }]);

      if (insertError) throw insertError;

      // Log de l'action
      await supabase.from('admin_action_logs').insert([{
        admin_id: currentAdmin.id,
        action_type: 'create_admin',
        target_type: 'admin',
        action_details: { 
          email: formData.email, 
          role: formData.role 
        }
      }]);

      onSuccess();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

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
          <h3 className="text-2xl font-black">Créer un Administrateur</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Nom complet</label>
              <input
                value={formData.full_name}
                onChange={e => setFormData({...formData, full_name: e.target.value})}
                required
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
                required
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
                placeholder="admin@example.com"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Mot de passe</label>
            <input
              type="password"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              required
              minLength={8}
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              placeholder="Minimum 8 caractères"
            />
          </div>

          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Rôle</label>
            <select
              value={formData.role}
              onChange={e => setFormData({...formData, role: e.target.value})}
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            >
              <option value="limited_admin">Admin Limité (création boutiques uniquement)</option>
              <option value="super_admin">Super Admin (accès complet)</option>
            </select>
          </div>

          {formData.role === 'limited_admin' && (
            <div className="bg-white/5 rounded-2xl p-4 space-y-3">
              <div className="text-sm text-white/60 font-bold mb-3">Permissions</div>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.permissions.can_create_shops}
                  onChange={e => setFormData({
                    ...formData, 
                    permissions: {...formData.permissions, can_create_shops: e.target.checked}
                  })}
                  className="w-5 h-5"
                />
                <span className="text-sm">Créer des boutiques</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.permissions.can_view_analytics}
                  onChange={e => setFormData({
                    ...formData, 
                    permissions: {...formData.permissions, can_view_analytics: e.target.checked}
                  })}
                  className="w-5 h-5"
                />
                <span className="text-sm">Voir les analytics</span>
              </label>
            </div>
          )}

          {error && (
            <div className="bg-red-600/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3 mt-6">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-2xl font-black"
            >
              {loading ? 'Création...' : 'Créer l\'Administrateur'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold"
            >
              Annuler
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default AdminManagement;