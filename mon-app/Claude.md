# Elite E-commerce Platform - Documentation Claude Code

## 📋 Vue d'ensemble du projet

**Nom:** Elite E-commerce Platform  
**Type:** Application web e-commerce multi-boutiques  
**Stack:** React + Vite + Supabase + Tailwind CSS  
**Version:** 1.0.0

## 🎯 Objectif du projet

Plateforme e-commerce complète permettant à plusieurs boutiques de vendre en ligne avec des fonctionnalités avancées :
- Live streaming vidéo
- Négociation de prix en temps réel
- Vue 360° des produits
- Chat en direct
- Gestion multi-niveaux (Admin principal, Gérants, Clients)

---

## 📁 Architecture du projet
```
elite-ecommerce/
├── src/
│   ├── lib/
│   │   └── supabase.js                    # Client Supabase centralisé
│   │
│   ├── components/
│   │   ├── admin/                         # Composants Admin Principal
│   │   │   ├── SuperAdminDashboard.jsx    # Dashboard principal
│   │   │   ├── ShopManagement.jsx         # Gestion boutiques
│   │   │   ├── ShopRequests.jsx           # Demandes d'ouverture
│   │   │   ├── PlanManagement.jsx         # Gestion plans
│   │   │   ├── CreditManagement.jsx       # Gestion crédits
│   │   │   ├── Analytics.jsx              # Analytique avancée
│   │   │   ├── ModerationPanel.jsx        # Panel modération
│   │   │   ├── ThemeManagement.jsx        # Gestion thèmes
│   │   │   ├── AdminManagement.jsx        # Gestion admins
│   │   │   └── SystemSettings.jsx         # Paramètres système
│   │   │
│   │   ├── PublicShopFrontend.jsx         # Interface publique
│   │   ├── ShopOwnerDashboard.jsx         # Dashboard gérant
│   │   ├── EditorModals.jsx               # Modals édition
│   │   ├── NegotiationSystem.jsx          # Système négociation
│   │   ├── LiveStreamingSystem.jsx        # Live streaming
│   │   ├── ChatLiveSystem.jsx             # Chat en direct
│   │   └── Rotate360WithHotspots.jsx      # Vue 360°
│   │
│   ├── App.jsx                            # Routing principal
│   ├── main.jsx                           # Point d'entrée
│   └── index.css                          # Styles globaux
│
├── public/                                # Assets statiques
├── .env                                   # Variables d'environnement
├── package.json                           # Dépendances
├── vite.config.js                         # Configuration Vite
├── tailwind.config.js                     # Configuration Tailwind
└── README.md                              # Documentation
```

---

## 🗄️ Base de données Supabase

### Tables principales (22 au total)

#### Utilisateurs & Accès
- `admins` - Administrateurs de la plateforme
- `shop_owners` - Propriétaires de boutiques
- `customers` - Clients
- `subscription_plans` - Plans d'abonnement

#### Catalogue
- `categories` - Catégories de produits
- `products` - Produits
- `product_images` - Images des produits
- `product_hotspots` - Points d'intérêt pour vue 360°

#### Commerce
- `orders` - Commandes
- `order_items` - Articles de commande
- `cart_items` - Panier d'achat
- `favorites` - Produits favoris

#### Interactions
- `chat_messages` - Messages du chat
- `chat_reactions` - Réactions (emojis)
- `negotiation_sessions` - Sessions de négociation
- `live_streams` - Streams en direct

#### Administration
- `shop_requests` - Demandes d'ouverture de boutique
- `theme_templates` - Thèmes prédéfinis
- `system_settings` - Paramètres système
- `admin_action_logs` - Logs des actions admin
- `credit_transactions` - Transactions de crédits
- `cloudflare_stream_config` - Configuration streaming

### Relations clés
```
shop_owners (1) ──→ (N) products
shop_owners (1) ──→ (N) categories
shop_owners (1) ──→ (N) orders
products (1) ──→ (N) product_images
products (1) ──→ (N) product_hotspots
orders (1) ──→ (N) order_items
categories (1) ──→ (N) products
```

---

## 🔑 Variables d'environnement

