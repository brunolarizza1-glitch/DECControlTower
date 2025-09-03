import { createClient } from '@supabase/supabase-js';

// Use hardcoded values from your Supabase project for now
// In a production setup, you'd typically use environment variables
const supabaseUrl = 'https://nuopoxvogyejbnpsmoxo.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51b3BveHZvZ3llamJucHNtb3hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU5MzkzMDcsImV4cCI6MjA1MTUxNTMwN30.NhFGTiD9kvhh5v3FcZbNXl6x8BN7fFWYe7qqF72W2rA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);