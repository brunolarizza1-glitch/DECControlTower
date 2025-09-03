import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

// Rate limiting store (in-memory for now)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Rate limiting middleware
export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;
    
    let record = rateLimitStore.get(key);
    if (!record || record.resetTime < windowStart) {
      record = { count: 1, resetTime: now + windowMs };
    } else {
      record.count++;
    }
    
    rateLimitStore.set(key, record);
    
    if (record.count > maxRequests) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    
    next();
  };
}

// Input validation middleware factory
export function validateBody<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Validation failed',
          details: error.errors 
        });
      }
      next(error);
    }
  };
}

// File upload security
export function validateFileUpload(req: Request, res: Response, next: NextFunction) {
  if (!req.file) return next();
  
  // Check file size (already handled by multer, but double-check)
  if (req.file.size > 10 * 1024 * 1024) {
    return res.status(400).json({ error: 'File too large' });
  }
  
  next();
}