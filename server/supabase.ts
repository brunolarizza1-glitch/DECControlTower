import { createClient } from '@supabase/supabase-js';

// Extract Supabase URL and anon key from the database URL
// Supabase DATABASE_URL format: postgresql://[user]:[password]@[host]:[port]/[database]
// We need to derive the Supabase URL and get the anon key separately

// For now, we'll use environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key not provided. Supabase features will be limited.');
}

export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Database connection remains the same - using Drizzle with Supabase's PostgreSQL
export * from './database';