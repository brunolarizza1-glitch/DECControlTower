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
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          skipBrowserRedirect: false,
          scopes: 'email profile'
        }
      });
      
      if (error) {
        console.error('Google OAuth error:', error);
        return { error };
      }
      
      // The redirect should happen automatically
      return { error: null };
    } catch (err) {
      console.error('Google sign-in failed:', err);
      return { error: err };
    }
  };

  const signOut = async () => {
    console.log('Starting sign out process...');
    
    // STEP 1: Clear local state immediately (most important)
    setUser(null);
    localStorage.removeItem('selectedProjectId');
    
    // STEP 2: Clear all browser storage for this domain
    try {
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear IndexedDB storage used by Supabase
      if (window.indexedDB) {
        const databases = ['supabase-auth-token'];
        for (const dbName of databases) {
          try {
            indexedDB.deleteDatabase(dbName);
          } catch (e) {
            console.log('Could not clear indexedDB:', e);
          }
        }
      }
    } catch (e) {
      console.log('Storage clearing partially failed:', e);
    }
    
    // STEP 3: Try Supabase signOut (optional - don't let it block logout)
    try {
      console.log('Attempting Supabase signOut...');
      const { error } = await Promise.race([
        supabase.auth.signOut(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
      ]);
      
      if (error) {
        console.log('Supabase signOut had error (but continuing):', error);
      } else {
        console.log('Supabase signOut successful');
      }
    } catch (err) {
      console.log('Supabase signOut failed or timed out (but continuing):', err);
    }
    
    console.log('Sign out completed successfully');
    return { error: null }; // Always return success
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