import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Phone, PhoneOff, Users, Pin, Grid, 
  List, UserPlus, Volume2, VolumeX, Pause, Play,
  X, Plus, Image as ImageIcon, Maximize2, MessageSquare
} from 'lucide-react';

const AudioChatRoom = ({ shopOwnerId, currentUser, isShopOwner }) => {
  const [roomId, setRoomId] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [pinnedProducts, setPinnedProducts] = useState([]);
  const [privateChat, setPrivateChat] = useState(null);
  const [selectedParticipants, setSelectedParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [showProductSelector, setShowProductSelector] = useState(false);
  const [productViewMode, setProductViewMode] = useState('grid'); // grid or cover
  
  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (isConnected) {
      initAudioRoom();
      setupRealtimeListeners();
    }
    
    return () => {
      cleanup();
    };
  }, [isConnected]);

  // ============================================
  // AUDIO MANAGEMENT
  // ============================================
  
  const initAudioRoom = async () => {
    try {
      // Demander l'accès au microphone
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      streamRef.current = stream;
      
      // Créer ou rejoindre la room
      if (isShopOwner) {
        await createAudioRoom();
      } else {
        await joinAudioRoom();
      }
      
      // Initialiser le contexte audio pour la détection de parole
      audioContextRef.current = new AudioContext();
      const analyser = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyser);
      
      detectSpeaking(analyser);
      
    } catch (error) {
      console.error('Erreur accès microphone:', error);
      alert('Impossible d\'accéder au microphone');
    }
  };

  const createAudioRoom = async () => {
    const { data: room } = await supabase
      .from('audio_chat_rooms')
      .insert([{
        shop_owner_id: shopOwnerId,
        is_active: true
      }])
      .select()
      .single();
    
    setRoomId(room.id);
    
    // Ajouter le gérant comme participant
    await addParticipant(room.id, currentUser, true);
  };

  const joinAudioRoom = async () => {
    // Trouver la room active du shop
    const { data: room } = await supabase
      .from('audio_chat_rooms')
      .select('*')
      .eq('shop_owner_id', shopOwnerId)
      .eq('is_active', true)
      .single();
    
    if (room) {
      setRoomId(room.id);
      await addParticipant(room.id, currentUser, false);
    }
  };

  const addParticipant = async (roomId, user, isOwner) => {
    await supabase
      .from('audio_chat_participants')
      .insert([{
        room_id: roomId,
        user_id: user.id,
        user_name: user.name || 'Anonyme',
        user_avatar: user.avatar || null,
        is_shop_owner: isOwner
      }]);
  };

  const detectSpeaking = (analyser) => {
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    
    const checkAudio = () => {
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      
      const isSpeaking = average > 30; // Seuil de détection
      
      // Mettre à jour le statut de parole
      updateSpeakingStatus(isSpeaking);
      
      requestAnimationFrame(checkAudio);
    };
    
    checkAudio();
  };

  const updateSpeakingStatus = async (isSpeaking) => {
    if (!roomId || !currentUser) return;
    
    await supabase
      .from('audio_chat_participants')
      .update({ is_talking: isSpeaking })
      .eq('room_id', roomId)
      .eq('user_id', currentUser.id);
  };

  const toggleMute = () => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const leaveRoom = async () => {
    await supabase
      .from('audio_chat_participants')
      .update({ 
        status: 'ended',
        left_at: new Date().toISOString()
      })
      .eq('room_id', roomId)
      .eq('user_id', currentUser.id);
    
    cleanup();
    setIsConnected(false);
  };

  const cleanup = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
  };

  // ============================================
  // GESTION DES PARTICIPANTS (GÉRANT)
  // ============================================
  
  const startPrivateChat = async (participantId) => {
    if (!isShopOwner) return;
    
    const { data } = await supabase
      .from('audio_private_chats')
      .insert([{
        room_id: roomId,
        shop_owner_id: shopOwnerId,
        participant_id: participantId,
        status: 'active'
      }])
      .select()
      .single();
    
    setPrivateChat(data);
    
    // Mettre à jour le statut du participant
    await supabase
      .from('audio_chat_participants')
      .update({ status: 'in_private' })
      .eq('id', participantId);
  };

  const endPrivateChat = async () => {
    if (!privateChat) return;
    
    await supabase
      .from('audio_private_chats')
      .update({ 
        status: 'ended',
        ended_at: new Date().toISOString()
      })
      .eq('id', privateChat.id);
    
    // Remettre le participant en mode normal
    await supabase
      .from('audio_chat_participants')
      .update({ status: 'connected' })
      .eq('id', privateChat.participant_id);
    
    setPrivateChat(null);
  };

  const muteParticipant = async (participantId, mute) => {
    if (!isShopOwner) return;
    
    await supabase
      .from('audio_chat_participants')
      .update({ status: mute ? 'muted' : 'connected' })
      .eq('id', participantId);
  };

  const pauseParticipant = async (participantId) => {
    if (!isShopOwner) return;
    
    await supabase
      .from('audio_chat_participants')
      .update({ status: 'paused' })
      .eq('id', participantId);
  };

  const removeParticipant = async (participantId) => {
    if (!isShopOwner) return;
    
    await supabase
      .from('audio_chat_participants')
      .update({ 
        status: 'ended',
        left_at: new Date().toISOString()
      })
      .eq('id', participantId);
  };

  const addToGroupChat = (participantId) => {
    if (!selectedParticipants.includes(participantId)) {
      setSelectedParticipants([...selectedParticipants, participantId]);
    }
  };

  // ============================================
  // GESTION DES PRODUITS ÉPINGLÉS
  // ============================================
  
  const pinProduct = async (product) => {
    const { data: existingProducts } = await supabase
      .from('audio_chat_pinned_products')
      .select('*')
      .eq('room_id', roomId);
    
    await supabase
      .from('audio_chat_pinned_products')
      .insert([{
        room_id: roomId,
        product_id: product.id,
        pinned_by: currentUser.id,
        pinned_by_name: currentUser.name,
        image_url: product.images[0]?.image_url || '',
        display_order: existingProducts.length
      }]);
  };

  const unpinProduct = async (pinnedProductId) => {
    await supabase
      .from('audio_chat_pinned_products')
      .delete()
      .eq('id', pinnedProductId);
  };

  // ============================================
  // REAL-TIME LISTENERS
  // ============================================
  
  const setupRealtimeListeners = () => {
    if (!roomId) return;
    
    // Écoute des participants
    const participantsChannel = supabase
      .channel(`room_participants_${roomId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'audio_chat_participants',
        filter: `room_id=eq.${roomId}`
      }, (payload) => {
        fetchParticipants();
      })
      .subscribe();
    
    // Écoute des produits épinglés
    const productsChannel = supabase
      .channel(`room_products_${roomId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'audio_chat_pinned_products',
        filter: `room_id=eq.${roomId}`
      }, (payload) => {
        fetchPinnedProducts();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(participantsChannel);
      supabase.removeChannel(productsChannel);
    };
  };

  const fetchParticipants = async () => {
    const { data } = await supabase
      .from('audio_chat_participants')
      .select('*')
      .eq('room_id', roomId)
      .neq('status', 'ended')
      .order('joined_at');
    
    setParticipants(data || []);
  };

  const fetchPinnedProducts = async () => {
    const { data } = await supabase
      .from('audio_chat_pinned_products')
      .select('*, product:products(*)')
      .eq('room_id', roomId)
      .order('display_order');
    
    setPinnedProducts(data || []);
  };

  // ============================================
  // RENDER
  // ============================================
  
  if (!isConnected) {
    return <AudioChatLobby onJoin={() => setIsConnected(true)} />;
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-3xl z-[100] flex">
      
      {/* Sidebar Participants */}
      <ParticipantsSidebar
        participants={participants}
        isShopOwner={isShopOwner}
        privateChat={privateChat}
        selectedParticipants={selectedParticipants}
        onStartPrivate={startPrivateChat}
        onEndPrivate={endPrivateChat}
        onMute={muteParticipant}
        onPause={pauseParticipant}
        onRemove={removeParticipant}
        onAddToGroup={addToGroupChat}
      />
      
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        
        {/* Header */}
        <AudioChatHeader
          participantCount={participants.length}
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onLeave={leaveRoom}
        />
        
        {/* Participants Grid */}
        <div className="flex-1 p-8 overflow-y-auto">
          <ParticipantsGrid 
            participants={participants}
            privateChat={privateChat}
          />
        </div>
        
        {/* Controls */}
        <AudioChatControls
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onLeave={leaveRoom}
        />
      </div>
      
      {/* Sidebar Produits Épinglés */}
      <PinnedProductsSidebar
        pinnedProducts={pinnedProducts}
        viewMode={productViewMode}
        onChangeViewMode={setProductViewMode}
        onUnpin={unpinProduct}
        onShowSelector={() => setShowProductSelector(true)}
      />
      
      {/* Modal Sélecteur de Produits */}
      {showProductSelector && (
        <ProductSelectorModal
          shopOwnerId={shopOwnerId}
          onPin={pinProduct}
          onClose={() => setShowProductSelector(false)}
        />
      )}
    </div>
  );
};

