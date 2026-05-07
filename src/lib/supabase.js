// Supabase client — will be configured when you create your Supabase project.
// For MVP alpha, the app uses localStorage. Swap to Supabase when you have users > 5.
//
// To connect:
//   1. Create a project at https://supabase.com
//   2. Copy the anon key and URL into a .env file:
//      VITE_SUPABASE_URL=https://xxxxx.supabase.co
//      VITE_SUPABASE_ANON_KEY=eyJxxxxx
//   3. Uncomment the createClient line below.

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabase = null;

if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
}

export { supabase };
