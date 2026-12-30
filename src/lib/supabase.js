// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js';

// Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in a local .env file
// (see .env.example) to connect your own or an updated Supabase project.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://cllmmiuzdzoajmwxiypb.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsbG1taXV6ZHpvYWptd3hpeXBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1NjM5NDMsImV4cCI6MjA3NzEzOTk0M30.VuuVJWxpwvV2TJYKB3rbbgqVb3gmErBpSL3llr7EtLA';

export const supabase = createClient(supabaseUrl, supabaseKey);