// ============================================
// SOUS-COMPOSANTS
// ============================================

const AudioChatLobby = ({ onJoin }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    className="fixed inset-0 bg-gradient-to-br from-blue-900/20 via-purple-900/20 to-pink-900/20 backdrop-blur-3xl flex items-center justify-center z-[100]"
  >
    <div className="max-w-md w-full p-8">
      <div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl p-8 text-center">
        <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full mx-auto mb-6 flex items-center justify-center">
          <Mic size={48} className="text-white" />
        </div>
        
        <h2 className="text-3xl font-black mb-4 text-white">
          Rejoindre le Chat Audio
        </h2>
        
        <p className="text-white/70 mb-8 leading-relaxed">
          Discutez en direct avec le gérant de la boutique et d'autres clients. 
          Votre micro sera activé.
        </p>
        
        <button
          onClick={onJoin}
          className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-2xl font-black text-white text-lg transition-all transform hover:scale-105"
        >
          <Mic className="inline mr-2" size={20} />
          Rejoindre
        </button>
      </div>
    </div>
  </motion.div>
);

const ParticipantsSidebar = ({ 
  participants, 
  isShopOwner,
  privateChat,
  selectedParticipants,
  onStartPrivate,
  onEndPrivate,
  onMute,
  onPause,
  onRemove,
  onAddToGroup
}) => (
  <div className="w-80 bg-white/5 backdrop-blur-2xl border-r border-white/10 flex flex-col">
    
    {/* Header */}
    <div className="p-6 border-b border-white/10">
      <div className="flex items-center gap-3 mb-2">
        <Users size={24} className="text-blue-400" />
        <h3 className="text-xl font-black text-white">Participants</h3>
      </div>
      <p className="text-sm text-white/40">{participants.length} personnes connectées</p>
    </div>
    
    {/* Participant List */}
    <div className="flex-1 overflow-y-auto p-4 space-y-3">
      {participants.map(participant => (
        <ParticipantCard
          key={participant.id}
          participant={participant}
          isShopOwner={isShopOwner}
          isInPrivate={privateChat?.participant_id === participant.id}
          isSelected={selectedParticipants.includes(participant.id)}
          onStartPrivate={() => onStartPrivate(participant.id)}
          onEndPrivate={onEndPrivate}
          onMute={(mute) => onMute(participant.id, mute)}
          onPause={() => onPause(participant.id)}
          onRemove={() => onRemove(participant.id)}
          onAddToGroup={() => onAddToGroup(participant.id)}
        />
      ))}
    </div>
  </div>
);

