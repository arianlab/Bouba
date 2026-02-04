import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { 
  Palette, Plus, Edit, Trash2, Eye, Save, X, 
  Image as ImageIcon, Check, Crown
} from 'lucide-react';

const ThemeManagement = () => {
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingTheme, setEditingTheme] = useState(null);
  const [previewTheme, setPreviewTheme] = useState(null);

  useEffect(() => {
    fetchThemes();
  }, []);

  const fetchThemes = async () => {
    const { data } = await supabase
      .from('theme_templates')
      .select('*')
      .order('created_at', { ascending: false });
    setThemes(data || []);
    setLoading(false);
  };

  const saveTheme = async (theme) => {
    if (theme.id) {
      await supabase
        .from('theme_templates')
        .update(theme)
        .eq('id', theme.id);
    } else {
      await supabase
        .from('theme_templates')
        .insert([theme]);
    }
    fetchThemes();
    setEditingTheme(null);
  };

  const deleteTheme = async (id) => {
    if (!confirm('Supprimer ce thème ?')) return;
    
    await supabase
      .from('theme_templates')
      .delete()
      .eq('id', id);
    
    fetchThemes();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black mb-2">Gestion des Thèmes</h2>
          <p className="text-white/40">{themes.length} thème(s) disponible(s)</p>
        </div>

        <button
          onClick={() => setEditingTheme({
            name: '',
            primary_color: '#2563eb',
            secondary_color: '#1e40af',
            background_type: 'gradient',
            background_value: '',
            is_premium: false,
            credit_cost: 0,
            is_active: true
          })}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold flex items-center gap-2"
        >
          <Plus size={20} /> Nouveau Thème
        </button>
      </div>

      {/* Themes Grid */}
      <div className="grid grid-cols-4 gap-6">
        {themes.map(theme => (
          <motion.div
            key={theme.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all"
          >
            {/* Preview */}
            <div
              className="h-48 relative"
              style={{
                background: theme.background_type === 'gradient'
                  ? `linear-gradient(135deg, ${theme.primary_color}, ${theme.secondary_color})`
                  : theme.background_type === 'solid'
                  ? theme.primary_color
                  : `url(${theme.background_value})`,
                backgroundSize: 'cover'
              }}
            >
              {theme.is_premium && (
                <div className="absolute top-3 right-3 bg-yellow-600 px-3 py-1 rounded-full text-xs font-black flex items-center gap-1">
                  <Crown size={12} /> PREMIUM
                </div>
              )}

              {theme.preview_image_url && (
                <img 
                  src={theme.preview_image_url} 
                  className="w-full h-full object-cover opacity-30"
                  alt=""
                />
              )}

              {/* Mini preview UI */}
              <div className="absolute inset-0 p-4 flex flex-col justify-end">
                <div className="bg-black/40 backdrop-blur-md rounded-xl p-3">
                  <div className="h-2 bg-white/20 rounded-full mb-2 w-3/4" />
                  <div className="h-2 bg-white/20 rounded-full w-1/2" />
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="p-4">
              <h3 className="font-black text-lg mb-2">{theme.name}</h3>
              
              <div className="flex items-center gap-2 mb-3">
                <div 
                  className="w-8 h-8 rounded-lg border-2 border-white/20"
                  style={{ backgroundColor: theme.primary_color }}
                />
                <div 
                  className="w-8 h-8 rounded-lg border-2 border-white/20"
                  style={{ backgroundColor: theme.secondary_color }}
                />
              </div>

              {theme.is_premium && (
                <div className="bg-yellow-600/20 border border-yellow-500/30 rounded-xl px-3 py-2 mb-3 text-center">
                  <span className="text-xs font-black text-yellow-400">
                    {theme.credit_cost} crédits
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => setPreviewTheme(theme)}
                  className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  <Eye size={14} /> Aperçu
                </button>
                <button
                  onClick={() => setEditingTheme(theme)}
                  className="p-2 bg-blue-600/20 hover:bg-blue-600/30 rounded-xl"
                >
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => deleteTheme(theme.id)}
                  className="p-2 bg-red-600/20 hover:bg-red-600/30 rounded-xl text-red-400"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Modal Edition */}
      {editingTheme && (
        <ThemeEditorModal
          theme={editingTheme}
          onSave={saveTheme}
          onClose={() => setEditingTheme(null)}
        />
      )}

      {/* Modal Preview */}
      {previewTheme && (
        <ThemePreviewModal
          theme={previewTheme}
          onClose={() => setPreviewTheme(null)}
        />
      )}
    </div>
  );
};

const ThemeEditorModal = ({ theme, onSave, onClose }) => {
  const [formData, setFormData] = useState(theme);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        onClick={e => e.stopPropagation()}
        className="bg-[#111] border border-white/10 rounded-3xl p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-black">
            {theme.id ? 'Modifier le Thème' : 'Nouveau Thème'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        <div className="space-y-6">
          {/* Nom */}
          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Nom du thème</label>
            <input
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              placeholder="ex: Ocean Blue"
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            />
          </div>

          {/* Couleurs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Couleur primaire</label>
              <div className="flex gap-3">
                <input
                  type="color"
                  value={formData.primary_color}
                  onChange={e => setFormData({...formData, primary_color: e.target.value})}
                  className="w-20 h-12 rounded-xl cursor-pointer"
                />
                <input
                  value={formData.primary_color}
                  onChange={e => setFormData({...formData, primary_color: e.target.value})}
                  className="flex-1 px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">Couleur secondaire</label>
              <div className="flex gap-3">
                <input
                  type="color"
                  value={formData.secondary_color}
                  onChange={e => setFormData({...formData, secondary_color: e.target.value})}
                  className="w-20 h-12 rounded-xl cursor-pointer"
                />
                <input
                  value={formData.secondary_color}
                  onChange={e => setFormData({...formData, secondary_color: e.target.value})}
                  className="flex-1 px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Type de fond */}
          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Type de fond</label>
            <select
              value={formData.background_type}
              onChange={e => setFormData({...formData, background_type: e.target.value})}
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            >
              <option value="gradient">Dégradé</option>
              <option value="solid">Couleur unie</option>
              <option value="image">Image</option>
            </select>
          </div>

          {/* Image de fond (si type = image) */}
          {formData.background_type === 'image' && (
            <div>
              <label className="text-sm text-white/60 font-bold mb-2 block">URL de l'image</label>
              <input
                value={formData.background_value}
                onChange={e => setFormData({...formData, background_value: e.target.value})}
                placeholder="https://..."
                className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
              />
            </div>
          )}

          {/* Image de prévisualisation */}
          <div>
            <label className="text-sm text-white/60 font-bold mb-2 block">Image de prévisualisation (optionnel)</label>
            <input
              value={formData.preview_image_url || ''}
              onChange={e => setFormData({...formData, preview_image_url: e.target.value})}
              placeholder="https://..."
              className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-blue-500 text-white"
            />
          </div>

          {/* Options Premium */}
          <div className="bg-yellow-600/10 border border-yellow-500/30 rounded-2xl p-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_premium}
                onChange={e => setFormData({...formData, is_premium: e.target.checked})}
                className="w-5 h-5"
              />
              <span className="font-bold">Thème Premium</span>
            </label>

            {formData.is_premium && (
              <div>
                <label className="text-sm text-white/60 font-bold mb-2 block">Coût en crédits</label>
                <input
                  type="number"
                  value={formData.credit_cost}
                  onChange={e => setFormData({...formData, credit_cost: parseInt(e.target.value)})}
                  className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-yellow-500 text-white"
                />
              </div>
            )}
          </div>

          {/* Actif */}
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={e => setFormData({...formData, is_active: e.target.checked})}
              className="w-5 h-5"
            />
            <span className="font-bold">Thème actif</span>
          </label>

          {/* Prévisualisation */}
          <div className="bg-white/5 rounded-2xl p-4">
            <div className="text-sm text-white/60 font-bold mb-3">Aperçu</div>
            <div
              className="h-32 rounded-xl"
              style={{
                background: formData.background_type === 'gradient'
                  ? `linear-gradient(135deg, ${formData.primary_color}, ${formData.secondary_color})`
                  : formData.background_type === 'solid'
                  ? formData.primary_color
                  : `url(${formData.background_value})`,
                backgroundSize: 'cover'
              }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-8 pt-6 border-t border-white/10">
          <button
            onClick={() => onSave(formData)}
            className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl font-black flex items-center justify-center gap-2"
          >
            <Save size={20} /> Enregistrer
          </button>
          <button
            onClick={onClose}
            className="px-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold"
          >
            Annuler
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const ThemePreviewModal = ({ theme, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        onClick={e => e.stopPropagation()}
        className="max-w-6xl w-full h-[80vh] rounded-3xl overflow-hidden border-4 border-white/20 relative"
        style={{
          background: theme.background_type === 'gradient'
            ? `linear-gradient(135deg, ${theme.primary_color}, ${theme.secondary_color})`
            : theme.background_type === 'solid'
            ? theme.primary_color
            : `url(${theme.background_value})`,
          backgroundSize: 'cover'
        }}
      >
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-3 bg-black/60 backdrop-blur-md hover:bg-black/80 rounded-full z-10"
        >
          <X size={24} />
        </button>

        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="text-center">
            <h1 className="text-6xl font-black mb-4 text-white drop-shadow-2xl">
              {theme.name}
            </h1>
            <p className="text-2xl text-white/80">Aperçu du thème</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ThemeManagement;