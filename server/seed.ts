import { eq } from 'drizzle-orm';
import { db } from './database';
import { users, projects, scenes, gags, tasks } from '@shared/schema';

export async function seedDatabase() {
  console.log('🌱 Seeding database...');
  
  try {
    // Check if user already exists
    const existingUser = await db.select().from(users).where(eq(users.username, 'johndoe')).limit(1);
    let user;
    
    if (existingUser.length === 0) {
      // Create default user only if it doesn't exist
      const [newUser] = await db.insert(users).values({
        username: 'johndoe',
        email: 'john@studio.com',
        role: 'coordinator',
        name: 'John Doe'
      }).returning();
      user = newUser;
    } else {
      user = existingUser[0];
    }

    // Create default project
    const [project] = await db.insert(projects).values({
      title: 'Marvel Feature Film',
      timezone: 'America/Los_Angeles'
    }).returning();

    // Create sample scene
    const [scene] = await db.insert(scenes).values({
      projectId: project.id,
      number: '1',
      location: 'Stark Tower - Lab',
      unit: 'Main',
      pages: '2 3/8',
      readiness: 'ready',
      notes: 'Complex VFX setup required'
    }).returning();

    // Create sample gag
    const [gag] = await db.insert(gags).values({
      projectId: project.id,
      sceneId: scene.id,
      title: 'Arc Reactor Explosion',
      category: 'pyro',
      risk: 'H',
      ownerLane: 'shop',
      status: 'in_progress'
    }).returning();

    console.log('✅ Database seeded successfully!');
    return { user, project, scene, gag };
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}