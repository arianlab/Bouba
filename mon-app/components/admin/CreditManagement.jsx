import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  CreditCard, Plus, Minus, Search, DollarSign, 
  TrendingUp, AlertCircle, Check, X
} from 'lucide-react';

const CreditManagement = () => {
  const [shops, setShops] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedShop, setSelectedShop] = useState(null);
  const [creditAmount, setCreditAmount] = useState('');
  const [transactionType, setTransactionType] = useState('purchase');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [shopsData, transData] = await Promise.all([
      supabase.from('shop_owners').select('*').order('shop_name'),
      supabase.from('credit_transactions').select('*, shop_owners(shop_name)').order('created_at', { ascending: false }).limit(50)
    ]);

    setShops(shopsData.data || []);
    setTransactions(transData.data || []);
    setLoading(false);
  };

  const addCredits = async () => {
    if (!selectedShop || !creditAmount) return;

    const amount = parseFloat(creditAmount);
    const newBalance = (selectedShop.live_credits || 0) + amount;

    // Mettre à jour le solde
    await supabase
      .from('shop_owners')
      .update({ live_credits: newBalance })
      .eq('id', selectedShop.id);

    // Enregistrer la transaction
    await supabase.from('credit_transactions').insert([{
      shop_owner_id: selectedShop.id,
      amount: amount,
      transaction_type: transactionType,
      description: `Ajout manuel de ${amount} crédits`,
      payment_method: 'admin_manual'
    }]);

    setCreditAmount('');
    setSelectedShop(null);
    fetchData();
  };

  const filteredShops = shops.filter(shop =>
    shop.shop_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h2 className="text-3xl font-black mb-2">Gestion des Crédits</h2>
        <p className="text-white/40">Gérer les crédits Live des boutiques</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-900/20 border border-yellow-500/30 rounded-3xl p-6">
          <CreditCard className="text-yellow-400 mb-3" size={32} />
          <div className="text-3xl font-black mb-1">
            {shops.reduce((sum, s) => sum + (s.live_credits || 0), 0).toFixed(0)}
          </div>
          <div className="text-sm text-white/60">Crédits Totaux</div>
        </div>

        <div className="bg-gradient-to-br from-blue-600/20 to-blue-900/20 border border-blue-500/30 rounded-3xl p-6">
          <TrendingUp className="text-blue-400 mb-3" size={32} />
          <div className="text-3xl font-black mb-1">
            {transactions.filter(t => t.transaction_type === 'purchase').length}
          </div>
          <div className="text-sm text-white/60">Achats</div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-900/20 border border-purple-500/30 rounded-3xl p-6">
          <DollarSign className="text-purple-400 mb-3" size={32} />
          <div className="text-3xl font-black mb-1">
            {transactions
              .filter(t => t.transaction_type === 'purchase')
              .reduce((sum, t) => sum + (t.amount || 0), 0)
              .toFixed(0)}€
          </div>
          <div className="text-sm text-white/60">Revenu Crédits</div>
        </div>

        <div className="bg-gradient-to-br from-red-600/20 to-red-900/20 border border-red-500/30 rounded-3xl p-6">
          <AlertCircle className="text-red-400 mb-3" size={32} />
          <div className="text-3xl font-black mb-1">
            {shops.filter(s => (s.live_credits || 0) < 10).length}
          </div>
          <div className="text-sm text-white/60">Crédits Faibles</div>
        </div>
      </div>

      {/* Ajouter des crédits */}
      <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
        <h3 className="text-xl font-black mb-4">Alimenter Manuellement</h3>
        
        <div className="grid grid-cols-4 gap-4">
          <div className="col-span-2">
            <label className="text-sm text-white/60 font-bold mb-2 block">Boutique</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={18} />
              <input
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Rechercher une boutique..."
                className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>
            
            {searchTerm && (
              <div className="mt-2 max-h-48 overflow-y-auto bg-white/10 rounded-xl border border-white/10">
                {filteredShops.map(shop => (
                  <button
                    key={shop.id}
                    onClick={() => {
                      setSelectedShop(shop);
                      setSearchTerm('');
                    }}
                    className="w-full p-3 hover:bg-white/10 text-left flex items-center justify-between"
                  >
                    <span className="font-bold">{shop.shop_name}</span>
                    <span className="text-xs text-yellow-400">{shop.live_credits || 0} crédits</span>
                  </button>
                ))}
              </div>
            )}

            {selectedShop && (
              <div className="mt-2 bg-blue-600/20 border border-blue-500/30 rounded-xl p-3">
                <div className="font-bold">{selectedShop.shop_name}</div>
                <div className="text-sm text-white/60">
                  Solde actuel: <span className="text-yellow-400 font-black">{selectedShop.live_credits || 0}</span> crédits
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Montant</label>
            <input
              type="number"
              step="0.01"
              value={creditAmount}
              onChange={e => setCreditAmount(e.target.value)}
              placeholder="100"
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            />
          </div>

          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Type</label>
            <select
              value={transactionType}
              onChange={e => setTransactionType(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            >
              <option value="purchase">Achat</option>
              <option value="bonus">Bonus</option>
              <option value="refund">Remboursement</option>
            </select>
          </div>
        </div>

        <button
          onClick={addCredits}
          disabled={!selectedShop || !creditAmount}
          className="mt-4 px-6 py-3 bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl font-bold flex items-center gap-2"
        >
          <Plus size={20} /> Ajouter les Crédits
        </button>
      </div>

      {/* Historique des transactions */}
      <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-white/10">
          <h3 className="text-xl font-black">Dernières Transactions</h3>
        </div>

        <table className="w-full">
          <thead className="bg-white/5">
            <tr className="text-left text-xs uppercase tracking-wider text-white/60">
              <th className="p-4">Date</th>
              <th className="p-4">Boutique</th>
              <th className="p-4">Type</th>
              <th className="p-4">Montant</th>
              <th className="p-4">Méthode</th>
              <th className="p-4">Description</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(trans => (
              <tr key={trans.id} className="border-t border-white/5 hover:bg-white/5">
                <td className="p-4 text-sm text-white/60">
                  {new Date(trans.created_at).toLocaleString('fr-FR')}
                </td>
                <td className="p-4 font-bold">
                  {trans.shop_owners?.shop_name}
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-black ${
                    trans.transaction_type === 'purchase' ? 'bg-green-600/20 text-green-400' :
                    trans.transaction_type === 'consumption' ? 'bg-red-600/20 text-red-400' :
                    trans.transaction_type === 'bonus' ? 'bg-blue-600/20 text-blue-400' :
                    'bg-yellow-600/20 text-yellow-400'
                  }`}>
                    {trans.transaction_type}
                  </span>
                </td>
                <td className="p-4">
                  <span className={`font-black ${
                    trans.transaction_type === 'consumption' ? 'text-red-400' : 'text-green-400'
                  }`}>
                    {trans.transaction_type === 'consumption' ? '-' : '+'}{trans.amount}
                  </span>
                </td>
                <td className="p-4 text-sm text-white/60">
                  {trans.payment_method || '-'}
                </td>
                <td className="p-4 text-sm text-white/60">
                  {trans.description || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CreditManagement;