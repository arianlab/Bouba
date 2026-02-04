# 🛍️ Elite E-commerce Platform

Plateforme e-commerce moderne avec live streaming, négociation en temps réel, et gestion multi-boutiques.

## 🚀 Fonctionnalités

### Interface Publique
- ✅ Boutique interactive avec carrousel 3D
- ✅ Vue 360° des produits avec hotspots
- ✅ Chat en direct avec réactions
- ✅ Live streaming vidéo
- ✅ Système de négociation de prix
- ✅ Thèmes personnalisables
- ✅ Audio de fond par catégorie/produit
- ✅ Popup d'annonces

### Dashboard Gérant
- ✅ Gestion complète des produits (CRUD)
- ✅ Gestion des catégories/rayons
- ✅ Dashboard analytique
- ✅ Gestion des négociations
- ✅ Live streaming broadcaster
- ✅ Gestion des commandes
- ✅ Personnalisation du thème
- ✅ Crédits live

### Admin Principal
- ✅ Gestion des boutiques
- ✅ Validation des demandes d'ouverture
- ✅ Gestion des plans d'abonnement
- ✅ Gestion des crédits
- ✅ Panel de modération
- ✅ Gestion des thèmes globaux
- ✅ Analytique avancée
- ✅ Gestion des administrateurs
- ✅ Paramètres système
- ✅ Configuration Cloudflare Stream

## 📁 Structure du Projet
```
src/
├── lib/
│   └── supabase.js                 # Client Supabase centralisé
├── components/
│   ├── admin/                      # Composants admin principal
│   │   ├── SuperAdminDashboard.jsx
│   │   ├── ShopManagement.jsx
│   │   ├── ShopRequests.jsx
│   │   ├── PlanManagement.jsx
│   │   ├── CreditManagement.jsx
│   │   ├── Analytics.jsx
│   │   ├── ModerationPanel.jsx
│   │   ├── ThemeManagement.jsx
│   │   ├── AdminManagement.jsx
│   │   └── SystemSettings.jsx
│   ├── PublicShopFrontend.jsx      # Interface publique
│   ├── ShopOwnerDashboard.jsx      # Dashboard gérant
│   ├── EditorModals.jsx            # Modals d'édition
│   ├── NegotiationSystem.jsx       # Négociation
│   ├── LiveStreamingSystem.jsx     # Live streaming
│   ├── ChatLiveSystem.jsx          # Chat
│   └── Rotate360WithHotspots.jsx   # Vue 360°
├── App.jsx                         # Routing principal
└── main.jsx                        # Point d'entrée
```

## 🛠️ Installation

### 1. Cloner le projet
```bash
git clone https://github.com/votre-repo/elite-ecommerce.git
cd elite-ecommerce
```

### 2. Installer les dépendances
```bash
npm install
```

### 3. Configuration Supabase

Créez un fichier `.env` à la racine :
```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-clé-publique
```

### 4. Configuration de la base de données

