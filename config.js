/* Supabase project for accounts and progress sync.
   Fill these two values from Supabase → Project Settings → API ("Project URL" and the "anon public" key).
   The anon key is public by design: data is protected by Row Level Security (see supabase-schema.sql).
   Leave empty to run the site without accounts (progress stays in the browser). */
const SUPABASE_URL = 'https://ugjtogeebuyzdyklrdnp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_gPEm91WBywAI1f3LSU-liA_sa5pdX0D'; /* publishable key — safe in the browser */
