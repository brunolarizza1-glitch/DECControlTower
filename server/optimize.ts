import { sql } from 'drizzle-orm';
import { db } from './database';

export async function createIndexes() {
  console.log('Creating database indexes...');
  
  try {
    // Index for scenes by project (most common query)
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_scenes_project_id ON scenes(project_id);
    `);
    
    // Index for gags by project and scene
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_gags_project_id ON gags(project_id);
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_gags_scene_id ON gags(scene_id);
    `);
    
    // Index for tasks by gag and user
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_tasks_gag_id ON tasks(gag_id);
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
    `);
    
    // Index for shoot dates (for calendar queries)
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_scenes_shoot_date ON scenes(shoot_date);
    `);
    
    console.log('Database indexes created successfully');
  } catch (error) {
    console.error('Failed to create indexes:', error);
  }
}

// Clean up old data
export async function cleanupDatabase() {
  console.log('Cleaning up old data...');
  
  // Delete import versions older than 30 days
  await db.execute(sql`
    DELETE FROM import_versions 
    WHERE created_at < NOW() - INTERVAL '30 days';
  `);
  
  console.log('Database cleanup completed');
}