Exécutez les scripts SQL dans Supabase SQL Editor (dans l'ordre) :

1. **Schéma de base** - Créez toutes les tables
2. **Index** - Ajoutez les index pour les performances
3. **Functions & Triggers** - Configurez les automatisations
4. **RLS (Row Level Security)** - Sécurisez les données
5. **Données initiales** - Plans d'abonnement et paramètres système

Les scripts SQL complets sont fournis dans la session.

### 5. Lancer le projet
```bash
npm run dev
```

Le projet sera accessible sur `http://localhost:3000`

## 🌐 URLs d'Accès

### Boutique Publique
```
http://localhost:3000/{shop-slug}
Exemple: http://localhost:3000/demo-shop
```

### Dashboard Gérant
```
http://localhost:3000/{shop-slug}?admin=true
Exemple: http://localhost:3000/demo-shop?admin=true
```

### Admin Principal
```
http://localhost:3000/admin
```

## 👥 Comptes par Défaut

### Super Admin
- **Email:** À créer manuellement dans Supabase Auth
- **Rôle:** super_admin
- **Accès:** Complet

### Admin Limité
- **Email:** À créer depuis le dashboard super admin
- **Rôle:** limited_admin
- **Accès:** Création de boutiques uniquement

### Gérant de Boutique
- **Email:** À créer lors de l'approbation d'une demande
- **Rôle:** shop_owner
- **Accès:** Gestion de sa boutique

## 🔑 Fonctionnalités Clés

### 1. Demande d'Ouverture de Boutique

Les utilisateurs peuvent soumettre une demande via un formulaire :
- Nom de la boutique
- Type de commerce
- Numéro WhatsApp
- Nom du gérant
- Description des activités

L'admin reçoit la demande et peut l'approuver ou la rejeter.

### 2. Système de Crédits Live

- **1 crédit = 1 minute** de live vidéo (configurable)
- Achat de crédits par les boutiques
- Alimentation manuelle par l'admin
- Consommation automatique pendant les lives
- Historique des transactions

### 3. Négociation de Prix

- Client propose un prix
- Gérant peut accepter, refuser ou contre-proposer
- Chat privé dédié
- Historique complet

### 4. Vue 360° des Produits

- Upload d'un spritesheet
- Rotation interactive
- Hotspots cliquables
- Zoom et plein écran

### 5. Live Streaming

- Diffusion via webcam
- Chat en temps réel
- Réactions (emojis)
- Épinglage de produits
- Compteur de spectateurs

### 6. Modération

L'admin peut :
- Activer/désactiver les boutiques
- Bloquer le live streaming
- Désactiver le chat
- Contrôler l'audio de fond
- Révoquer les fonctionnalités premium

### 7. Thèmes Personnalisables

- Thèmes gratuits
- Thèmes premium (avec coût en crédits)
- Couleurs personnalisables
- Fond en dégradé ou image
- Prévisualisation en temps réel

## 📊 Base de Données

### Tables Principales

**Boutiques & Utilisateurs:**
- `subscription_plans` - Plans d'abonnement
- `shop_owners` - Propriétaires de boutique
- `admins` - Administrateurs
- `customers` - Clients

**Catalogue:**
- `categories` - Catégories de produits
- `products` - Produits
- `product_images` - Images des produits
- `product_hotspots` - Points d'intérêt 360°

**Commerce:**
- `orders` - Commandes
- `order_items` - Articles de commande
- `cart_items` - Panier
- `favorites` - Favoris

**Interactions:**
- `chat_messages` - Messages du chat
- `chat_reactions` - Réactions (emojis)
- `negotiation_sessions` - Sessions de négociation
- `live_streams` - Streams en direct

**Administration:**
- `shop_requests` - Demandes d'ouverture
- `theme_templates` - Thèmes prédéfinis
- `system_settings` - Paramètres système
- `admin_action_logs` - Logs des actions admin
- `credit_transactions` - Transactions de crédits
- `cloudflare_stream_config` - Config streaming

## 🎨 Stack Technique

### Frontend
- **React 18** - Framework UI
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **Lucide React** - Icônes

### Backend
- **Supabase** - BaaS (Backend as a Service)
  - PostgreSQL Database
  - Authentication
  - Real-time subscriptions
  - Row Level Security (RLS)
  - Storage (pour les images)

### Streaming (optionnel)
- **Cloudflare Stream** - Live streaming vidéo

## 🔐 Sécurité

### Row Level Security (RLS)

Toutes les tables sont protégées par RLS :
- Les boutiques ne voient que leurs données
- Les admins ont accès complet
- Les clients ne voient que leurs commandes
- Les messages privés sont isolés

### Authentification

- Auth géré par Supabase
- Sessions sécurisées
- Rôles granulaires (admin, shop_owner, customer)
- Permissions personnalisables

## 📈 Performances

### Optimisations

- **Index** sur toutes les colonnes fréquemment requêtées
- **Pagination** pour les grandes listes
- **Lazy loading** des images
- **Real-time** uniquement où nécessaire
- **Caching** des données statiques

### Monitoring

- Logs des actions admin
- Suivi des performances live
- Métriques d'utilisation des crédits
- Analytics avancées

## 🚀 Déploiement

### Option 1: Vercel (Recommandé)
```bash
# Installer Vercel CLI
npm i -g vercel

# Déployer
vercel

# Configurer les variables d'environnement dans Vercel Dashboard
```

### Option 2: Netlify
```bash
# Build
npm run build

# Déployer le dossier dist/
```

### Variables d'Environnement de Production
```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-clé-production
```

## 🧪 Tests

### Scénarios de Test

1. **Boutique Publique**
   - Naviguer entre catégories
   - Voir un produit en 360°
   - Démarrer une négociation
   - Envoyer un message dans le chat
   - Réagir avec des emojis

2. **Dashboard Gérant**
   - Créer un produit
   - Uploader des images
   - Démarrer un live
   - Répondre à une négociation
   - Personnaliser le thème

3. **Admin Principal**
   - Approuver une demande de boutique
   - Créer un plan d'abonnement
   - Alimenter les crédits d'une boutique
   - Suspendre une boutique
   - Créer un admin limité

## 📝 TODO / Améliorations Futures

- [ ] Intégration paiement (Stripe, PayPal)
- [ ] Notifications push
- [ ] Application mobile (React Native)
- [ ] Système de reviews/notes
- [ ] Programme de fidélité
- [ ] Multi-langue
- [ ] Export des données (Excel, CSV)
- [ ] Chatbot IA
- [ ] Analytics Google/Facebook
- [ ] SEO optimization

## 🤝 Contribution

1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

MIT License - voir le fichier `LICENSE` pour plus de détails

## 👨‍💻 Auteurs

- Développement initial - [Votre Nom]
- Design UI/UX - [Designer]

## 🆘 Support

Pour toute question ou problème :
- 📧 Email: support@example.com
- 💬 Discord: [Lien du serveur]
- 📖 Documentation: [docs.example.com]

## 🎯 Roadmap

### Q1 2026
- ✅ MVP complet
- ✅ Dashboard admin
- ✅ Live streaming
- ✅ Négociation

### Q2 2026
- [ ] Paiements en ligne
- [ ] Application mobile
- [ ] Analytics avancées

### Q3 2026
- [ ] IA recommendations
- [ ] Multi-langue
- [ ] Programme fidélité

### Q4 2026
- [ ] Marketplace globale
- [ ] API publique
- [ ] White-label

---

**Made with ❤️ by [Votre Équipe]**
### Chat Audio en Direct

Le chat audio permet des conversations vocales en temps réel entre le gérant et les clients.

**Fonctionnalités:**

- 🎤 **Conversation audio** en temps réel
- 👥 **Gestion des participants** (gérant uniquement)
- 💬 **Conversations privées** (apartés)
- 🔇 **Contrôles audio** (mute, pause, fin)
- 📌 **Épinglage de produits** pendant la discussion
- 🎨 **Interface glassmorphism** moderne
- 🔴 **Indicateur de parole** en temps réel
- 📱 **Vue adaptative** selon le nombre de participants

**Permissions Gérant:**

- Démarrer/arrêter des apartés avec un participant
- Muter/unmuter les participants
- Mettre en pause un participant
- Retirer un participant du chat
- Ajouter plusieurs participants à une discussion de groupe
- Épingler/désépingler des produits

**Modes d'Affichage des Produits:**

- **Grid**: Grille 2x2 avec miniatures
- **Cover**: Vue plein écran type carrousel
```

Ce système de chat audio complet offre une expérience immersive avec une interface glassmorphism moderne ! 🎤✨