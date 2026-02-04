import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  BarChart3, TrendingUp, Users, ShoppingCart, 
  DollarSign, Eye, Package, Store, Download
} from 'lucide-react';

const Analytics = () => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    setLoading(true);

    // Récupérer toutes les données nécessaires
    const [
      shops,
      products,
      orders,
      customers,
      lives,
      negotiations
    ] = await Promise.all([
      supabase.from('shop_owners').select('*'),
      supabase.from('products').select('*'),
      supabase.from('orders').select('*'),
      supabase.from('customers').select('*'),
      supabase.from('live_streams').select('*'),
      supabase.from('negotiation_sessions').select('*')
    ]);

    setStats({
      totalShops: shops.data?.length || 0,
      activeShops: shops.data?.filter(s => s.is_active).length || 0,
      totalProducts: products.data?.length || 0,
      totalOrders: orders.data?.length || 0,
      totalRevenue: orders.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0,
      totalCustomers: customers.data?.length || 0,
      totalLiveStreams: lives.data?.length || 0,
      totalNegotiations: negotiations.data?.length || 0,
      
      // Top produits
      topProducts: getTopProducts(products.data || [], orders.data || []),
      
      // Top boutiques
      topShops: getTopShops(shops.data || [], orders.data || []),
      
      // Comportements clients
      customerBehavior: analyzeCustomerBehavior(customers.data || [], orders.data || [])
    });

    setLoading(false);
  };

  const getTopProducts = (products, orders) => {
    const productSales = {};
    
    orders.forEach(order => {
      // Simplifié - à adapter selon votre structure
      if (order.product_id) {
        if (!productSales[order.product_id]) {
          productSales[order.product_id] = {
            count: 0,
            revenue: 0
          };
        }
        productSales[order.product_id].count += 1;
        productSales[order.product_id].revenue += order.total_amount || 0;
      }
    });

    return Object.entries(productSales)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5);
  };

  const getTopShops = (shops, orders) => {
    const shopSales = {};
    
    orders.forEach(order => {
      if (!shopSales[order.shop_owner_id]) {
        shopSales[order.shop_owner_id] = {
          count: 0,
          revenue: 0,
          shop: shops.find(s => s.id === order.shop_owner_id)
        };
      }
      shopSales[order.shop_owner_id].count += 1;
      shopSales[order.shop_owner_id].revenue += order.total_amount || 0;
    });

    return Object.values(shopSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  };

  const analyzeCustomerBehavior = (customers, orders) => {
    const avgOrderValue = orders.length > 0 
      ? orders.reduce((sum, o) => sum + (o.total_amount || 0), 0) / orders.length 
      : 0;

    const repeatCustomers = customers.filter(c => 
      orders.filter(o => o.customer_id === c.id).length > 1
    ).length;

    return {
      avgOrderValue,
      repeatCustomerRate: customers.length > 0 ? (repeatCustomers / customers.length) * 100 : 0,
      totalOrders: orders.length
    };
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black mb-2">Analytique Avancée</h2>
          <p className="text-white/40">Vue d'ensemble de toutes les boutiques</p>
        </div>

        <div className="flex gap-3">
          <select
            value={timeRange}
            onChange={e => setTimeRange(e.target.value)}
            className="px-4 py-2 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
          >
            <option value="7d">7 derniers jours</option>
            <option value="30d">30 derniers jours</option>
            <option value="90d">90 derniers jours</option>
            <option value="1y">1 an</option>
          </select>

          <button className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl border border-white/10 flex items-center gap-2">
            <Download size={18} /> Exporter
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-4 gap-6">
        <StatCard title="Boutiques" value={stats.totalShops} icon={Store} color="blue" />
        <StatCard title="Produits" value={stats.totalProducts} icon={Package} color="purple" />
        <StatCard title="Commandes" value={stats.totalOrders} icon={ShoppingCart} color="green" />
        <StatCard title="Revenu Total" value={`${stats.totalRevenue?.toFixed(0)}€`} icon={DollarSign} color="yellow" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        {/* Top Boutiques */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-green-400" />
            Top 5 Boutiques
          </h3>
          
          <div className="space-y-4">
            {stats.topShops?.map((shop, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center font-black">
                    #{index + 1}
                  </div>
                  <div>
                    <div className="font-bold">{shop.shop?.shop_name || 'N/A'}</div>
                    <div className="text-xs text-white/40">{shop.count} ventes</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-black text-green-400">{shop.revenue.toFixed(0)}€</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Comportement Clients */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2">
            <Users size={20} className="text-blue-400" />
            Comportement Clients
          </h3>
          
          <div className="space-y-6">
            <div>
              <div className="text-sm text-white/40 mb-2">Panier Moyen</div>
              <div className="text-4xl font-black text-blue-400">
                {stats.customerBehavior?.avgOrderValue?.toFixed(2)}€
              </div>
            </div>

            <div>
              <div className="text-sm text-white/40 mb-2">Taux de Fidélisation</div>
              <div className="text-4xl font-black text-green-400">
                {stats.customerBehavior?.repeatCustomerRate?.toFixed(1)}%
              </div>
            </div>

            <div>
              <div className="text-sm text-white/40 mb-2">Total Clients</div>
              <div className="text-4xl font-black text-purple-400">
                {stats.totalCustomers}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Overview */}
      <div className="grid grid-cols-3 gap-6">
        <ActivityCard
          title="Lives Réalisés"
          value={stats.totalLiveStreams}
          icon={Eye}
          color="red"
        />
        <ActivityCard
          title="Négociations"
          value={stats.totalNegotiations}
          icon={BarChart3}
          color="orange"
        />
        <ActivityCard
          title="Boutiques Actives"
          value={stats.activeShops}
          icon={Store}
          color="green"
        />
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }) => {
  const colors = {
    blue: 'from-blue-600/20 to-blue-900/20 border-blue-500/30 text-blue-400',
    purple: 'from-purple-600/20 to-purple-900/20 border-purple-500/30 text-purple-400',
    green: 'from-green-600/20 to-green-900/20 border-green-500/30 text-green-400',
    yellow: 'from-yellow-600/20 to-yellow-900/20 border-yellow-500/30 text-yellow-400'
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-3xl p-6`}>
      <Icon className="mb-3" size={32} />
      <div className="text-3xl font-black mb-1 text-white">{value}</div>
      <div className="text-sm text-white/60">{title}</div>
    </div>
  );
};

const ActivityCard = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
    <Icon className={`text-${color}-400 mb-3`} size={28} />
    <div className="text-2xl font-black mb-1">{value}</div>
    <div className="text-sm text-white/60">{title}</div>
  </div>
);

export default Analytics;