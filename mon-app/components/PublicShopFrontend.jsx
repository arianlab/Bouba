import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, Heart, User, Search, Menu, X, ChevronLeft, 
  ChevronRight, Radio, Eye, MessageCircle, Gavel, Share2,
  Play, Pause, Volume2, VolumeX, Maximize2, Bell
} from 'lucide-react';

// ❌ ANCIEN CODE - Supprimer
// import { createClient } from '@supabase/supabase-js';
// const supabase = createClient(
//   import.meta.env.VITE_SUPABASE_URL, 
//   import.meta.env.VITE_SUPABASE_ANON_KEY
// );

// ✅ NOUVEAU CODE - Ajouter
import { supabase } from '../lib/supabase';



// Importer les composants
import Rotate360WithHotspots from './Rotate360WithHotspots';
import ChatLiveSystem from './ChatLiveSystem';
import { LiveViewer } from './LiveStreamingSystem';
import { NegotiationStarter } from './NegotiationSystem';

// ... reste du code

import AudioChatRoom from './AudioChatRoom';

// ... dans le composant principal

const [showAudioChat, setShowAudioChat] = useState(false);

// ... dans le render

{/* Bouton pour ouvrir l'Audio Chat */}
<button
  onClick={() => setShowAudioChat(true)}
  className="fixed bottom-24 right-6 p-4 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full shadow-2xl hover:scale-110 transition-all z-50"
>
  <Mic size={24} className="text-white" />
</button>

{/* Audio Chat Room */}
{showAudioChat && (
  <AudioChatRoom
    shopOwnerId={shopData?.id}
    currentUser={currentUser}
    isShopOwner={false}
  />
)}