**.env**
```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-clé-publique-anonyme
```

**Important:** Ces variables sont utilisées dans `src/lib/supabase.js`

---

## 🛠️ Technologies utilisées

### Frontend
- **React 18.2.0** - Framework UI
- **Vite 5.0.8** - Build tool ultra-rapide
- **Tailwind CSS 3.4.0** - Utility-first CSS
- **Framer Motion 10.16.16** - Animations fluides
- **Lucide React 0.263.1** - Icônes modernes

### Backend
- **Supabase** - Backend as a Service
  - PostgreSQL (base de données)
  - Auth (authentification)
  - Realtime (websockets)
  - Storage (fichiers)
  - RLS (Row Level Security)

### Streaming (optionnel)
- **Cloudflare Stream** - Streaming vidéo live

---

## 🚀 Commandes principales
```bash
# Installation
npm install

# Développement
npm run dev

# Build production
npm run build

# Preview production
npm run preview

# Linting
npm run lint
```

---

## 🌐 URLs et Routing

### Structure des URLs
```
/ ou /{shop-slug}                    → Boutique publique
/{shop-slug}?admin=true              → Dashboard gérant
/admin                               → Dashboard admin principal
```

### Exemples
```
http://localhost:3000/demo-shop               → Boutique "demo-shop"
http://localhost:3000/demo-shop?admin=true    → Dashboard gérant
http://localhost:3000/admin                   → Admin principal
```

---

## 👥 Rôles et Permissions

### 1. Super Admin (`super_admin`)
**Accès complet à tout:**
- Créer/modifier/supprimer des boutiques
- Gérer les plans d'abonnement
- Alimenter les crédits manuellement
- Modérer les boutiques
- Gérer les thèmes globaux
- Créer d'autres admins
- Voir toutes les analytics
- Configurer les paramètres système

### 2. Admin Limité (`limited_admin`)
**Permissions restreintes:**
- Créer des boutiques (qui nécessitent validation)
- Voir les demandes d'ouverture
- Accès limité aux analytics

**Ne peut PAS:**
- Gérer les plans
- Gérer les crédits
- Modérer
- Accéder aux paramètres système

### 3. Gérant de Boutique (`shop_owner`)
**Gestion de sa propre boutique:**
- Créer/modifier/supprimer ses produits
- Gérer ses catégories
- Personnaliser son thème
- Gérer les commandes
- Répondre aux négociations
- Faire des lives
- Gérer le chat

**Ne peut PAS:**
- Voir les autres boutiques
- Modifier les plans
- Gérer les crédits (sauf achat)

### 4. Client (`customer`)
**Actions publiques:**
- Naviguer dans les boutiques
- Voir les produits
- Négocier les prix
- Passer des commandes
- Participer au chat
- Regarder les lives

---

## 💰 Système de Crédits

### Fonctionnement

**1 crédit = 1 minute de live vidéo** (configurable)

### Obtention des crédits
1. Inclus dans les plans d'abonnement
2. Achat par la boutique
3. Ajout manuel par l'admin
4. Bonus promotionnels

### Consommation
- Automatique pendant les lives
- Décompte en temps réel
- Arrêt automatique si crédits épuisés

### Transactions
Toutes enregistrées dans `credit_transactions`:
- `purchase` - Achat
- `consumption` - Utilisation
- `bonus` - Cadeau
- `refund` - Remboursement

---

## 🎨 Système de Thèmes

### Types de thèmes

**Gratuits:**
- Inclus dans tous les plans
- Couleurs prédéfinies
- Dégradés standards

**Premium:**
- Coût en crédits
- Designs avancés
- Backgrounds personnalisés

### Configuration
```javascript
{
  name: "Ocean Blue",
  primary_color: "#0EA5E9",
  secondary_color: "#0284C7",
  background_type: "gradient", // ou "solid" ou "image"
  background_value: "",
  is_premium: false,
  credit_cost: 0
}
```

---

## 📡 Real-time (Supabase)

