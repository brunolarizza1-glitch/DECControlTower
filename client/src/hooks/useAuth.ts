import { useState, useEffect } from 'react';
import { getCurrentUser, signIn as authSignIn, signUp as authSignUp, signOut as authSignOut, User } from '@/lib/auth';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get current user from localStorage
    const currentUser = getCurrentUser();
    console.log('Auth hook: loaded user from storage:', currentUser);
    setUser(currentUser);
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Auth hook: attempting sign in with:', email);
      const result = await authSignIn(email, password);
      console.log('Auth hook: sign in result:', result);
      if (result.user) {
        console.log('Auth hook: setting user state:', result.user);
        setUser(result.user);
      }
      return result;
    } catch (error) {
      console.error('Auth hook: sign in error:', error);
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