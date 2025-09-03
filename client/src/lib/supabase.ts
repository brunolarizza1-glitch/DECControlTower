import { createClient } from '@supabase/supabase-js';

// Supabase configuration for frontend
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://nuopoxvogyejbnpsmoxo.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51b3BveHZvZ3llamJucHNtb3hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY5MjE5ODEsImV4cCI6MjA3MjQ5Nzk4MX0.NHrroMSBtcNfUbrNHbjweVjBcI_BQIf7ZEBppqLTy0Q';

// Create Supabase client for frontend
export const supabase = createClient(supabaseUrl, supabaseAnonKey);