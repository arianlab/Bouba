import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Radio, StopCircle, Camera, Mic, MicOff, VideoOff, 
  Users, Eye, Heart, Send, Package, DollarSign, Settings,
  Maximize2, Minimize2, Volume2, VolumeX, MessageCircle, X
} from 'lucide-react';

// ❌ ANCIEN CODE - Supprimer
// import { createClient } from '@supabase/supabase-js';
// const supabase = createClient(
//   import.meta.env.VITE_SUPABASE_URL, 
//   import.meta.env.VITE_SUPABASE_ANON_KEY
// );

// ✅ NOUVEAU CODE - Ajouter
import { supabase } from '../lib/supabase';

// ============================================
// BROADCASTER - Interface Gérant
// ============================================
export const LiveBroadcaster = ({ shopOwnerId, shopData }) => {
  const [isLive, setIsLive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatMessages, setChatMessages] = useState([]);
  const [pinnedProduct, setPinnedProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [duration, setDuration] = useState(0);
  const [creditsUsed, setCreditsUsed] = useState(0);
  
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    fetchProducts();
    
    // Écoute des messages chat
    const channel = supabase
      .channel(`live:${shopOwnerId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, (payload) => {
        setChatMessages(prev => [...prev, payload.new]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      stopLive();
    };
  }, [shopOwnerId]);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, images:product_images(*)')
      .eq('shop_owner_id', shopOwnerId)
      .eq('is_available', true)
      .limit(20);
    setProducts(data || []);
  };

  const startLive = async () => {
    try {
      // Vérifier les crédits
      if (shopData.live_credits < 1) {
        alert('Crédits insuffisants pour démarrer le live');
        return;
      }

      // Accès caméra/micro
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: true
      });

      videoRef.current.srcObject = stream;
      streamRef.current = stream;
      setIsLive(true);

      // Créer la session live
      const { data: liveSession } = await supabase
        .from('live_streams')
        .insert([{
          shop_owner_id: shopOwnerId,
          is_live: true,
          started_at: new Date().toISOString()
        }])
        .select()
        .single();

      // Démarrer le compteur
      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
        setCreditsUsed(prev => prev + (1/60)); // 1 crédit par minute
      }, 1000);

    } catch (error) {
      console.error('Erreur démarrage live:', error);
      alert('Impossible d\'accéder à la caméra/micro');
    }
  };

  const stopLive = async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Mettre à jour la session
    await supabase
      .from('live_streams')
      .update({
        is_live: false,
        ended_at: new Date().toISOString(),
        duration_minutes: Math.ceil(duration / 60),
        credits_consumed: Math.ceil(creditsUsed)
      })
      .eq('shop_owner_id', shopOwnerId)
      .eq('is_live', true);

    // Déduire les crédits
    await supabase
      .from('shop_owners')
      .update({
        live_credits: shopData.live_credits - Math.ceil(creditsUsed),
        total_live_minutes_used: (shopData.total_live_minutes_used || 0) + Math.ceil(duration / 60)
      })
      .eq('id', shopOwnerId);

    setIsLive(false);
    setDuration(0);
    setCreditsUsed(0);
  };

  const toggleMute = () => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  const pinProduct = async (product) => {
    setPinnedProduct(product);
    
    await supabase
      .from('live_streams')
      .update({ pinned_product_id: product.id })
      .eq('shop_owner_id', shopOwnerId)
      .eq('is_live', true);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen bg-[#020202] text-white flex">
      
      {/* Zone Vidéo Principale */}
      <div className="flex-1 flex flex-col">
        
        {/* Vidéo Preview/Live */}
        <div className="flex-1 bg-black relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={!isLive}
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />

          {/* Overlay Info */}
          <div className="absolute inset-0 pointer-events-none">
            {/* Header */}
            <div className="p-6 flex items-start justify-between">
              <div className="flex items-center gap-4">
                {isLive && (
                  <motion.div
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="bg-red-600 px-4 py-2 rounded-full flex items-center gap-2 font-black text-sm"
                  >
                    <div className="w-3 h-3 bg-white rounded-full" />
                    EN DIRECT
                  </motion.div>
                )}
                
                <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2">
                  <Eye size={16} />
                  <span className="font-black">{viewerCount}</span>
                </div>

                {isLive && (
                  <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full font-mono font-black">
                    {formatTime(duration)}
                  </div>
                )}
              </div>

              <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full">
                <span className="text-xs text-yellow-400">Crédits: </span>
                <span className="font-black">{(shopData.live_credits - creditsUsed).toFixed(1)}</span>
              </div>
            </div>

            {/* Produit Épinglé */}
            <AnimatePresence>
              {pinnedProduct && (
                <motion.div
                  initial={{ x: -300 }}
                  animate={{ x: 0 }}
                  exit={{ x: -300 }}
                  className="absolute bottom-24 left-6 w-80 bg-black/80 backdrop-blur-xl border border-white/20 rounded-2xl p-4 pointer-events-auto"
                >
                  <div className="flex items-center gap-4">
                    {pinnedProduct.images?.[0] && (
                      <img 
                        src={pinnedProduct.images[0].image_url}
                        className="w-20 h-20 rounded-xl object-cover"
                        alt=""
                      />
                    )}
                    <div className="flex-1">
                      <div className="font-black mb-1">{pinnedProduct.name}</div>
                      <div className="text-2xl font-black text-blue-400">{pinnedProduct.price}€</div>
                    </div>
                    <button
                      onClick={() => setPinnedProduct(null)}
                      className="p-2 hover:bg-white/10 rounded-lg"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Controls */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3">
            {!isLive ? (
              <button
                onClick={startLive}
                className="px-8 py-4 bg-red-600 hover:bg-red-500 rounded-2xl font-black flex items-center gap-3 shadow-2xl"
              >
                <Radio size={24} /> DÉMARRER LE LIVE
              </button>
            ) : (
              <>
                <button
                  onClick={toggleMute}
                  className={`p-4 rounded-2xl ${isMuted ? 'bg-red-600' : 'bg-white/20'} backdrop-blur-md hover:bg-white/30`}
                >
                  {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                </button>
                
                <button
                  onClick={toggleVideo}
                  className={`p-4 rounded-2xl ${isVideoOff ? 'bg-red-600' : 'bg-white/20'} backdrop-blur-md hover:bg-white/30`}
                >
                  {isVideoOff ? <VideoOff size={24} /> : <Camera size={24} />}
                </button>

                <button
                  onClick={stopLive}
                  className="px-8 py-4 bg-red-600 hover:bg-red-500 rounded-2xl font-black flex items-center gap-3"
                >
                  <StopCircle size={24} /> TERMINER
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Droite */}
      <div className="w-96 bg-black/40 backdrop-blur-xl border-l border-white/10 flex flex-col">
        
        {/* Messages Chat */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3">
          <h3 className="text-sm font-black text-white/40 uppercase mb-4">Chat en Direct</h3>
          {chatMessages.map((msg, i) => (
            <div key={i} className="bg-white/5 p-3 rounded-xl">
              <div className="flex items-center gap-2 mb-1">
                <div 
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white"
                  style={{ backgroundColor: msg.sender_color }}
                >
                  {msg.sender_name?.charAt(0)}
                </div>
                <span className="text-sm font-bold">{msg.sender_name}</span>
              </div>
              <p className="text-sm text-white/70">{msg.content}</p>
            </div>
          ))}
        </div>

        {/* Produits à Épingler */}
        <div className="border-t border-white/10 p-4">
          <h3 className="text-sm font-black text-white/40 uppercase mb-3">Épingler un Produit</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {products.slice(0, 5).map(product => (
              <button
                key={product.id}
                onClick={() => pinProduct(product)}
                className="w-full flex items-center gap-3 bg-white/5 hover:bg-white/10 p-2 rounded-xl transition-all text-left"
              >
                {product.images?.[0] && (
                  <img src={product.images[0].image_url} className="w-12 h-12 rounded-lg object-cover" alt="" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{product.name}</div>
                  <div className="text-xs text-blue-400 font-black">{product.price}€</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================
// VIEWER - Interface Client
// ============================================
export const LiveViewer = ({ shopOwnerId, currentUser }) => {
  const [streamData, setStreamData] = useState(null);
  const [pinnedProduct, setPinnedProduct] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState([]);

  const videoRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    fetchStreamData();

    // Écoute temps réel
    const channel = supabase
      .channel(`live:${shopOwnerId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'live_streams',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          setStreamData(payload.new);
          if (payload.new.pinned_product_id) {
            fetchPinnedProduct(payload.new.pinned_product_id);
          }
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, (payload) => {
        setMessages(prev => [...prev, payload.new]);
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_reactions',
        filter: `shop_owner_id=eq.${shopOwnerId}`
      }, (payload) => {
        addFloatingReaction(payload.new.emoji);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [shopOwnerId]);

  const fetchStreamData = async () => {
    const { data } = await supabase
      .from('live_streams')
      .select('*')
      .eq('shop_owner_id', shopOwnerId)
      .eq('is_live', true)
      .single();
    
    if (data) {
      setStreamData(data);
      if (data.pinned_product_id) {
        fetchPinnedProduct(data.pinned_product_id);
      }
    }
  };

  const fetchPinnedProduct = async (productId) => {
    const { data } = await supabase
      .from('products')
      .select('*, images:product_images(*)')
      .eq('id', productId)
      .single();
    setPinnedProduct(data);
  };

  const sendMessage = async () => {
    if (!input.trim() || !currentUser) return;

    await supabase.from('chat_messages').insert([{
      shop_owner_id: shopOwnerId,
      sender_id: currentUser.id,
      sender_name: currentUser.name,
      sender_color: getUserColor(currentUser.id),
      content: input,
      media_type: 'text'
    }]);

    setInput('');
  };

  const sendReaction = async (emoji) => {
    await supabase.from('chat_reactions').insert([{
      shop_owner_id: shopOwnerId,
      emoji: emoji,
      sender_id: currentUser?.id
    }]);
  };

  const addFloatingReaction = (emoji) => {
    const id = Date.now() + Math.random();
    setFloatingReactions(prev => [...prev, {
      id,
      emoji,
      left: Math.random() * 80 + 10
    }]);

    setTimeout(() => {
      setFloatingReactions(prev => prev.filter(r => r.id !== id));
    }, 3000);
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
    setIsFullscreen(!isFullscreen);
  };

  const getUserColor = (userId) => {
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B'];
    return colors[userId?.charCodeAt(0) % colors.length] || '#3B82F6';
  };

  if (!streamData?.is_live) {
    return (
      <div className="h-screen bg-[#020202] text-white flex items-center justify-center">
        <div className="text-center">
          <Radio size={64} className="mx-auto mb-4 opacity-20" />
          <h2 className="text-2xl font-black mb-2">Aucun Live en Cours</h2>
          <p className="text-white/40">Revenez plus tard pour regarder le prochain live</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-screen bg-[#020202] text-white flex flex-col md:flex-row">
      
      {/* Zone Vidéo */}
      <div className="flex-1 relative bg-black">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          controls={false}
          autoPlay
          muted={isMuted}
        />

        {/* Overlay */}
        <div className="absolute inset-0 pointer-events-none">
          
          {/* Header */}
          <div className="p-4 md:p-6 flex items-start justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="bg-red-600 px-3 py-1 md:px-4 md:py-2 rounded-full flex items-center gap-2 font-black text-xs md:text-sm"
              >
                <div className="w-2 h-2 bg-white rounded-full" />
                LIVE
              </motion.div>
              
              <div className="bg-black/60 backdrop-blur-md px-3 py-1 md:px-4 md:py-2 rounded-full flex items-center gap-2">
                <Eye size={14} className="md:w-4 md:h-4" />
                <span className="font-black text-xs md:text-sm">{streamData.viewer_count || 0}</span>
              </div>
            </div>

            <div className="flex gap-2 pointer-events-auto">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2 md:p-3 bg-black/60 backdrop-blur-md rounded-full hover:bg-black/80"
              >
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <button
                onClick={toggleFullscreen}
                className="p-2 md:p-3 bg-black/60 backdrop-blur-md rounded-full hover:bg-black/80"
              >
                {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
            </div>
          </div>

          {/* Produit Épinglé */}
          <AnimatePresence>
            {pinnedProduct && (
              <motion.div
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                className="absolute left-4 md:left-6 bottom-20 md:bottom-32 w-72 md:w-80 bg-black/80 backdrop-blur-xl border border-white/20 rounded-2xl p-4 pointer-events-auto"
              >
                <div className="flex items-center gap-4 mb-3">
                  {pinnedProduct.images?.[0] && (
                    <img 
                      src={pinnedProduct.images[0].image_url}
                      className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover"
                      alt=""
                    />
                  )}
                  <div className="flex-1">
                    <div className="font-black text-sm md:text-base mb-1 leading-tight">{pinnedProduct.name}</div>
                    <div className="text-xl md:text-2xl font-black text-blue-400">{pinnedProduct.price}€</div>
                  </div>
                </div>
                <button className="w-full py-2 md:py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-black text-sm md:text-base">
                  ACHETER
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Réactions Flottantes */}
          {floatingReactions.map(reaction => (
            <motion.div
              key={reaction.id}
              initial={{ y: 0, opacity: 1, scale: 1 }}
              animate={{ y: -600, opacity: 0, scale: 2 }}
              transition={{ duration: 3, ease: 'easeOut' }}
              className="absolute bottom-24 text-4xl md:text-5xl pointer-events-none"
              style={{ left: `${reaction.left}%` }}
            >
              {reaction.emoji}
            </motion.div>
          ))}
        </div>

        {/* Chat Toggle (Mobile) */}
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="absolute bottom-6 right-6 p-4 bg-blue-600 rounded-full shadow-2xl md:hidden pointer-events-auto"
        >
          <MessageCircle size={24} />
        </button>

        {/* Quick Reactions */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 pointer-events-auto">
          {['❤️', '😂', '👏', '🔥', '😍'].map(emoji => (
            <button
              key={emoji}
              onClick={() => sendReaction(emoji)}
              className="w-10 h-10 md:w-12 md:h-12 bg-black/60 backdrop-blur-md hover:bg-black/80 rounded-full text-lg md:text-xl"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Sidebar */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ x: 400 }}
            animate={{ x: 0 }}
            exit={{ x: 400 }}
            className="w-full md:w-96 bg-black/90 backdrop-blur-xl border-l border-white/10 flex flex-col fixed md:relative inset-0 md:inset-auto z-50"
          >
            {/* Chat Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-black text-lg">Chat en Direct</h3>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-2 hover:bg-white/10 rounded-lg md:hidden"
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className="bg-white/5 p-3 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white"
                      style={{ backgroundColor: msg.sender_color }}
                    >
                      {msg.sender_name?.charAt(0)}
                    </div>
                    <span className="text-sm font-bold">{msg.sender_name}</span>
                  </div>
                  <p className="text-sm text-white/70">{msg.content}</p>
                </div>
              ))}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-white/10">
              <div className="flex gap-2">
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
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold disabled:opacity-40"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LiveViewer;