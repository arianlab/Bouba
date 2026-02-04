import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  Package, Plus, Edit, Trash2, Check, X, DollarSign,
  Zap, Video, Gavel, Music, Maximize2, Save
} from 'lucide-react';

const PlanManagement = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState(null);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    const { data } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('price_monthly');
    setPlans(data || []);
    setLoading(false);
  };

  const savePlan = async (plan) => {
    if (plan.id) {
      await supabase
        .from('subscription_plans')
        .update(plan)
        .eq('id', plan.id);
    } else {
      await supabase
        .from('subscription_plans')
        .insert([plan]);
    }
    fetchPlans();
    setEditingPlan(null);
  };

  const deletePlan = async (id) => {
    if (!confirm('Supprimer ce plan ? Les boutiques associées perdront leurs avantages.')) {
      return;
    }
    await supabase.from('subscription_plans').delete().eq('id', id);
    fetchPlans();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black mb-2">Gestion des Plans</h2>
          <p className="text-white/40">{plans.length} plan(s) d'abonnement</p>
        </div>

        <button
          onClick={() => setEditingPlan({
            name: '',
            display_name: '',
            price_monthly: 0,
            price_yearly: 0,
            max_products: null,
            max_categories: null,
            can_live_stream: false,
            can_negotiation: false,
            can_audio_per_category: false,
            can_360_view: false,
            live_credits_included: 0,
            is_active: true
          })}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold flex items-center gap-2"
        >
          <Plus size={20} /> Nouveau Plan
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-4 gap-6">
        {plans.map(plan => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`relative bg-gradient-to-br ${
              plan.name === 'free' ? 'from-gray-600/20 to-gray-900/20 border-gray-500/30' :
              plan.name === 'starter' ? 'from-blue-600/20 to-blue-900/20 border-blue-500/30' :
              plan.name === 'pro' ? 'from-purple-600/20 to-purple-900/20 border-purple-500/30' :
              'from-yellow-600/20 to-yellow-900/20 border-yellow-500/30'
            } border rounded-3xl p-6`}
          >
            {/* Badge Popular */}
            {plan.name === 'pro' && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 px-4 py-1 rounded-full text-xs font-black">
                ⭐ POPULAIRE
              </div>
            )}

            <div className="text-center mb-6">
              <div className="text-3xl mb-2">
                {plan.name === 'free' ? '🆓' :
                 plan.name === 'starter' ? '🚀' :
                 plan.name === 'pro' ? '👑' : '💎'}
              </div>
              <h3 className="text-2xl font-black mb-2">{plan.display_name}</h3>
              <div className="text-4xl font-black mb-1">
                {plan.price_monthly === 0 ? 'Gratuit' : `${plan.price_monthly}€`}
              </div>
              {plan.price_monthly > 0 && (
                <div className="text-sm text-white/40">/mois</div>
              )}
            </div>

            {/* Features */}
            <div className="space-y-2 mb-6">
              <Feature 
                icon={Package} 
                text={plan.max_products ? `${plan.max_products} produits` : 'Produits illimités'} 
              />
              <Feature 
                icon={Package} 
                text={plan.max_categories ? `${plan.max_categories} catégories` : 'Catégories illimitées'} 
              />
              {plan.can_live_stream && (
                <Feature 
                  icon={Video} 
                  text={`Live Stream (${plan.live_credits_included} crédits)`}
                  active 
                />
              )}
              {plan.can_negotiation && <Feature icon={Gavel} text="Négociation" active />}
              {plan.can_audio_per_category && <Feature icon={Music} text="Audio/catégorie" active />}
              {plan.can_360_view && <Feature icon={Maximize2} text="Vue 360°" active />}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => setEditingPlan(plan)}
                className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold flex items-center justify-center gap-2"
              >
                <Edit size={16} /> Modifier
              </button>
              {plan.name !== 'free' && (
                <button
                  onClick={() => deletePlan(plan.id)}
                  className="p-2 bg-red-600/20 hover:bg-red-600/30 rounded-xl text-red-400"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Modal Edition */}
      {editingPlan && (
        <PlanEditorModal
          plan={editingPlan}
          onSave={savePlan}
          onClose={() => setEditingPlan(null)}
        />
      )}
    </div>
  );
};

const Feature = ({ icon: Icon, text, active }) => (
  <div className={`flex items-center gap-2 text-sm ${active ? 'text-green-400' : 'text-white/60'}`}>
    {active ? <Check size={16} /> : <Icon size={16} />}
    <span>{text}</span>
  </div>
);

const PlanEditorModal = ({ plan, onSave, onClose }) => {
  const [formData, setFormData] = useState(plan);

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
        className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-black">
            {plan.id ? 'Modifier le Plan' : 'Nouveau Plan'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Informations de base */}
          <div className="space-y-4">
            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Nom technique</label>
              <input
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="ex: pro"
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Nom d'affichage</label>
              <input
                value={formData.display_name}
                onChange={e => setFormData({...formData, display_name: e.target.value})}
                placeholder="ex: Professionnel"
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Prix mensuel (€)</label>
              <input
                type="number"
                step="0.01"
                value={formData.price_monthly}
                onChange={e => setFormData({...formData, price_monthly: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Prix annuel (€)</label>
              <input
                type="number"
                step="0.01"
                value={formData.price_yearly}
                onChange={e => setFormData({...formData, price_yearly: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>
          </div>

          {/* Limites et fonctionnalités */}
          <div className="space-y-4">
            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">
                Max produits (vide = illimité)
              </label>
              <input
                type="number"
                value={formData.max_products || ''}
                onChange={e => setFormData({...formData, max_products: e.target.value ? parseInt(e.target.value) : null})}
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">
                Max catégories (vide = illimité)
              </label>
              <input
                type="number"
                value={formData.max_categories || ''}
                onChange={e => setFormData({...formData, max_categories: e.target.value ? parseInt(e.target.value) : null})}
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Crédits Live inclus</label>
              <input
                type="number"
                value={formData.live_credits_included}
                onChange={e => setFormData({...formData, live_credits_included: parseInt(e.target.value)})}
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>

            {/* Fonctionnalités */}
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.can_live_stream}
                  onChange={e => setFormData({...formData, can_live_stream: e.target.checked})}
                  className="w-5 h-5"
                />
                <span className="font-bold">Live Streaming</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.can_negotiation}
                  onChange={e => setFormData({...formData, can_negotiation: e.target.checked})}
                  className="w-5 h-5"
                />
                <span className="font-bold">Négociation</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.can_audio_per_category}
                  onChange={e => setFormData({...formData, can_audio_per_category: e.target.checked})}
                  className="w-5 h-5"
                />
                <span className="font-bold">Audio par catégorie</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.can_360_view}
                  onChange={e => setFormData({...formData, can_360_view: e.
                    target.checked})}
                  className="w-5 h-5"
                />
                <span className="font-bold">Vue 360°</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={e => setFormData({...formData, is_active: e.target.checked})}
                  className="w-5 h-5"
                />
                <span className="font-bold">Plan actif</span>
              </label>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-8 pt-6 border-t border-white/10">
          <button
            onClick={() => onSave(formData)}
            className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl font-black flex items-center justify-center gap-2"
          >
            <Save size={20} /> Enregistrer
          </button>
          <button
            onClick={onClose}
            className="px-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold"
          >
            Annuler
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PlanManagement;