import { testConnection } from './database';
import { storage } from './storage';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  database: boolean;
  storage: boolean;
  timestamp: string;
}

export async function checkHealth(): Promise<HealthStatus> {
  const checks = {
    database: false,
    storage: false
  };
  
  try {
    checks.database = await testConnection();
  } catch (error) {
    console.error('Database health check failed:', error);
  }
  
  try {
    // Test storage by getting projects
    await storage.getProjects();
    checks.storage = true;
  } catch (error) {
    console.error('Storage health check failed:', error);
  }
  
  const allHealthy = checks.database && checks.storage;
  const status = allHealthy ? 'healthy' : 'degraded';
  
  return {
    status,
    database: checks.database,
    storage: checks.storage,
    timestamp: new Date().toISOString()
  };
}