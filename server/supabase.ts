import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || 'https://nuopoxvogyejbnpsmoxo.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51b3BveHZvZ3llamJucHNtb3hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY5MjE5ODEsImV4cCI6MjA3MjQ5Nzk4MX0.NHrroMSBtcNfUbrNHbjweVjBcI_BQIf7ZEBppqLTy0Q';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL and Anon Key are required');
}

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database connection remains the same - using Drizzle with Supabase's PostgreSQL
export * from './database';