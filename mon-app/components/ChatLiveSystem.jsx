import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageCircle, X, Send, Heart, ThumbsUp, Smile, Paperclip, 
  Image as ImageIcon, Gavel, Users, Eye 
} from 'lucide-react';

const ChatLiveSystem = ({ 
  product, 
  shopOwnerId, 
  currentUser,
  isLive = false,
  viewerCount = 0,
  onStartNegotiation 
}) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [participants, setParticipants] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const scrollRef = useRef(null);
  const channelRef = useRef(null);

  // Générer une couleur unique pour l'utilisateur
  const getUserColor = (userId) => {
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444', '#06B6D4'];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  useEffect(() => {
    if (!currentUser) return;

    // Écoute en temps réel des messages
    const channel = supabase
      .channel(`chat:${shopOwnerId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, (payload) => {
        const newMessage = payload.new;
        
        // Messages publics ou destinés à l'utilisateur actuel
        if (!newMessage.recipient_id || newMessage.recipient_id === currentUser.id) {
          setMessages(prev => [...prev, newMessage]);
          
          if (!isChatOpen && newMessage.sender_id !== currentUser.id) {
            setUnreadCount(prev => prev + 1);
          }
        }

        scrollToBottom();
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_reactions',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, (payload) => {
        triggerReaction(payload.new.emoji);
      })
      .subscribe();

    channelRef.current = channel;

    // Charger les messages initiaux
    fetchMessages();
    fetchParticipants();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [shopOwnerId, currentUser, isChatOpen]);

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('shop_owner_id', shopOwnerId)
      .or(`recipient_id.is.null,recipient_id.eq.${currentUser?.id}`)
      .order('created_at', { ascending: true })
      .limit(100);
    
    if (data) setMessages(data);
  };

  const fetchParticipants = async () => {
    const { data } = await supabase
      .from('chat_messages')
      .select('sender_id, sender_name, sender_color')
      .eq('shop_owner_id', shopOwnerId)
      .order('created_at', { ascending: false });
    
    if (data) {
      const unique = Array.from(new Map(data.map(p => [p.sender_id, p])).values());
      setParticipants(unique.slice(0, 20));
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 100);
  };

  const sendMessage = async () => {
    if (!input.trim() || !currentUser) return;

    const message = {
      shop_owner_id: shopOwnerId,
      sender_id: currentUser.id,
      sender_name: currentUser.name || 'Anonyme',
      sender_color: getUserColor(currentUser.id),
      content: input,
      recipient_id: null,
      session_id: null,
      media_type: 'text'
    };

    await supabase.from('chat_messages').insert([message]);
    setInput('');
  };

  const triggerReaction = (emoji) => {
    const id = Date.now() + Math.random();
    setFloatingEmojis(prev => [...prev, { 
      id, 
      emoji, 
      left: Math.random() * 70 + 15 
    }]);
    
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id));
    }, 3000);
  };

  const sendReaction = async (emoji) => {
    if (!currentUser) return;
    
    await supabase.from('chat_reactions').insert([{
      shop_owner_id: shopOwnerId,
      emoji: emoji,
      sender_id: currentUser.id
    }]);
  };

  const handleOpenChat = () => {
    setIsChatOpen(true);
    setUnreadCount(0);
  };

  const emojis = ['❤️', '👍', '😂', '😮', '😍', '🔥', '👏', '🎉'];

  return (
    <div className="relative h-full w-full flex flex-col justify-end overflow-hidden">
      
      {/* Informations Produit (Arrière-plan) */}
      <motion.div
        animate={{ 
          filter: isChatOpen ? 'blur(20px) brightness(0.3)' : 'blur(0px)',
          scale: isChatOpen ? 0.95 : 1
        }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        className="absolute inset-0 p-12 flex flex-col justify-center bg-white/[0.01]"
      >
        <h2 className="text-5xl font-black mb-4 tracking-tighter uppercase text-white">
          {product?.name}
        </h2>
        <p className="text-white/40 mb-8 leading-relaxed text-lg">
          {product?.description}
        </p>
        <div className="text-5xl font-light mb-10 italic text-white">
          {product?.price}€
        </div>
        
        {/* Badge Live */}
        {isLive && (
          <div className="flex gap-4 mb-6">
            <div className="flex items-center gap-2 bg-red-600 px-4 py-2 rounded-full animate-pulse">
              <div className="w-2 h-2 bg-white rounded-full" />
              <span className="text-xs font-black uppercase">EN DIRECT</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full">
              <Eye size={14} />
              <span className="text-xs font-bold">{viewerCount} spectateurs</span>
            </div>
          </div>
        )}

        <button className="w-full py-6 bg-white text-black font-black rounded-3xl hover:bg-blue-50 transition-all active:scale-95 shadow-xl shadow-white/5 text-lg">
          ACHETER MAINTENANT
        </button>
      </motion.div>

      {/* Bouton Chat Flottant */}
      <AnimatePresence>
        {!isChatOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleOpenChat}
            className="absolute bottom-10 right-10 w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center shadow-2xl shadow-blue-600/40 z-[150] group"
          >
            <div className="relative">
              <MessageCircle size={32} className="text-white" />
              
              {/* Badge de notifications */}
              {unreadCount > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-3 -right-3 bg-red-500 text-white text-xs w-7 h-7 rounded-full flex items-center justify-center border-4 border-black font-black"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.div>
              )}

              {/* Pulse effect */}
              <div className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-20" />
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* FENÊTRE CHAT GLISSANTE */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="absolute inset-0 bg-white/[0.03] backdrop-blur-[60px] border-t border-white/10 z-[140] flex flex-col"
            style={{
              background: 'linear-gradient(to bottom, rgba(255,255,255,0.03), rgba(255,255,255,0.01))'
            }}
          >
            {/* Header Chat */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-black/20">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <MessageCircle className="text-blue-400" size={24} />
                  <h3 className="text-xl font-black text-white">CHAT LIVE</h3>
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full">
                  <Users size={14} className="text-green-400" />
                  <span className="text-xs font-bold text-white">{participants.length} participants</span>
                </div>
              </div>
              
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-all"
              >
                <X size={24} className="text-white" />
              </button>
            </div>

            {/* Zone Messages (3/4 hauteur) */}
            <div 
              ref={scrollRef}
              className="flex-[3] p-6 overflow-y-auto space-y-6 relative scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
            >
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex flex-col gap-1"
                >
                  <div className="flex items-center gap-2">
                    <span 
                      className="text-xs font-black uppercase tracking-wider"
                      style={{ color: msg.sender_color }}
                    >
                      {msg.sender_name}
                    </span>
                    {msg.sender_id === shopOwnerId && (
                      <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black text-[9px] font-black px-2 py-0.5 rounded-full">
                        GÉRANT
                      </span>
                    )}
                  </div>
                  
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl rounded-tl-none max-w-[85%] border border-white/5">
                    <p className="text-sm leading-relaxed text-white/90">
                      {msg.content}
                    </p>
                    
                    {msg.media_url && msg.media_type === 'image' && (
                      <img 
                        src={msg.media_url} 
                        className="mt-3 rounded-xl max-h-48 object-cover"
                        alt=""
                      />
                    )}
                  </div>
                  
                  <span className="text-[10px] text-white/30 font-mono">
                    {new Date(msg.created_at).toLocaleTimeString('fr-FR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </span>
                </motion.div>
              ))}

              {/* Emojis Volants Instagram Style */}
              {floatingEmojis.map(e => (
                <motion.span
                  key={e.id}
                  initial={{ y: 0, opacity: 1, scale: 1 }}
                  animate={{ y: -600, opacity: 0, scale: 2 }}
                  transition={{ duration: 3, ease: 'easeOut' }}
                  className="absolute bottom-0 text-4xl pointer-events-none drop-shadow-lg"
                  style={{ left: `${e.left}%` }}
                >
                  {e.emoji}
                </motion.span>
              ))}
            </div>

            {/* Zone Input (1/4 hauteur) */}
            <div className="flex-1 bg-black/40 backdrop-blur-md p-6 border-t border-white/10">
              
              {/* Barre de réactions rapides */}
              <div className="flex gap-3 mb-4 overflow-x-auto scrollbar-hide pb-2">
                {emojis.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => sendReaction(emoji)}
                    className="flex-shrink-0 w-12 h-12 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center justify-center text-2xl transition-all hover:scale-110 active:scale-95"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Input principal */}
              <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl p-3 rounded-3xl border border-white/20">
                <button 
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="p-3 hover:bg-white/10 rounded-2xl transition-all"
                >
                  <Smile size={20} className="text-white/60" />
                </button>

                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder={currentUser ? "Écrire un message..." : "Connectez-vous pour participer"}
                  disabled={!currentUser}
                  className="flex-1 bg-transparent outline-none text-sm text-white placeholder:text-white/40"
                />

                <button className="p-3 hover:bg-white/10 rounded-2xl transition-all">
                  <Paperclip size={20} className="text-white/60" />
                </button>

                {currentUser && (
                  <button
                    onClick={sendMessage}
                    disabled={!input.trim()}
                    className="p-4 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:scale-100"
                  >
                    <Send size={18} className="text-white" />
                  </button>
                )}
              </div>

              {/* Actions avancées */}
              {currentUser && product && (
                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => onStartNegotiation?.(product)}
                    className="flex-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 py-3 rounded-2xl transition-all"
                  >
                    <Gavel size={16} />
                    <span className="text-xs font-bold uppercase text-white">Négocier le prix</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default ChatLiveSystem;