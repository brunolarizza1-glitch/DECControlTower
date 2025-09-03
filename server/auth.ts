import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';

// Extend Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Authentication middleware using Passport sessions
export async function authenticateUser(req: Request, res: Response, next: NextFunction) {
  try {
    // Check if user is authenticated via Passport session
    if (req.isAuthenticated && req.isAuthenticated()) {
      // User is logged in via session, use the session user
      next();
    } else {
      // Check if user has explicitly logged out via cookie
      if (req.cookies && req.cookies.logged_out === 'true') {
        // User has logged out, return unauthorized
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // No session found, fall back to seeded user for development
      const user = await storage.getUserByUsername('johndoe');
      
      if (!user) {
        // Fallback to anonymous user if no user found
        req.user = { id: 'anonymous', role: 'coordinator', name: 'Anonymous User' };
      } else {
        req.user = user;
      }
      
      next();
    }
  } catch (error) {
    console.error('Auth error:', error);
    req.user = { id: 'anonymous', role: 'coordinator', name: 'Anonymous User' };
    next();
  }
}

// Project authorization middleware
export async function authorizeProject(req: Request, res: Response, next: NextFunction) {
  const projectId = req.params.projectId;
  
  if (!projectId) {
    return next();
  }
  
  try {
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authorization error' });
  }
}