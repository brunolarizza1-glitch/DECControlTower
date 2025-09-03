import { Request, Response, NextFunction } from 'express';
import { supabase } from './supabase';
import { storage } from './storage';

// Extend Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Supabase authentication middleware
export async function authenticateUserWithSupabase(req: Request, res: Response, next: NextFunction) {
  try {
    // Get the Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No auth header, check if we have a session cookie or fall back to dev user
      if (req.cookies && req.cookies.logged_out === 'true') {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // Fall back to development user for now
      const user = await storage.getUserByUsername('johndoe');
      if (user) {
        req.user = user;
      } else {
        req.user = { id: 'anonymous', role: 'coordinator', name: 'Anonymous User' };
      }
      return next();
    }

    // Extract the token from the Bearer header
    const token = authHeader.substring(7);
    
    // Verify the token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Check if user exists in our database
    let dbUser = await storage.getUserByEmail(user.email || '');
    
    if (!dbUser) {
      // Create new user in our database
      dbUser = await storage.createUser({
        username: user.user_metadata?.full_name || user.email?.split('@')[0] || user.id,
        email: user.email || '',
        name: user.user_metadata?.full_name || 'Unknown',
        role: 'coordinator',
        avatar: user.user_metadata?.avatar_url || null
      });
    }

    // Attach user to request
    req.user = dbUser;
    next();
  } catch (error) {
    console.error('Supabase auth error:', error);
    // Fall back to development user in case of error
    const user = await storage.getUserByUsername('johndoe');
    if (user) {
      req.user = user;
    } else {
      req.user = { id: 'anonymous', role: 'coordinator', name: 'Anonymous User' };
    }
    next();
  }
}

// Supabase authentication routes
export function setupSupabaseAuthRoutes(app: any) {
  // Get current user
  app.get('/api/auth/user', authenticateUserWithSupabase, (req: Request, res: Response) => {
    if (req.user && req.user.id !== 'anonymous') {
      res.json(req.user);
    } else {
      res.status(401).json({ error: 'Not authenticated' });
    }
  });

  // Logout (clear client-side token)
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    // Set logout cookie
    res.cookie('logged_out', 'true', { 
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      httpOnly: true 
    });
    res.json({ message: 'Logged out successfully' });
  });

  // Login (clear logout state)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    // Clear logout cookie
    res.clearCookie('logged_out');
    res.json({ message: 'Ready to login' });
  });
}