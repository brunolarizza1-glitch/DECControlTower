import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Try multiple sources for the user's name
        const googleIdentity = session.user.identities?.find(id => id.provider === 'google');
        const userName = session.user.user_metadata?.full_name || 
                        session.user.user_metadata?.name || 
                        googleIdentity?.identity_data?.full_name ||
                        googleIdentity?.identity_data?.name ||
                        session.user.identities?.[0]?.identity_data?.full_name ||
                        session.user.identities?.[0]?.identity_data?.name ||
                        session.user.email?.split('@')[0] || 'Unknown';
        
        setUser({
          id: session.user.id,
          name: userName,
          email: session.user.email || '',
          role: 'coordinator', // Default role
          avatar: session.user.user_metadata?.avatar_url || 
                 session.user.identities?.[0]?.identity_data?.avatar_url
        });
      }
      setLoading(false);
    }).catch((error) => {
      console.error('Error getting initial session:', error);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          // Try multiple sources for the user's name
          const googleIdentity = session.user.identities?.find(id => id.provider === 'google');
          const userName = session.user.user_metadata?.full_name || 
                          session.user.user_metadata?.name || 
                          googleIdentity?.identity_data?.full_name ||
                          googleIdentity?.identity_data?.name ||
                          session.user.identities?.[0]?.identity_data?.full_name ||
                          session.user.identities?.[0]?.identity_data?.name ||
                          session.user.email?.split('@')[0] || 'Unknown';
          
          setUser({
            id: session.user.id,
            name: userName,
            email: session.user.email || '',
            role: 'coordinator', // Default role
            avatar: session.user.user_metadata?.avatar_url || 
                   session.user.identities?.[0]?.identity_data?.avatar_url
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, metadata?: { full_name?: string }) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: window.location.origin
      }
    });
    return { error };
  };

  const signInWithGoogle = async () => {
    try {
      console.log('Starting Google OAuth...');
      console.log('Current URL:', window.location.origin);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          skipBrowserRedirect: false,
          scopes: 'email profile'
        }
      });
      
      console.log('Google OAuth response:', { data, error });
      console.log('OAuth URL generated:', data?.url);
      
      if (error) {
        console.error('Google OAuth error:', error);
        return { error };
      }
      
      // Open OAuth URL in new tab to bypass Replit iframe restrictions
      if (data?.url) {
        console.log('Opening OAuth URL in new tab...');
        window.open(data.url, '_blank');
      }
      
      return { error: null };
    } catch (err) {
      console.error('Google sign-in failed:', err);
      return { error: err };
    }
  };

  const signOut = async () => {
    console.log('Starting sign out process...');
    
    // STEP 1: Clear local state immediately
    setUser(null);
    
    // STEP 2: Clear all storage that might contain corrupted tokens
    try {
      // Clear localStorage completely
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear specific Supabase storage keys
      const supabaseKeys = [
        'sb-nuopoxvogyejbnpsmoxo-auth-token',
        'supabase.auth.token',
        'sb-auth-token'
      ];
      
      supabaseKeys.forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
      
      console.log('Storage cleared successfully');
    } catch (e) {
      console.log('Storage clearing error:', e);
    }
    
    // STEP 3: Try Supabase signOut with timeout (don't let corrupted tokens block this)
    try {
      console.log('Attempting Supabase signOut...');
      const { error } = await Promise.race([
        supabase.auth.signOut({ scope: 'local' }), // Only clear local session
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
      ]);
      
      if (error) {
        console.log('Supabase signOut error (continuing anyway):', error);
      } else {
        console.log('Supabase signOut successful');
      }
    } catch (err) {
      console.log('Supabase signOut failed/timeout (continuing anyway):', err);
    }
    
    console.log('Sign out completed');
    return { error: null };
  };

  return {
    user,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
  };
}