import { useState, useEffect } from 'react';
import { getCurrentUser, signIn as authSignIn, signUp as authSignUp, signOut as authSignOut, User } from '@/lib/auth';

export function useAuth() {
  // Initialize user state from localStorage immediately
  const [user, setUser] = useState<User | null>(() => {
    try {
      return getCurrentUser();
    } catch (error) {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Only run if user is not already set
    if (!user) {
      const currentUser = getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
      }
    }
    
    // Set up storage event listener for cross-tab sync
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dec_current_user') {
        const newUser = e.newValue ? JSON.parse(e.newValue) : null;
        setUser(newUser);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [user]);

  const signIn = async (email: string, password: string) => {
    try {
      const result = await authSignIn(email, password);
      if (result.user) {
        setUser(result.user);
      }
      return result;
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, userData: { name: string; role: User['role'] }) => {
    try {
      const result = await authSignUp(email, password, userData.name, userData.role);
      if (result.user) {
        setUser(result.user);
      }
      return result;
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    try {
      await authSignOut();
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