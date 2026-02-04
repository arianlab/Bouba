import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Gavel, Send, X, Check, ChevronDown, ChevronUp, 
  AlertCircle, Clock, TrendingDown, Package, DollarSign,
  MessageCircle, ArrowLeft, Sparkles
} from 'lucide-react';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL, 
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ============================================
// INTERFACE CLIENT - Démarrer une Négociation
// ============================================
export const NegotiationStarter = ({ product, currentUser, shopOwnerId, onClose }) => {
  const [requestedPrice, setRequestedPrice] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([product]);
  const [message, setMessage] = useState('');
  const [relatedProducts, setRelatedProducts] = useState([]);

  useEffect(() => {
    fetchRelatedProducts();
  }, [product]);

  const fetchRelatedProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, images:product_images(*)')
      .eq('shop_owner_id', shopOwnerId)
      .eq('category_id', product.category_id)
      .neq('id', product.id)
      .limit(6);
    setRelatedProducts(data || []);
  };

  const toggleProduct = (prod) => {
    if (selectedProducts.find(p => p.id === prod.id)) {
      setSelectedProducts(selectedProducts.filter(p => p.id !== prod.id));
    } else {
      setSelectedProducts([...selectedProducts, prod]);
    }
  };

  const startNegotiation = async () => {
    if (!requestedPrice || !currentUser) return;

    const sessionId = `neg_${Date.now()}_${currentUser.id.slice(0, 8)}`;
    
    // Créer la session de négociation
    const { data: session } = await supabase
      .from('negotiation_sessions')
      .insert([{
        session_id: sessionId,
        shop_owner_id: shopOwnerId,
        client_id: currentUser.id,
        product_id: product.id,
        initial_price: parseFloat(requestedPrice),
        status: 'pending'
      }])
      .select()
      .single();

    // Message initial
    if (message.trim()) {
      await supabase.from('chat_messages').insert([{
        shop_owner_id: shopOwnerId,
        sender_id: currentUser.id,
        sender_name: currentUser.name,
        sender_color: getUserColor(currentUser.id),
        recipient_id: shopOwnerId,
        session_id: sessionId,
        content: message,
        media_type: 'text'
      }]);
    }

    onClose();
    alert('Demande de négociation envoyée !');
  };

  const getUserColor = (userId) => {
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981'];
    return colors[userId.charCodeAt(0) % colors.length];
  };

  const totalPrice = selectedProducts.reduce((sum, p) => sum + p.price, 0);
  const discount = totalPrice > 0 ? ((totalPrice - parseFloat(requestedPrice || 0)) / totalPrice * 100) : 0;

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
        className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/10">
          <div>
            <h3 className="text-3xl font-black flex items-center gap-2 mb-2">
              <Gavel size={32} className="text-purple-400" /> Démarrer une Négociation
            </h3>
            <p className="text-white/40">Proposez votre prix et discutez directement avec le gérant</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        {/* Produit Principal */}
        <div className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-6">
            {product.images?.[0] && (
              <img src={product.images[0].image_url} className="w-32 h-32 rounded-2xl object-cover" alt="" />
            )}
            <div className="flex-1">
              <h4 className="text-2xl font-black mb-2">{product.name}</h4>
              <p className="text-sm text-white/60 mb-4">{product.description}</p>
              <div className="flex items-center gap-4">
                <div>
                  <div className="text-xs text-white/40 mb-1">Prix Catalogue</div>
                  <div className="text-3xl font-black text-white">{product.price}€</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ajouter d'autres produits */}
        {relatedProducts.length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-black text-white/40 uppercase mb-4">Ajouter à la Négociation (Optionnel)</h4>
            <div className="grid grid-cols-3 gap-4">
              {relatedProducts.map(prod => (
                <button
                  key={prod.id}
                  onClick={() => toggleProduct(prod)}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    selectedProducts.find(p => p.id === prod.id)
                      ? 'border-blue-500 bg-blue-600/20'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {prod.images?.[0] && (
                    <img src={prod.images[0].image_url} className="w-full h-24 object-cover rounded-xl mb-3" alt="" />
                  )}
                  <div className="font-bold text-sm mb-1">{prod.name}</div>
                  <div className="text-blue-400 font-black">{prod.price}€</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prix Demandé */}
        <div className="mb-6">
          <label className="text-sm font-black text-white/60 uppercase mb-4 block">Votre Offre</label>
          
          <div className="relative mb-4">
            <input
              type="number"
              step="0.01"
              value={requestedPrice}
              onChange={e => setRequestedPrice(e.target.value)}
              placeholder="Votre prix (€)"
              className="w-full px-8 py-6 bg-white/10 border-2 border-white/10 focus:border-purple-500 rounded-2xl outline-none text-4xl font-black text-center text-white"
            />
          </div>

          {requestedPrice && (
            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="text-white/40">
                Prix catalogue: <span className="font-bold">{totalPrice.toFixed(2)}€</span>
              </div>
              <div className={`font-black ${discount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {discount > 0 ? '-' : '+'}{Math.abs(discount).toFixed(1)}%
              </div>
              <div className="text-white/40">
                Économie: <span className="font-bold text-green-400">{(totalPrice - parseFloat(requestedPrice)).toFixed(2)}€</span>
              </div>
            </div>
          )}

          {/* Suggestions rapides */}
          <div className="grid grid-cols-4 gap-3 mt-4">
            {[0.7, 0.75, 0.8, 0.85].map(ratio => {
              const price = (totalPrice * ratio).toFixed(2);
              return (
                <button
                  key={ratio}
                  onClick={() => setRequestedPrice(price)}
                  className="py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold border border-white/10 text-white"
                >
                  -{((1 - ratio) * 100).toFixed(0)}%<br/>
                  <span className="text-xs text-white/40">{price}€</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Message */}
        <div className="mb-6">
          <label className="text-sm font-black text-white/60 uppercase mb-3 block">Message au Gérant (Optionnel)</label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Expliquez pourquoi vous proposez ce prix..."
            className="w-full h-32 px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-purple-500 resize-none text-white"
          />
        </div>

        {/* Produits Sélectionnés */}
        {selectedProducts.length > 1 && (
          <div className="bg-white/5 rounded-2xl p-4 mb-6">
            <h5 className="text-xs font-black text-white/40 uppercase mb-3">
              {selectedProducts.length} Produits dans la Négociation
            </h5>
            <div className="space-y-2">
              {selectedProducts.map(p => (
                <div key={p.id} className="flex items-center justify-between text-sm text-white">
                  <span>{p.name}</span>
                  <span className="font-bold">{p.price}€</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={startNegotiation}
            disabled={!requestedPrice || !currentUser}
            className="flex-1 py-5 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl font-black text-lg hover:scale-105 transition-transform disabled:opacity-40 disabled:scale-100 flex items-center justify-center gap-2 text-white"
          >
            <Gavel size={24} /> Envoyer la Demande
          </button>
          <button
            onClick={onClose}
            className="px-8 py-5 bg-white/10 hover:bg-white/20 rounded-2xl font-bold text-white"
          >
            Annuler
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ============================================
// CHAT PRIVÉ DE NÉGOCIATION
// ============================================
export const NegotiationChat = ({ sessionId, currentUser, isShopOwner }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [session, setSession] = useState(null);
  const [counterOffer, setCounterOffer] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    fetchSession();
    fetchMessages();

    // Écoute temps réel
    const channel = supabase
      .channel(`negotiation:${sessionId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `session_id=eq.${sessionId}`
      }, (payload) => {
        setMessages(prev => [...prev, payload.new]);
        scrollToBottom();
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'negotiation_sessions',
        filter: `session_id=eq.${sessionId}`
      }, (payload) => {
        setSession(payload.new);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  const fetchSession = async () => {
    const { data } = await supabase
      .from('negotiation_sessions')
      .select('*, product:products(*, images:product_images(*))')
      .eq('session_id', sessionId)
      .single();
    setSession(data);
  };

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });
    setMessages(data || []);
    scrollToBottom();
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 100);
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    await supabase.from('chat_messages').insert([{
      shop_owner_id: session.shop_owner_id,
      sender_id: currentUser.id,
      sender_name: currentUser.name || 'Anonyme',
      sender_color: getUserColor(currentUser.id),
      recipient_id: isShopOwner ? session.client_id : session.shop_owner_id,
      session_id: sessionId,
      content: input,
      media_type: 'text'
    }]);

    setInput('');
  };

  const sendCounterOffer = async () => {
    if (!counterOffer) return;

    await supabase
      .from('negotiation_sessions')
      .update({ 
        offered_price: parseFloat(counterOffer),
        status: 'counter_offered'
      })
      .eq('session_id', sessionId);

    await supabase.from('chat_messages').insert([{
      shop_owner_id: session.shop_owner_id,
      sender_id: currentUser.id,
      sender_name: 'Système',
      sender_color: '#10B981',
      session_id: sessionId,
      content: `💰 Contre-offre proposée: ${counterOffer}€`,
      media_type: 'system'
    }]);

    setCounterOffer('');
  };

  const acceptOffer = async (price) => {
    await supabase
      .from('negotiation_sessions')
      .update({ 
        offered_price: price,
        status: 'accepted',
        ended_at: new Date().toISOString()
      })
      .eq('session_id', sessionId);

    await supabase.from('chat_messages').insert([{
      shop_owner_id: session.shop_owner_id,
      sender_id: currentUser.id,
      sender_name: 'Système',
      sender_color: '#10B981',
      session_id: sessionId,
      content: `✅ Négociation acceptée à ${price}€`,
      media_type: 'system'
    }]);
  };

  const rejectNegotiation = async () => {
    await supabase
      .from('negotiation_sessions')
      .update({ 
        status: 'rejected',
        ended_at: new Date().toISOString()
      })
      .eq('session_id', sessionId);

    await supabase.from('chat_messages').insert([{
      shop_owner_id: session.shop_owner_id,
      sender_id: currentUser.id,
      sender_name: 'Système',
      sender_color: '#EF4444',
      session_id: sessionId,
      content: `❌ Négociation refusée`,
      media_type: 'system'
    }]);
  };

  const getUserColor = (userId) => {
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B'];
    return colors[userId.charCodeAt(0) % colors.length];
  };

  if (!session) {
    return (
      <div className="h-full flex items-center justify-center text-white/40">
        <div className="text-center">
          <MessageCircle size={48} className="mx-auto mb-4 opacity-20" />
          <p>Chargement de la négociation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#111] border border-white/10 rounded-3xl overflow-hidden">
      
      {/* Header */}
      <div className="p-6 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-4 mb-4">
          {session.product?.images?.[0] && (
            <img src={session.product.images[0].image_url} className="w-16 h-16 rounded-xl object-cover" alt="" />
          )}
          <div className="flex-1">
            <h3 className="font-black text-lg mb-1 text-white">{session.product?.name}</h3>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-white/40">Session #{sessionId.slice(-8)}</span>
              <span className={`px-2 py-1 rounded-full text-xs font-black ${
                session.status === 'pending' ? 'bg-orange-600/20 text-orange-400' :
                session.status === 'accepted' ? 'bg-green-600/20 text-green-400' :
                session.status === 'counter_offered' ? 'bg-blue-600/20 text-blue-400' :
                'bg-red-600/20 text-red-400'
              }`}>
                {session.status}
              </span>
            </div>
          </div>
        </div>

        {/* Prix */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white/5 p-3 rounded-xl">
            <div className="text-xs text-white/40 mb-1">Prix Catalogue</div>
            <div className="text-xl font-black text-white/60 line-through">{session.product?.price}€</div>
          </div>
          <div className="bg-orange-600/10 p-3 rounded-xl">
            <div className="text-xs text-orange-400 mb-1">Offre Client</div>
            <div className="text-xl font-black text-orange-400">{session.initial_price}€</div>
          </div>
          {session.offered_price && (
            <div className="bg-blue-600/10 p-3 rounded-xl">
              <div className="text-xs text-blue-400 mb-1">Contre-Offre</div>
              <div className="text-xl font-black text-blue-400">{session.offered_price}€</div>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto space-y-4">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.sender_id === currentUser.id ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[70%] ${msg.media_type === 'system' ? 'mx-auto' : ''}`}>
              {msg.media_type !== 'system' && (
                <div className="flex items-center gap-2 mb-1">
                  <div 
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white"
                    style={{ backgroundColor: msg.sender_color }}
                  >
                    {msg.sender_name?.charAt(0)}
                  </div>
                  <span className="text-xs font-bold" style={{ color: msg.sender_color }}>
                    {msg.sender_name}
                  </span>
                  <span className="text-xs text-white/40">
                    {new Date(msg.created_at).toLocaleTimeString()}
                  </span>
                </div>
              )}
              <div className={`p-4 rounded-2xl ${
                msg.media_type === 'system' 
                  ? 'bg-white/5 text-center text-white' 
                  : msg.sender_id === currentUser.id
                    ? 'bg-blue-600 rounded-tr-none text-white'
                    : 'bg-white/10 rounded-tl-none text-white'
              }`}>
                <p className="text-sm">{msg.content}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Input & Actions */}
      {(session.status === 'pending' || session.status === 'counter_offered') && (
        <div className="p-6 border-t border-white/10 bg-white/5 space-y-4">
          
          {/* Actions Gérant */}
          {isShopOwner && session.status === 'pending' && (
            <div className="bg-purple-600/10 border border-purple-500/30 rounded-2xl p-4">
              <h4 className="text-sm font-black text-purple-400 uppercase mb-3">Faire une Contre-Offre</h4>
              <div className="flex gap-3 mb-3">
                <input
                  type="number"
                  step="0.01"
                  value={counterOffer}
                  onChange={e => setCounterOffer(e.target.value)}
                  placeholder="Votre prix (€)"
                  className="flex-1 px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-purple-500 text-white"
                />
                <button
                  onClick={sendCounterOffer}
                  disabled={!counterOffer}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-xl font-bold disabled:opacity-40 text-white"
                >
                  Proposer
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => acceptOffer(session.initial_price)}
                  className="py-3 bg-green-600 hover:bg-green-500 rounded-xl font-bold flex items-center justify-center gap-2 text-white"
                >
                  <Check size={18} /> Accepter {session.initial_price}€
                </button>
                <button
                  onClick={rejectNegotiation}
                  className="py-3 bg-red-600 hover:bg-red-500 rounded-xl font-bold flex items-center justify-center gap-2 text-white"
                >
                  <X size={18} /> Refuser
                </button>
              </div>
            </div>
          )}

          {/* Chat Input */}
          <div className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && sendMessage()}
              placeholder="Votre message..."
              className="flex-1 px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim()}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold disabled:opacity-40 text-white"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      )}

      {/* Session terminée */}
      {(session.status === 'accepted' || session.status === 'rejected') && (
        <div className="p-6 border-t border-white/10 bg-white/5">
          <div className={`text-center p-4 rounded-xl ${
            session.status === 'accepted' ? 'bg-green-600/20 text-green-400' : 'bg-red-600/20 text-red-400'
          }`}>
            <p className="font-black">
              {session.status === 'accepted' ? '✅ Négociation acceptée !' : '❌ Négociation refusée'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default NegotiationStarter;