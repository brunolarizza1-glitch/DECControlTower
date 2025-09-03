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

// Simple authentication middleware (hardcoded for now)
export async function authenticateUser(req: Request, res: Response, next: NextFunction) {
  try {
    // For now, just use the seeded user with username 'johndoe'
    const user = await storage.getUserByUsername('johndoe');
    
    if (!user) {
      // Fallback to anonymous user if no user found
      req.user = { id: 'anonymous', role: 'coordinator', name: 'Anonymous User' };
    } else {
      req.user = user;
    }
    
    next();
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