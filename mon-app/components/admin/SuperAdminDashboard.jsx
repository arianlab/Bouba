import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, Store, Users, CreditCard, Settings, 
  Activity, Shield, Palette, Cloud, Music, TrendingUp,
  FileText, Bell, Search, Filter, Download, Plus,
  Check, X, Eye, Edit, Trash2, AlertTriangle, BarChart3,
  DollarSign, Video, MessageCircle, Package, ShoppingCart
} from 'lucide-react';

// Import des sous-composants
import ShopManagement from './ShopManagement';
import PlanManagement from './PlanManagement';
import CreditManagement from './CreditManagement';
import Analytics from './Analytics';
import ShopRequests from './ShopRequests';
import SystemSettings from './SystemSettings';
import ThemeManagement from './ThemeManagement';
import AdminManagement from './AdminManagement';
import ModerationPanel from './ModerationPanel';

const SuperAdminDashboard = ({ currentAdmin }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    fetchDashboardData();
    setupRealtimeSubscriptions();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    
    // Statistiques globales
    const [
      shopsCount,
      activeShopsCount,
      pendingRequestsCount,
      totalRevenue,
      totalUsers,
      liveStreamsCount
    ] = await Promise.all([
      supabase.from('shop_owners').select('id', { count: 'exact' }),
      supabase.from('shop_owners').select('id', { count: 'exact' }).eq('is_active', true),
      supabase.from('shop_requests').select('id', { count: 'exact' }).eq('status', 'pending'),
      supabase.from('credit_transactions').select('amount').eq('transaction_type', 'purchase'),
      supabase.from('customers').select('id', { count: 'exact' }),
      supabase.from('live_streams').select('id', { count: 'exact' }).eq('is_live', true)
    ]);

    setStats({
      totalShops: shopsCount.count || 0,
      activeShops: activeShopsCount.count || 0,
      pendingRequests: pendingRequestsCount.count || 0,
      totalRevenue: totalRevenue.data?.reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0,
      totalUsers: totalUsers.count || 0,
      activeLiveStreams: liveStreamsCount.count || 0
    });

    setLoading(false);
  };

  const setupRealtimeSubscriptions = () => {
    // Écoute des nouvelles demandes de boutique
    const requestsChannel = supabase
      .channel('shop_requests_admin')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'shop_requests'
      }, () => {
        fetchDashboardData();
        setNotifications(prev => [...prev, {
          id: Date.now(),
          type: 'new_request',
          message: 'Nouvelle demande d\'ouverture de boutique'
        }]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(requestsChannel);
    };
  };

  const tabs = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: LayoutDashboard, admin: 'both' },
    { id: 'shops', label: 'Boutiques', icon: Store, admin: 'both', badge: stats.totalShops },
    { id: 'requests', label: 'Demandes', icon: FileText, admin: 'both', badge: stats.pendingRequests },
    { id: 'plans', label: 'Plans', icon: Package, admin: 'super' },
    { id: 'credits', label: 'Crédits', icon: CreditCard, admin: 'super' },
    { id: 'analytics', label: 'Analytique', icon: BarChart3, admin: 'super' },
    { id: 'moderation', label: 'Modération', icon: Shield, admin: 'super' },
    { id: 'themes', label: 'Thèmes', icon: Palette, admin: 'super' },
    { id: 'admins', label: 'Administrateurs', icon: Users, admin: 'super' },
    { id: 'settings', label: 'Paramètres', icon: Settings, admin: 'super' }
  ];

  const canAccessTab = (tab) => {
    if (currentAdmin.role === 'super_admin') return true;
    return tab.admin === 'both';
  };

  if (loading) {
    return (
      <div className="h-screen bg-[#020202] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Chargement du dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020202] text-white">
      
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-black/40 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-[1920px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
              <Shield size={24} />
            </div>
            <div>
              <h1 className="text-xl font-black">ADMIN PRINCIPAL</h1>
              <p className="text-xs text-white/40">{currentAdmin.full_name} • {currentAdmin.role}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                placeholder="Rechercher..."
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-blue-500 w-80 text-sm"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
            </div>

            <button className="relative p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors">
              <Bell size={20} />
              {notifications.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>

            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center font-black">
              {currentAdmin.full_name?.charAt(0)}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-[1920px] mx-auto px-6">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {tabs.filter(canAccessTab).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-white'
                    : 'border-transparent text-white/40 hover:text-white'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
                {tab.badge > 0 && (
                  <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full font-black">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1920px] mx-auto p-6">
        <AnimatePresence mode="wait">
          
          {/* VUE D'ENSEMBLE */}
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <OverviewDashboard stats={stats} />
            </motion.div>
          )}

          {/* GESTION DES BOUTIQUES */}
          {activeTab === 'shops' && (
            <motion.div
              key="shops"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ShopManagement currentAdmin={currentAdmin} />
            </motion.div>
          )}

          {/* DEMANDES D'OUVERTURE */}
          {activeTab === 'requests' && (
            <motion.div
              key="requests"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ShopRequests currentAdmin={currentAdmin} />
            </motion.div>
          )}

          {/* GESTION DES PLANS */}
          {activeTab === 'plans' && (
            <motion.div
              key="plans"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <PlanManagement />
            </motion.div>
          )}

          {/* GESTION DES CRÉDITS */}
          {activeTab === 'credits' && (
            <motion.div
              key="credits"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <CreditManagement />
            </motion.div>
          )}

          {/* ANALYTIQUE */}
          {activeTab === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Analytics />
            </motion.div>
          )}

          {/* MODÉRATION */}
          {activeTab === 'moderation' && (
            <motion.div
              key="moderation"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ModerationPanel />
            </motion.div>
          )}

          {/* GESTION DES THÈMES */}
          {activeTab === 'themes' && (
            <motion.div
              key="themes"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ThemeManagement />
            </motion.div>
          )}

          {/* GESTION DES ADMINS */}
          {activeTab === 'admins' && (
            <motion.div
              key="admins"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <AdminManagement currentAdmin={currentAdmin} />
            </motion.div>
          )}

          {/* PARAMÈTRES SYSTÈME */}
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <SystemSettings />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

// ============================================
// COMPOSANT VUE D'ENSEMBLE
// ============================================
const OverviewDashboard = ({ stats }) => {
  return (
    <div className="space-y-6">
      
      {/* Stats Cards */}
      <div className="grid grid-cols-6 gap-6">
        <StatCard
          title="Boutiques Totales"
          value={stats.totalShops}
          icon={Store}
          color="blue"
          trend="+12%"
        />
        <StatCard
          title="Boutiques Actives"
          value={stats.activeShops}
          icon={Activity}
          color="green"
          trend="+8%"
        />
        <StatCard
          title="Demandes en Attente"
          value={stats.pendingRequests}
          icon={FileText}
          color="orange"
        />
        <StatCard
          title="Revenu Total"
          value={`${stats.totalRevenue?.toFixed(0)}€`}
          icon={DollarSign}
          color="yellow"
          trend="+24%"
        />
        <StatCard
          title="Utilisateurs"
          value={stats.totalUsers}
          icon={Users}
          color="purple"
        />
        <StatCard
          title="Lives Actifs"
          value={stats.activeLiveStreams}
          icon={Video}
          color="red"
        />
      </div>

      {/* Graphiques et données */}
      <div className="grid grid-cols-2 gap-6">
        <RecentActivityCard />
        <TopShopsCard />
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, trend }) => {
  const colors = {
    blue: 'from-blue-600/20 to-blue-900/20 border-blue-500/30',
    green: 'from-green-600/20 to-green-900/20 border-green-500/30',
    orange: 'from-orange-600/20 to-orange-900/20 border-orange-500/30',
    yellow: 'from-yellow-600/20 to-yellow-900/20 border-yellow-500/30',
    purple: 'from-purple-600/20 to-purple-900/20 border-purple-500/30',
    red: 'from-red-600/20 to-red-900/20 border-red-500/30'
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-3xl p-6`}>
      <Icon className={`text-${color}-400 mb-3`} size={32} />
      <div className="text-3xl font-black mb-1">{value}</div>
      <div className="text-sm text-white/60 mb-2">{title}</div>
      {trend && (
        <div className="text-xs text-green-400 font-bold">{trend} ce mois</div>
      )}
    </div>
  );
};

const RecentActivityCard = () => {
  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
      <h3 className="text-xl font-black mb-4">Activité Récente</h3>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
            <div className="w-8 h-8 rounded-full bg-blue-600/20 flex items-center justify-center">
              <Store size={16} className="text-blue-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">Nouvelle boutique créée</p>
              <p className="text-xs text-white/40">Il y a 2 heures</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const TopShopsCard = () => {
  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
      <h3 className="text-xl font-black mb-4">Top Boutiques</h3>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600" />
              <div>
                <p className="font-bold text-sm">Boutique #{i}</p>
                <p className="text-xs text-white/40">1,234 ventes</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-black text-green-400">12,450€</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SuperAdminDashboard;