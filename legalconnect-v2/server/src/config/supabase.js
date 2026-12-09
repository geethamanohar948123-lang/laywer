const { createClient } = require('@supabase/supabase-js');

let supabaseAdmin = null;

function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabaseAdmin() {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return supabaseAdmin;
}

function getSupabaseBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET || 'legalconnect-vault';
}

module.exports = {
  isSupabaseConfigured,
  getSupabaseAdmin,
  getSupabaseBucket,
};