### Channels utilisés
```javascript
// Chat global d'une boutique
supabase.channel(`chat:${shopOwnerId}`)

// Négociation spécifique
supabase.channel(`negotiation:${sessionId}`)

// Live d'une boutique
supabase.channel(`live:${shopOwnerId}`)

// Demandes admin
supabase.channel('shop_requests_admin')
```

### Events écoutés
```javascript
.on('postgres_changes', {
  event: 'INSERT',      // Nouveaux messages
  schema: 'public',
  table: 'chat_messages'
}, callback)
```

---

## 🔐 Sécurité (RLS)

### Principes

Toutes les tables utilisent Row Level Security:
```sql
-- Exemple: Les boutiques ne voient que leurs données
CREATE POLICY "shop_owners_own_data"
ON products FOR ALL
USING (shop_owner_id = auth.uid());

-- Les admins voient tout
CREATE POLICY "admins_see_all"
ON products FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM admins 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);
```

---

## 🎯 Fonctionnalités principales

### 1. Vue 360° des produits

**Fichiers:** `Rotate360WithHotspots.jsx`

**Fonctionnement:**
- Spritesheet d'images (36 frames par défaut)
- Drag pour faire tourner
- Hotspots cliquables avec infos
- Zoom et plein écran

**Données requises:**
```javascript
{
  spritesheet_url: "https://...",
  spritesheet_frames: 36,
  hotspots: [
    {
      frame_index: 12,
      x_percent: 45,
      y_percent: 30,
      title: "Bouton doré",
      description: "Bouton en laiton 24 carats",
      icon: "⭐"
    }
  ]
}
```

### 2. Live Streaming

**Fichiers:** `LiveStreamingSystem.jsx`

**Composants:**
- `LiveBroadcaster` - Interface gérant
- `LiveViewer` - Interface client

**Fonctionnalités:**
- Webcam + micro
- Chat intégré
- Réactions en temps réel
- Épinglage de produits
- Compteur de viewers
- Décompte des crédits

**Intégration Cloudflare Stream:**
```javascript
// Configuration centralisée ou par boutique
cloudflare_stream_config {
  is_centralized: true,
  api_key: "...",
  account_id: "..."
}
```

### 3. Négociation de Prix

**Fichiers:** `NegotiationSystem.jsx`

**Flow:**
1. Client propose un prix
2. Gérant reçoit la notification
3. Options du gérant:
   - Accepter
   - Refuser (avec raison)
   - Contre-proposer
4. Chat privé entre les deux
5. Historique complet

**Statuts:**
- `pending` - En attente
- `counter_offered` - Contre-offre
- `accepted` - Acceptée
- `rejected` - Refusée
- `expired` - Expirée (48h)

### 4. Chat en Direct

**Fichiers:** `ChatLiveSystem.jsx`

**Fonctionnalités:**
- Messages publics et privés
- Réactions (emojis flottants)
- Badge gérant
- Couleurs utilisateurs uniques
- Scroll automatique
- Indicateur de frappe (à implémenter)

### 5. Demandes d'Ouverture

**Fichiers:** `admin/ShopRequests.jsx`

**Process:**
1. Utilisateur remplit le formulaire:
   - Nom boutique
   - Type commerce
   - WhatsApp
   - Nom gérant
   - Description
2. Admin reçoit la demande
3. Admin examine et décide:
   - Approuver → Crée la boutique automatiquement
   - Rejeter → Avec raison
4. Notification à l'utilisateur

---

## 🧩 Composants réutilisables

### EditorModals.jsx

**Contient 4 modals:**

1. **ProductEditorModal** - Édition de produit
```javascript
   <ProductEditorModal
     product={product}
     categories={categories}
     onClose={() => setEditingProduct(null)}
     onSave={saveProduct}
   />
```

2. **CategoryEditorModal** - Édition de catégorie
3. **PopupEditorModal** - Édition de popup d'annonce
4. **ThemeEditorModal** - Édition du thème

### Usage typique
```javascript
const [editingProduct, setEditingProduct] = useState(null);

// Ouvrir modal
<button onClick={() => setEditingProduct(product)}>
  Modifier
</button>

// Render modal
{editingProduct && (
  <ProductEditorModal
    product={editingProduct}
    categories={categories}
    onClose={() => setEditingProduct(null)}
    onSave={async (data) => {
      await saveProduct(data);
      setEditingProduct(null);
    }}
  />
)}
```

