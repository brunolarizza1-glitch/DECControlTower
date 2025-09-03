import { createClient } from '@supabase/supabase-js';

// Use environment variables for Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://nuopoxvogyejbnpsmoxo.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51b3BveHZvZ3llamJucHNtb3hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU5MzkzMDcsImV4cCI6MjA1MTUxNTMwN30.NhFGTiD9kvhh5v3FcZbNXl6x8BN7fFWYe7qqF72W2rA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});