const ParticipantCard = ({
  participant,
  isShopOwner,
  isInPrivate,
  isSelected,
  onStartPrivate,
  onEndPrivate,
  onMute,
  onPause,
  onRemove,
  onAddToGroup
}) => {
  const [showMenu, setShowMenu] = useState(false);
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`relative bg-white/10 backdrop-blur-xl border rounded-2xl p-4 transition-all ${
        isInPrivate ? 'border-purple-500/50 bg-purple-500/10' :
        isSelected ? 'border-blue-500/50 bg-blue-500/10' :
        'border-white/10 hover:border-white/20'
      }`}
    >
      {/* Avatar & Info */}
      <div className="flex items-center gap-3 mb-3">
        <div className="relative">
          {/* Avatar */}
          <div 
            className={`w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center font-black text-white ring-2 ${
              participant.is_talking ? 'ring-green-400 ring-4 animate-pulse' : 'ring-white/20'
            }`}
          >
            {participant.user_avatar ? (
              <img src={participant.user_avatar} className="w-full h-full rounded-full object-cover" alt="" />
            ) : (
              participant.user_name?.charAt(0) || '?'
            )}
          </div>
          
          {/* Status Indicator */}
          <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-black ${
            participant.status === 'connected' ? 'bg-green-500' :
            participant.status === 'muted' ? 'bg-red-500' :
            participant.status === 'paused' ? 'bg-yellow-500' :
            'bg-gray-500'
          }`} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white truncate flex items-center gap-2">
            {participant.user_name}
            {participant.is_shop_owner && (
              <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs font-black rounded-full">
                GÉRANT
              </span>
            )}
          </div>
          <div className="text-xs text-white/40">
            {participant.is_talking ? '🎤 En train de parler' : 
             participant.status === 'muted' ? '🔇 Muet' :
             participant.status === 'paused' ? '⏸️ En pause' :
             '🎧 En écoute'}
          </div>
        </div>
        
        {/* Menu Button (Only for shop owner) */}
        {isShopOwner && !participant.is_shop_owner && (
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
            </svg>
          </button>
        )}
      </div>
      
      {/* Menu Actions (Shop Owner Only) */}
      <AnimatePresence>
        {showMenu && isShopOwner && !participant.is_shop_owner && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-2 gap-2"
          >
            {isInPrivate ? (
              <button
                onClick={onEndPrivate}
                className="col-span-2 py-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 rounded-lg text-xs font-bold text-purple-400 transition-colors"
              >
                Fin Aparté
              </button>
            ) : (
              <button
                onClick={onStartPrivate}
                className="col-span-2 py-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 rounded-lg text-xs font-bold text-purple-400 transition-colors"
              >
                <MessageSquare size={14} className="inline mr-1" />
                Aparté
              </button>
            )}
            
            <button
              onClick={() => onMute(participant.status !== 'muted')}
              className="py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-xs font-bold text-red-400 transition-colors"
            >
              {participant.status === 'muted' ? <Volume2 size={14} className="mx-auto" /> : <VolumeX size={14} className="mx-auto" />}
            </button>
            
            <button
              onClick={onPause}
              className="py-2 bg-yellow-600/20 hover:bg-yellow-600/30 border border-yellow-500/30 rounded-lg text-xs font-bold text-yellow-400 transition-colors"
            >
              <Pause size={14} className="mx-auto" />
            </button>
            
            {participants.length > 2 && (
              <button
                onClick={onAddToGroup}
                className="py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 rounded-lg text-xs font-bold text-blue-400 transition-colors"
              >
                <UserPlus size={14} className="mx-auto" />
              </button>
            )}
            
            <button
              onClick={onRemove}
              className="py-2 bg-gray-600/20 hover:bg-gray-600/30 border border-gray-500/30 rounded-lg text-xs font-bold text-gray-400 transition-colors"
            >
              <PhoneOff size={14} className="mx-auto" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const AudioChatHeader = ({ participantCount, isMuted, onToggleMute, onLeave }) => (
  <div className="p-6 border-b border-white/10 bg-white/5 backdrop-blur-xl">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-black text-white mb-1">
          Chat Audio en Direct
        </h1>
        <p className="text-sm text-white/40">
          <Users size={14} className="inline mr-1" />
          {participantCount} participant{participantCount > 1 ? 's' : ''}
        </p>
      </div>
      
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMute}
          className={`p-4 rounded-2xl font-bold transition-all ${
            isMuted ? 'bg-red-600/20 text-red-400 border border-red-500/30' : 'bg-green-600/20 text-green-400 border border-green-500/30'
          }`}
        >
          {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        
        <button
          onClick={onLeave}
          className="px-6 py-4 bg-red-600 hover:bg-red-500 rounded-2xl font-bold text-white transition-all"
        >
          <PhoneOff size={20} className="inline mr-2" />
          Quitter
        </button>
      </div>
    </div>
  </div>
);

const ParticipantsGrid = ({ participants, privateChat }) => {
  const activeParticipants = privateChat 
    ? participants.filter(p => p.is_shop_owner || p.id === privateChat.participant_id)
    : participants;
  
  return (
    <div className={`grid gap-6 ${
      activeParticipants.length === 1 ? 'grid-cols-1' :
      activeParticipants.length === 2 ? 'grid-cols-2' :
      activeParticipants.length <= 4 ? 'grid-cols-2' :
      activeParticipants.length <= 9 ? 'grid-cols-3' :
      'grid-cols-4'
    }`}>
      {activeParticipants.map(participant => (
        <motion.div
          key={participant.id}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative"
        >
          {/* Glassmorphism Card */}
          <div className={`bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-2xl border rounded-3xl p-8 transition-all ${
            participant.is_talking 
              ? 'border-green-400 shadow-2xl shadow-green-500/20 scale-105' 
              : 'border-white/20'
            }`}>
                {/* Avatar */}
        <div className="relative w-full aspect-square mb-6">
          <div className={`w-full h-full rounded-3xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center overflow-hidden ring-4 transition-all ${
            participant.is_talking ? 'ring-green-400 ring-8' : 'ring-white/20'
          }`}>
            {participant.user_avatar ? (
              <img 
                src={participant.user_avatar} 
                className="w-full h-full object-cover" 
                alt={participant.user_name} 
              />
            ) : (
              <span className="text-8xl font-black text-white">
                {participant.user_name?.charAt(0) || '?'}
              </span>
            )}
          </div>
          
          {/* Status Badge */}
          <div className={`absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full font-bold text-sm ${
            participant.is_talking ? 'bg-green-500 text-white animate-pulse' :
            participant.status === 'muted' ? 'bg-red-500/90 text-white' :
            participant.status === 'paused' ? 'bg-yellow-500/90 text-black' :
            'bg-white/20 backdrop-blur-xl text-white'
          }`}>
            {participant.is_talking ? '🎤 En train de parler' :
             participant.status === 'muted' ? '🔇 Muet' :
             participant.status === 'paused' ? '⏸️ En pause' :
             '🎧 En écoute'}
          </div>
        </div>
        
        {/* Info */}
        <div className="text-center">
          <h3 className="text-2xl font-black text-white mb-2 flex items-center justify-center gap-2">
            {participant.user_name}
            {participant.is_shop_owner && (
              <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-black rounded-full">
                GÉRANT
              </span>
            )}
          </h3>
          
          <p className="text-sm text-white/40">
            Connecté depuis {new Date(participant.joined_at).toLocaleTimeString('fr-FR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </p>
        </div>
      </div>
    </motion.div>
  ))}
</div>
);
};
const AudioChatControls = ({ isMuted, onToggleMute, onLeave }) => (
  <div className="p-6 border-t border-white/10 bg-white/5 backdrop-blur-xl">
    <div className="flex items-center justify-center gap-4">
      <button
        onClick={onToggleMute}
        className={`p-6 rounded-2xl font-bold transition-all transform hover:scale-110 ${
          isMuted 
            ? 'bg-red-600 hover:bg-red-500 text-white' 
            : 'bg-green-600 hover:bg-green-500 text-white'
        }`}
      >
        {isMuted ? <MicOff size={28} /> : <Mic size={28} />}
      </button>
      <button
    onClick={onLeave}
    className="p-6 bg-red-600 hover:bg-red-500 rounded-2xl font-bold text-white transition-all transform hover:scale-110"
  >
    <PhoneOff size={28} />
  </button>
</div>
</div>
);
const PinnedProductsSidebar = ({
pinnedProducts,
viewMode,
onChangeViewMode,
onUnpin,
onShowSelector
}) => (
  <div className="w-96 bg-white/5 backdrop-blur-2xl border-l border-white/10 flex flex-col"></div>
  {/* Header */}
<div className="p-6 border-b border-white/10">
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-3">
      <Pin size={24} className="text-purple-400" />
      <h3 className="text-xl font-black text-white">Produits</h3>
    </div>
    
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChangeViewMode('grid')}
        className={`p-2 rounded-lg transition-colors ${
          viewMode === 'grid' ? 'bg-white/20' : 'hover:bg-white/10'
        }`}
      >
        <Grid size={18} className="text-white" />
      </button>
      
      <button
        onClick={() => onChangeViewMode('cover')}
        className={`p-2 rounded-lg transition-colors ${
          viewMode === 'cover' ? 'bg-white/20' : 'hover:bg-white/10'
        }`}
      >
        <Maximize2 size={18} className="text-white" />
      </button>
    </div>
  </div>
  
  <button
    onClick={onShowSelector}
    className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold text-white transition-all flex items-center justify-center gap-2"
  >
    <Plus size={20} />
    Épingler un Produit
  </button>
</div>

{/* Products List */}
<div className="flex-1 overflow-y-auto p-4">
  {viewMode === 'grid' ? (
    <div className="grid grid-cols-2 gap-4">
      {pinnedProducts.map(item => (
        <PinnedProductCard
          key={item.id}
          item={item}
          onUnpin={() => onUnpin(item.id)}
        />
      ))}
    </div>
  ) : (
    <div className="space-y-4">
      {pinnedProducts.map(item => (
        <PinnedProductCover
          key={item.id}
          item={item}
          onUnpin={() => onUnpin(item.id)}
        />
      ))}
    </div>
  )}
  
  {pinnedProducts.length === 0 && (
    <div className="text-center py-20 text-white/40">
      <ImageIcon size={64} className="mx-auto mb-4 opacity-20" />
      <p className="font-bold">Aucun produit épinglé</p>
      <p className="text-sm mt-2">
        Épinglez des produits pour les montrer pendant la discussion
      </p>
    </div>
  )}
</div>
</div>
);
const PinnedProductCard = ({ item, onUnpin }) => (
<motion.div
initial={{ opacity: 0, scale: 0.9 }}
animate={{ opacity: 1, scale: 1 }}
exit={{ opacity: 0, scale: 0.9 }}
className="relative group"
<div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl overflow-hidden">
    <div className="aspect-square relative">
    <img 
      src={item.image_url} 
      className="w-full h-full object-cover"
      alt=""
    />
    
    <button
      onClick={onUnpin}
      className="absolute top-2 right-2 p-2 bg-red-600/90 hover:bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-all"
    >
      <X size={14} className="text-white" />
    </button>
  </div>
  
  <div className="p-3">
    <div className="text-xs text-white/60 mb-1">
      Par {item.pinned_by_name}
    </div>
    <div className="text-sm font-bold text-white truncate">
      {item.product?.name}
    </div>
  </div>
</div>
</motion.div>
);
const PinnedProductCover = ({ item, onUnpin }) => (
<motion.div
initial={{ opacity: 0, y: 20 }}
animate={{ opacity: 1, y: 0 }}
exit={{ opacity: 0, y: 20 }}
className="relative group"
<div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl overflow-hidden"></div>
<div className="aspect-video relative">
    <img 
      src={item.image_url} 
      className="w-full h-full object-cover"
      alt=""
    />
    
    <button
      onClick={onUnpin}
      className="absolute top-3 right-3 p-2 bg-red-600/90 hover:bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-all"
    >
      <X size={16} className="text-white" />
    </button>
    
    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
      <div className="text-xs text-white/80 mb-1">
        Épinglé par {item.pinned_by_name}
      </div>
      <div className="font-bold text-white">
        {item.product?.name}
      </div>
    </div>
  </div>
</div>
</motion.div>
);
const ProductSelectorModal = ({ shopOwnerId, onPin, onClose }) => {
const [products, setProducts] = useState([]);
const [searchTerm, setSearchTerm] = useState('');
useEffect(() => {
fetchProducts();
}, []);
const fetchProducts = async () => {
const { data } = await supabase
.from('products')
.select(', images:product_images()')
.eq('shop_owner_id', shopOwnerId)
.eq('is_available', true)
.order('created_at', { ascending: false });
setProducts(data || []);
};
const filteredProducts = products.filter(p =>
p.name?.toLowerCase().includes(searchTerm.toLowerCase())
);
return (
<motion.div
initial={{ opacity: 0 }}
animate={{ opacity: 1 }}
exit={{ opacity: 0 }}
className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-[110] p-8"
onClick={onClose}
>
<motion.div
initial={{ scale: 0.9, y: 50 }}
animate={{ scale: 1, y: 0 }}
exit={{ scale: 0.9, y: 50 }}
onClick={e => e.stopPropagation()}
className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl p-8 max-w-4xl w-full max-h-[80vh] overflow-hidden flex flex-col"
>
<div className="flex items-center justify-between mb-6">
<h3 className="text-2xl font-black text-white">
Sélectionner un Produit
</h3>
<button
        onClick={onClose}
        className="p-2 hover:bg-white/10 rounded-full transition-colors"
      >
        <X size={24} className="text-white" />
      </button>
    </div>
    
    {/* Search */}
    <div className="mb-6">
      <input
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
        placeholder="Rechercher un produit..."
        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-2xl outline-none focus:border-blue-500 text-white placeholder-white/40"
      />
    </div>
    
    {/* Products Grid */}
    <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-4">
      {filteredProducts.map(product => (
        <button
          key={product.id}
          onClick={() => {
            onPin(product);
            onClose();
          }}
          className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl overflow-hidden hover:border-blue-500 transition-all group"
        >
          <div className="aspect-square relative">
            {product.images?.[0] && (
              <img 
                src={product.images[0].image_url} 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                alt={product.name}
              />
            )}
          </div>
          
          <div className="p-3">
            <div className="font-bold text-white text-sm truncate">
              {product.name}
            </div>
            <div className="text-blue-400 font-black text-sm">
              {product.price}€
            </div>
          </div>
        </button>
      ))}
    </div>
  </motion.div>
</motion.div>
);
};
export default AudioChatRoom;