---

## 📊 Analytics

**Fichier:** `admin/Analytics.jsx`

### Métriques disponibles

**Globales:**
- Total boutiques
- Total produits
- Total commandes
- Revenu total
- Total clients

**Par boutique:**
- Ventes
- Revenu
- Produits vendus
- Taux de conversion

**Comportement clients:**
- Panier moyen
- Taux de fidélisation
- Temps de visite moyen
- Produits les plus vus

**Live & Interactions:**
- Nombre de lives
- Durée moyenne
- Viewers moyens
- Taux de conversion live

---

## 🔄 Workflows typiques

### Workflow 1: Création d'une boutique
```
1. Utilisateur → Formulaire demande
2. Admin → Reçoit notification
3. Admin → Examine la demande
4. Admin → Approuve
5. Système → Crée automatiquement:
   - Entrée shop_owners
   - Génère shop_slug
   - Assigne plan gratuit
   - Crée compte Auth
6. Gérant → Reçoit email de bienvenue
7. Gérant → Se connecte
8. Gérant → Configure sa boutique
```

### Workflow 2: Négociation
```
1. Client → Visite produit
2. Client → Clique "Négocier"
3. Client → Propose prix + message
4. Système → Crée session négociation
5. Gérant → Reçoit notification
6. Gérant → 3 options:
   a) Accepter → Commande créée
   b) Refuser → Session fermée
   c) Contre-offrir → Balle au client
7. Chat privé → Discussion
8. Accord → Commande finalisée
```

### Workflow 3: Live Streaming
```
1. Gérant → Vérifie crédits
2. Gérant → Clique "Démarrer Live"
3. Système → Accède webcam/micro
4. Système → Crée session live
5. Clients → Voient badge LIVE
6. Clients → Rejoignent le live
7. Chat → Messages en temps réel
8. Gérant → Épingle produits
9. Timer → Décompte crédits
10. Gérant → Termine live
11. Système → Calcule consommation
12. Système → Déduit crédits
```

---

## 🎛️ Paramètres Système

**Fichier:** `admin/SystemSettings.jsx`

### Configurations disponibles
```javascript
// Coût des crédits
credit_per_minute: {
  live_video: 1  // 1 crédit = 1 minute
}

// Cloudflare Stream
cloudflare_stream: {
  centralized: true,
  api_key: "...",
  account_id: "..."
}

// Mode audio
audio_mode_enabled: {
  enabled: true,
  credit_cost: 0  // Gratuit ou payant
}

// Coûts fonctionnalités
feature_costs: {
  negotiation: 0,
  "360_view": 50,
  audio_per_product: 20
}
```

---

## 🐛 Debugging

### Logs importants
```javascript
// Console du navigateur
console.log('[Supabase]', data);
console.log('[Auth]', session);
console.log('[RLS]', error);

// Supabase Dashboard
// → Logs → Real-time
// → Auth → Users
// → Database → Table Editor
```

### Problèmes courants

**1. RLS bloque les requêtes**
```sql
-- Vérifier les policies
SELECT * FROM pg_policies WHERE tablename = 'products';

-- Désactiver temporairement (dev only!)
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
```

**2. Real-time ne fonctionne pas**
```javascript
// Vérifier le channel
const channel = supabase.channel('test');
console.log('Channel status:', channel.state);

// S'assurer de subscribe()
channel.subscribe((status) => {
  console.log('Status:', status);
});
```

**3. Authentification échoue**
```javascript
// Vérifier la session
const { data: { session } } = await supabase.auth.getSession();
console.log('Session:', session);

// Vérifier l'email confirmé
// Supabase Dashboard → Auth → Users
```

---

## 📝 Conventions de code

### Nommage
```javascript
// Composants: PascalCase
const ProductCard = () => {};

// Functions: camelCase
const fetchProducts = async () => {};

// Constants: UPPER_SNAKE_CASE
const MAX_PRODUCTS = 100;

// Variables: camelCase
const selectedProduct = null;
```

