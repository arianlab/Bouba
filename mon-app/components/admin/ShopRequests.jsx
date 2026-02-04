import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Check, X, Eye, Clock, Store, User, 
  Phone, Mail, MessageSquare, AlertCircle
} from 'lucide-react';

const ShopRequests = ({ currentAdmin }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const fetchRequests = async () => {
    setLoading(true);
    let query = supabase
      .from('shop_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    setRequests(data || []);
    setLoading(false);
  };

  const approveRequest = async (request) => {
    // Créer la boutique
    const shopSlug = request.shop_name.toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    const { data: newShop, error } = await supabase
      .from('shop_owners')
      .insert([{
        email: request.email,
        phone: request.whatsapp_number,
        whatsapp_number: request.whatsapp_number,
        shop_name: request.shop_name,
        shop_slug: shopSlug,
        subscription_plan_id: (await supabase.from('subscription_plans').select('id').eq('name', 'free').single()).data?.id,
        subscription_status: 'trial',
        is_active: true
      }])
      .select()
      .single();

    if (!error) {
      // Mettre à jour la demande
      await supabase
        .from('shop_requests')
        .update({
          status: 'approved',
          reviewed_by: currentAdmin.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', request.id);

      // Log
      await supabase.from('admin_action_logs').insert([{
        admin_id: currentAdmin.id,
        action_type: 'approve_shop_request',
        target_type: 'shop_request',
        target_id: request.id,
        action_details: { shop_id: newShop.id, shop_slug: shopSlug }
      }]);

      fetchRequests();
      setSelectedRequest(null);
      alert(`Boutique "${request.shop_name}" créée avec succès!\nSlug: ${shopSlug}`);
    } else {
      alert('Erreur lors de la création de la boutique: ' + error.message);
    }
  };

  const rejectRequest = async (request, reason) => {
    await supabase
      .from('shop_requests')
      .update({
        status: 'rejected',
        reviewed_by: currentAdmin.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: reason
      })
      .eq('id', request.id);

    // Log
    await supabase.from('admin_action_logs').insert([{
      admin_id: currentAdmin.id,
      action_type: 'reject_shop_request',
      target_type: 'shop_request',
      target_id: request.id,
      action_details: { reason }
    }]);

    fetchRequests();
    setSelectedRequest(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black mb-2">Demandes d'Ouverture</h2>
          <p className="text-white/40">
            {requests.filter(r => r.status === 'pending').length} demande(s) en attente
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl font-bold transition-all ${
              filter === 'all' ? 'bg-blue-600' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            Toutes
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-xl font-bold transition-all ${
              filter === 'pending' ? 'bg-orange-600' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            En attente
          </button>
          <button
            onClick={() => setFilter('approved')}
            className={`px-4 py-2 rounded-xl font-bold transition-all ${
              filter === 'approved' ? 'bg-green-600' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            Approuvées
          </button>
          <button
            onClick={() => setFilter('rejected')}
            className={`px-4 py-2 rounded-xl font-bold transition-all ${
              filter === 'rejected' ? 'bg-red-600' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            Rejetées
          </button>
        </div>
      </div>

      {/* Requests Grid */}
      <div className="grid grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 text-center py-20 text-white/40">
            Chargement...
          </div>
        ) : requests.length === 0 ? (
          <div className="col-span-3 text-center py-20">
            <FileText size={64} className="mx-auto mb-4 opacity-20" />
            <p className="text-white/40">Aucune demande trouvée</p>
          </div>
        ) : (
          requests.map(request => (
            <motion.div
              key={request.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 border border-white/10 rounded-3xl p-6 hover:border-white/20 transition-all"
            >
              {/* Status Badge */}
              <div className="flex items-center justify-between mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-black ${
                  request.status === 'pending' ? 'bg-orange-600/20 text-orange-400' :
                  request.status === 'approved' ? 'bg-green-600/20 text-green-400' :
                  'bg-red-600/20 text-red-400'
                }`}>
                  {request.status === 'pending' ? 'En attente' :
                   request.status === 'approved' ? 'Approuvée' : 'Rejetée'}
                </span>
                <Clock size={14} className="text-white/40" />
              </div>

              {/* Shop Info */}
              <div className="space-y-3 mb-4">
                <div className="flex items-start gap-3">
                  <Store size={18} className="text-blue-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-white/40 mb-1">Nom de la boutique</div>
                    <div className="font-black">{request.shop_name}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <User size={18} className="text-purple-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-white/40 mb-1">Gérant</div>
                    <div className="font-bold">{request.manager_name}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageSquare size={18} className="text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-white/40 mb-1">Type de commerce</div>
                    <div className="font-bold">{request.business_type}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone size={18} className="text-yellow-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-white/40 mb-1">WhatsApp</div>
                    <div className="font-mono text-sm">{request.whatsapp_number}</div>
                  </div>
                </div>

                {request.email && (
                  <div className="flex items-start gap-3">
                    <Mail size={18} className="text-red-400 mt-1 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-white/40 mb-1">Email</div>
                      <div className="text-sm">{request.email}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              {request.business_description && (
                <div className="bg-white/5 rounded-xl p-3 mb-4">
                  <div className="text-xs text-white/40 mb-2">Description</div>
                  <p className="text-sm text-white/70 leading-relaxed">
                    {request.business_description}
                  </p>
                </div>
              )}

              {/* Date */}
              <div className="text-xs text-white/40 mb-4">
                Demandée le {new Date(request.created_at).toLocaleDateString('fr-FR')}
              </div>

              {/* Actions */}
              {request.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedRequest(request)}
                    className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold flex items-center justify-center gap-2"
                  >
                    <Eye size={16} /> Examiner
                  </button>
                </div>
              )}

              {request.status === 'rejected' && request.rejection_reason && (
                <div className="bg-red-600/10 border border-red-500/30 rounded-xl p-3">
                  <div className="text-xs text-red-400 font-bold mb-1">Raison du rejet</div>
                  <p className="text-sm text-white/70">{request.rejection_reason}</p>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>

      {/* Modal d'examen */}
      <AnimatePresence>
        {selectedRequest && (
          <RequestReviewModal
            request={selectedRequest}
            onApprove={() => approveRequest(selectedRequest)}
            onReject={(reason) => rejectRequest(selectedRequest, reason)}
            onClose={() => setSelectedRequest(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Modal d'examen de demande
const RequestReviewModal = ({ request, onApprove, onReject, onClose }) => {
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 50 }}
        onClick={e => e.stopPropagation()}
        className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-2xl w-full"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-black">Examiner la Demande</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        {/* Détails complets */}
        <div className="space-y-4 mb-6">
          <DetailRow label="Nom de la boutique" value={request.shop_name} />
          <DetailRow label="Type de commerce" value={request.business_type} />
          <DetailRow label="Gérant" value={request.manager_name} />
          <DetailRow label="WhatsApp" value={request.whatsapp_number} />
          {request.email && <DetailRow label="Email" value={request.email} />}
          
          {request.business_description && (
            <div className="bg-white/5 rounded-xl p-4">
              <div className="text-sm text-white/60 font-bold mb-2">Description des activités</div>
              <p className="text-white/80 leading-relaxed">{request.business_description}</p>
            </div>
          )}

          <DetailRow 
            label="Date de demande" 
            value={new Date(request.created_at).toLocaleString('fr-FR')} 
          />
        </div>

        {/* Actions */}
        {!showRejectForm ? (
          <div className="flex gap-3">
            <button
              onClick={onApprove}
              className="flex-1 py-4 bg-green-600 hover:bg-green-500 rounded-2xl font-black flex items-center justify-center gap-2"
            >
              <Check size={20} /> Approuver et Créer la Boutique
            </button>
            <button
              onClick={() => setShowRejectForm(true)}
              className="px-8 py-4 bg-red-600/20 hover:bg-red-600/30 rounded-2xl font-bold text-red-400 border border-red-500/30"
            >
              <X size={20} className="inline mr-2" /> Rejeter
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">
                Raison du rejet (obligatoire)
              </label>
              <textarea
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                placeholder="Expliquez pourquoi cette demande est rejetée..."
                className="w-full h-32 px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-red-500 resize-none text-white"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => onReject(rejectionReason)}
                disabled={!rejectionReason.trim()}
                className="flex-1 py-3 bg-red-600 hover:bg-red-500 rounded-2xl font-bold disabled:opacity-40"
              >
                Confirmer le Rejet
              </button>
              <button
                onClick={() => setShowRejectForm(false)}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-2xl font-bold"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

const DetailRow = ({ label, value }) => (
  <div className="flex items-start gap-4">
    <div className="text-sm text-white/40 font-bold min-w-[140px]">{label}</div>
    <div className="font-bold text-white flex-1">{value}</div>
  </div>
);

export default ShopRequests;