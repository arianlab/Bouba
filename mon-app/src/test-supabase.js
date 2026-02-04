import { supabase } from './lib/supabase'

async function testConnection() {
  try {
    const { data, error } = await supabase
      .from('shop_owners')
      .select('count')
      .limit(1)
    
    if (error) {
      console.error('❌ Erreur Supabase:', error)
    } else {
      console.log('✅ Connexion Supabase réussie!')
    }
  } catch (err) {
    console.error('❌ Erreur de connexion:', err)
  }
}

testConnection()