### Structure composant
```javascript
const MyComponent = ({ prop1, prop2 }) => {
  // 1. States
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // 2. Refs
  const myRef = useRef(null);
  
  // 3. Effects
  useEffect(() => {
    fetchData();
  }, []);
  
  // 4. Functions
  const fetchData = async () => {
    // ...
  };
  
  // 5. Render
  return (
    <div>
      {/* JSX */}
    </div>
  );
};
```

### Tailwind
```javascript
// Classes groupées logiquement
className="
  flex items-center gap-4
  px-6 py-3
  bg-white/10 hover:bg-white/20
  border border-white/10
  rounded-2xl
  transition-all
"
```

---

## 🚨 Points d'attention

### Sécurité

1. **Jamais** de clés API dans le code
2. Toujours utiliser RLS
3. Valider côté serveur (Supabase Functions)
4. Sanitiser les inputs utilisateurs

### Performance

1. Paginer les listes (100 items max)
2. Lazy load les images
3. Debounce les recherches
4. Optimiser les queries Supabase

### UX

1. Toujours des loaders
2. Messages d'erreur clairs
3. Confirmations pour actions destructives
4. Feedback visuel des actions

---

## 🎓 Bonnes pratiques

### Gestion d'état
```javascript
// ✅ BON
const [formData, setFormData] = useState({
  name: '',
  email: '',
  phone: ''
});

// ❌ MAUVAIS
const [name, setName] = useState('');
const [email, setEmail] = useState('');
const [phone, setPhone] = useState('');
```

### Requêtes Supabase
```javascript
// ✅ BON - Une seule requête
const { data } = await supabase
  .from('products')
  .select('*, images:product_images(*)')
  .eq('shop_owner_id', shopId);

// ❌ MAUVAIS - Plusieurs requêtes
const { data: products } = await supabase
  .from('products')
  .select('*')
  .eq('shop_owner_id', shopId);

for (const product of products) {
  const { data: images } = await supabase
    .from('product_images')
    .select('*')
    .eq('product_id', product.id);
}
```

### Error handling
```javascript
// ✅ BON
try {
  const { data, error } = await supabase
    .from('products')
    .select('*');
  
  if (error) throw error;
  
  setProducts(data);
} catch (error) {
  console.error('Error:', error);
  alert('Erreur lors du chargement');
}

// ❌ MAUVAIS
const { data } = await supabase
  .from('products')
  .select('*');

setProducts(data);
```

---

## 📚 Ressources

### Documentation
- [Supabase Docs](https://supabase.com/docs)
- [React Docs](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Framer Motion](https://www.framer.com/motion/)

### Supabase spécifique
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Realtime](https://supabase.com/docs/guides/realtime)
- [Storage](https://supabase.com/docs/guides/storage)

---

## 🔄 Mises à jour futures

### Prévues
- Paiements Stripe/PayPal
- Notifications push
- Export données Excel
- Multi-langue
- App mobile React Native

### En considération
- IA recommandations produits
- Chatbot support client
- Programme de fidélité
- Intégration réseaux sociaux

---

## 🤖 Instructions pour Claude Code

Lorsque tu travailles sur ce projet:

1. **Toujours** vérifier la structure dans `src/components/`
2. **Toujours** utiliser le client Supabase de `src/lib/supabase.js`
3. **Jamais** créer de nouvelles instances Supabase ailleurs
4. Respecter la convention de nommage des composants
5. Utiliser Tailwind pour le styling
6. Tester les queries Supabase avant de commit
7. Vérifier les RLS policies si erreur 403
8. Documenter les nouvelles fonctionnalités ici

### Commandes rapides
```bash
# Créer un nouveau composant
# → Dans src/components/ ou src/components/admin/

# Ajouter une table Supabase
# → SQL Editor dans Supabase Dashboard

# Tester une query
# → Table Editor → RPC ou manuel

# Debug real-time
# → Console → Observer les logs du channel
```

---

**Dernière mise à jour:** 2026-01-23  
**Version:** 1.0.0  
**Mainteneur:** [Votre nom]