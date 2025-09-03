import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'coordinator' | 'shop_key' | 'rigging_key' | 'on_set_key';
  avatar?: string;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session with error handling
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Session fetch error:', error);
      } else if (session?.user) {
        setUser(mapSupabaseUserToUser(session.user));
      }
      setLoading(false);
    }).catch((error) => {
      console.error('Session fetch failed:', error);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email || 'no user');
        if (session?.user) {
          setUser(mapSupabaseUserToUser(session.user));
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const mapSupabaseUserToUser = (supabaseUser: SupabaseUser): User => {
    return {
      id: supabaseUser.id,
      name: supabaseUser.user_metadata?.name || supabaseUser.email?.split('@')[0] || 'Unknown',
      email: supabaseUser.email || '',
      role: supabaseUser.user_metadata?.role || 'coordinator',
      avatar: supabaseUser.user_metadata?.avatar_url || ''
    };
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, userData: { name: string; role: User['role'] }) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: userData.name,
            role: userData.role,
          }
        }
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    try {
      // Clear local storage
      localStorage.clear();
      sessionStorage.clear();
      
      // Sign out from Supabase
      await supabase.auth.signOut({ scope: 'global' });
      
      // Force reload to clear any cached state
      window.location.reload();
    } catch (error) {
      console.error('Sign out error:', error);
      // Force reload even if sign out fails
      window.location.reload();
    }
  };

  const signInWithGoogle = async () => {
    try {
      console.log('Starting Google OAuth...');
      console.log('Current URL:', window.location.origin);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      
      console.log('Google OAuth response:', { data, error });
      
      if (data?.url) {
        console.log('OAuth URL generated:', data.url);
        // Try opening in new tab first
        const newWindow = window.open(data.url, '_blank');
        if (!newWindow) {
          console.log('Popup blocked, redirecting...');
          window.location.href = data.url;
        } else {
          console.log('Opening OAuth URL in new tab...');
        }
      }
      
      return { error };
    } catch (error) {
      console.error('Google OAuth error:', error);
      return { error: error as Error };
    }
  };

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    signInWithGoogle,
  };
}