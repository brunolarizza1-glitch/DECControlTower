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
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Supabase signOut error:', error);
      }
      // Clear user state regardless of Supabase result
      setUser(null);
      // Clear any stored session data
      localStorage.removeItem('selectedProjectId');
      return { error };
    } catch (err) {
      console.error('SignOut failed:', err);
      // Still clear user state even if signOut fails
      setUser(null);
      localStorage.removeItem('selectedProjectId');
      return { error: err };
    }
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