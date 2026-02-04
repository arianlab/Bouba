import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import PublicShopFrontend from './components/PublicShopFrontend';
import ShopOwnerDashboard from './components/ShopOwnerDashboard';
import SuperAdminDashboard from './components/admin/SuperAdminDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Vérifier la session utilisateur
    checkUser();

    // Écouter les changements d'authentification
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          await checkUser();
        } else {
          setCurrentUser(null);
        }
      }
    );

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
      // Vérifier si c'est un admin
      const { data: adminData } = await supabase
        .from('admins')
        .select('*')
        .eq('email', session.user.email)
        .single();

      if (adminData) {
        setCurrentUser({ ...session.user, role: 'admin', adminData });
        setLoading(false);
        return;
      }

      // Vérifier si c'est un shop owner
      const { data: shopData } = await supabase
        .from('shop_owners')
        .select('*')
        .eq('email', session.user.email)
        .single();

      if (shopData) {
        setCurrentUser({ ...session.user, role: 'shop_owner', shopData });
        setLoading(false);
        return;
      }

      // Client normal
      setCurrentUser({ ...session.user, role: 'customer' });
    }

    setLoading(false);
  };

  // Router simple basé sur l'URL
  const path = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);

  if (loading) {
    return (
      <div className="h-screen bg-[#020202] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Chargement...</p>
        </div>
      </div>
    );
  }

  // Route: Admin Principal
  if (path === '/admin' || path.startsWith('/admin/')) {
    if (currentUser?.role === 'admin') {
      return <SuperAdminDashboard currentAdmin={currentUser.adminData} />;
    } else {
      return <AdminLogin onLogin={checkUser} />;
    }
  }

  // Route: Dashboard Gérant
  if (searchParams.get('admin') === 'true' || searchParams.get('dashboard') === 'true') {
    if (currentUser?.role === 'shop_owner') {
      return <ShopOwnerDashboard shopOwnerId={currentUser.shopData.id} />;
    } else {
      return <ShopOwnerLogin onLogin={checkUser} />;
    }
  }

  // Route: Boutique Publique
  const shopSlug = path.split('/')[1] || 'demo-shop';
  
  return (
    <PublicShopFrontend 
      shopSlug={shopSlug}
      currentUser={currentUser}
    />
  );
}

// ============================================
// COMPOSANT LOGIN ADMIN
// ============================================
const AdminLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      onLogin();
    }
  };

  return (
    <div className="h-screen bg-[#020202] text-white flex items-center justify-center p-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-3xl mx-auto mb-4 flex items-center justify-center">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black mb-2">Admin Principal</h1>
          <p className="text-white/40">Connectez-vous pour accéder au dashboard</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-600/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-2xl font-black text-lg transition-all"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
};

// ============================================
// COMPOSANT LOGIN SHOP OWNER
// ============================================
const ShopOwnerLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      onLogin();
    }
  };

  return (
    <div className="h-screen bg-[#020202] text-white flex items-center justify-center p-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl mx-auto mb-4 flex items-center justify-center">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black mb-2">Espace Gérant</h1>
          <p className="text-white/40">Gérez votre boutique</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-purple-500 text-white"
              placeholder="votre@email.com"
            />
          </div>

          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-purple-500 text-white"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-600/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-2xl font-black text-lg transition-all"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <a href="/" className="text-sm text-white/40 hover:text-white">
            ← Retour à la boutique
          </a>
        </div>
      </div>
    </div>
  );
};

export default App;