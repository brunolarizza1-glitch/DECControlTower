import { useState, useEffect } from 'react';
import { getCurrentUser, signIn as authSignIn, signUp as authSignUp, signOut as authSignOut, User } from '@/lib/auth';

export function useAuth() {
  // Initialize user state from localStorage immediately
  const [user, setUser] = useState<User | null>(() => {
    try {
      return getCurrentUser();
    } catch (error) {
      console.error('Error initializing auth state:', error);
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Only run initialization once
    if (!initialized) {
      console.log('useAuth: initializing auth state');
      setInitialized(true);
      
      // Check for current user if not already set
      if (!user) {
        const currentUser = getCurrentUser();
        if (currentUser) {
          console.log('useAuth: found stored user:', currentUser.email);
          setUser(currentUser);
        }
      }
    }
    
    // Set up storage event listener for cross-tab sync (only once)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dec_current_user') {
        const newUser = e.newValue ? JSON.parse(e.newValue) : null;
        console.log('useAuth: storage change detected:', newUser?.email || 'signed out');
        setUser(newUser);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [initialized]); // Remove 'user' dependency to prevent loops

  const signIn = (email: string, password: string) => {
    try {
      setLoading(true);
      const result = authSignIn(email, password);
      if (result.user) {
        console.log('useAuth: user signed in:', result.user.email);
        setUser(result.user);
      }
      setLoading(false);
      return result;
    } catch (error) {
      setLoading(false);
      console.error('Sign in error:', error);
      return { error: error as Error };
    }
  };

  const signUp = (email: string, password: string, userData: { name: string; role: User['role'] }) => {
    try {
      setLoading(true);
      const result = authSignUp(email, password, userData.name, userData.role);
      if (result.user) {
        console.log('useAuth: user signed up:', result.user.email);
        setUser(result.user);
      }
      setLoading(false);
      return result;
    } catch (error) {
      setLoading(false);
      console.error('Sign up error:', error);
      return { error: error as Error };
    }
  };

  const signOut = () => {
    try {
      console.log('useAuth: user signing out');
      authSignOut();
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
  };
}

export type { User };