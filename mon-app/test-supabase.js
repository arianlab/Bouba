import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ntwaulzzcegwaihswmsl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im50d2F1bHp6Y2Vnd2FpaHN3bXNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgwNzk3NDAsImV4cCI6MjA4MzY1NTc0MH0.E897HB0wp82eD64yEn7zgFr7UeFuWmfR6a-riVvmsWE';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const SHOP_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

async function testSupabase() {
  console.log('🔍 Test de connexion Supabase...\n');

  // Test 1: Vérifier la connexion
  console.log('1️⃣ Test de connexion...');
  try {
    const { data, error } = await supabase.from('shops').select('id, name').limit(1);
    if (error) {
      console.error('❌ Erreur de connexion:', error.message);
      return;
    }
    console.log('✅ Connexion réussie\n');
  } catch (err) {
    console.error('❌ Erreur:', err.message);
    return;
  }

  // Test 2: Vérifier l'existence du shop
  console.log('2️⃣ Vérification du shop ÉLÉGANCE...');
  const { data: shop, error: shopError } = await supabase
    .from('shops')
    .select('*')
    .eq('id', SHOP_ID)
    .single();

  if (shopError) {
    console.error('❌ Shop non trouvé:', shopError.message);
    console.log('💡 Vous devez exécuter le fichier seed.sql dans Supabase\n');
  } else {
    console.log('✅ Shop trouvé:', shop.name);
    console.log('   Slug:', shop.slug);
    console.log('   Active:', shop.is_active, '\n');
  }

  // Test 3: Compter les catégories
  console.log('3️⃣ Vérification des catégories...');
  const { data: categories, error: catError } = await supabase
    .from('categories')
    .select('*')
    .eq('shop_id', SHOP_ID)
    .eq('is_active', true);

  if (catError) {
    console.error('❌ Erreur:', catError.message);
  } else {
    console.log(`✅ ${categories.length} catégorie(s) trouvée(s)`);
    categories.forEach(cat => {
      console.log(`   - ${cat.icon} ${cat.name}`);
    });
    console.log();
  }

  // Test 4: Compter les produits
  console.log('4️⃣ Vérification des produits...');
  const { data: products, error: prodError } = await supabase
    .from('products')
    .select('id, name, category_id, price')
    .eq('shop_id', SHOP_ID)
    .eq('is_active', true);

  if (prodError) {
    console.error('❌ Erreur:', prodError.message);
  } else {
    console.log(`✅ ${products.length} produit(s) trouvé(s)`);
    if (products.length > 0) {
      products.slice(0, 5).forEach(prod => {
        console.log(`   - ${prod.name} (${prod.price}€)`);
      });
      if (products.length > 5) {
        console.log(`   ... et ${products.length - 5} autre(s)`);
      }
    }
    console.log();
  }

  // Test 5: Vérifier les images
  console.log('5️⃣ Vérification des images produits...');
  const { data: images, error: imgError } = await supabase
    .from('product_images')
    .select('id, product_id')
    .limit(10);

  if (imgError) {
    console.error('❌ Erreur:', imgError.message);
  } else {
    console.log(`✅ ${images.length} image(s) trouvée(s)\n`);
  }

  // Résumé
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 RÉSUMÉ');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  if (!shop) {
    console.log('⚠️  PROBLÈME: La base de données est vide');
    console.log('');
    console.log('🔧 SOLUTION:');
    console.log('   1. Allez sur https://supabase.com');
    console.log('   2. Ouvrez votre projet');
    console.log('   3. Allez dans SQL Editor');
    console.log('   4. Exécutez le fichier schema.sql');
    console.log('   5. Puis exécutez le fichier seed.sql');
  } else if (categories.length === 0) {
    console.log('⚠️  Les catégories sont manquantes');
    console.log('   Exécutez le fichier seed.sql dans Supabase');
  } else if (products.length === 0) {
    console.log('⚠️  Les produits sont manquants');
    console.log('   Exécutez le fichier seed.sql dans Supabase');
  } else {
    console.log('✅ Tout est prêt!');
    console.log(`   - ${categories.length} catégories`);
    console.log(`   - ${products.length} produits`);
    console.log(`   - ${images.length} images`);
  }
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

testSupabase();
