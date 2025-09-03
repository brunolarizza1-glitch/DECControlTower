import { useState, useEffect } from 'react';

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
    // For now, simulate a logged-in coordinator user
    // This will be replaced with proper authentication later
    const mockUser: AuthUser = {
      id: 'user-1',
      name: 'John Doe',
      email: 'john@studio.com',
      role: 'coordinator',
      avatar: null
    };
    
    setUser(mockUser);
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    // Mock sign in - will be implemented with new auth system
    return { error: null };
  };

  const signUp = async (email: string, password: string, metadata?: { full_name?: string }) => {
    // Mock sign up - will be implemented with new auth system
    return { error: null };
  };

  const signInWithGoogle = async () => {
    // Mock Google sign in - will be implemented with new auth system
    return { error: null };
  };

  const signOut = async () => {
    setUser(null);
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