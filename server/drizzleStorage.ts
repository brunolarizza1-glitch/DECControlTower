import { eq, and, desc, asc } from 'drizzle-orm';
import { db } from './database';
import {
  users, projects, scenes, gags, tasks,
  type User, type InsertUser,
  type Project, type InsertProject,
  type Scene, type InsertScene,
  type Gag, type InsertGag,
  type Task, type InsertTask
} from '@shared/schema';
import { IStorage } from './storage';

export class DrizzleStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  // Project methods
  async getProject(id: string): Promise<Project | undefined> {
    const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return result[0];
  }

  async getProjects(): Promise<Project[]> {
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const result = await db.insert(projects).values(insertProject).returning();
    return result[0];
  }

  // Scene methods  
  async getScene(id: string): Promise<Scene | undefined> {
    const result = await db.select().from(scenes).where(eq(scenes.id, id)).limit(1);
    return result[0];
  }

  async getScenesByProject(projectId: string): Promise<Scene[]> {
    return await db.select().from(scenes).where(eq(scenes.projectId, projectId));
  }

  async createScene(insertScene: InsertScene): Promise<Scene> {
    const result = await db.insert(scenes).values(insertScene).returning();
    return result[0];
  }

  async updateScene(id: string, updates: Partial<Scene>): Promise<Scene | undefined> {
    const result = await db.update(scenes).set(updates).where(eq(scenes.id, id)).returning();
    return result[0];
  }

  // Gag methods
  async getGag(id: string): Promise<Gag | undefined> {
    const result = await db.select().from(gags).where(eq(gags.id, id)).limit(1);
    return result[0];
  }

  async getGagsByScene(sceneId: string): Promise<Gag[]> {
    return await db.select().from(gags).where(eq(gags.sceneId, sceneId));
  }

  async getGagsByProject(projectId: string): Promise<Gag[]> {
    return await db.select().from(gags).where(eq(gags.projectId, projectId));
  }

  async createGag(insertGag: InsertGag): Promise<Gag> {
    const result = await db.insert(gags).values(insertGag).returning();
    return result[0];
  }

  async updateGag(id: string, updates: Partial<Gag>): Promise<Gag | undefined> {
    const result = await db.update(gags).set(updates).where(eq(gags.id, id)).returning();
    return result[0];
  }

  // Task methods
  async getTask(id: string): Promise<Task | undefined> {
    const result = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
    return result[0];
  }

  async getTasksByGag(gagId: string): Promise<Task[]> {
    return await db.select().from(tasks).where(eq(tasks.gagId, gagId));
  }

  async getTasksByUser(userId: string): Promise<Task[]> {
    return await db.select().from(tasks).where(eq(tasks.assignedTo, userId));
  }

  async getTasksByProject(projectId: string): Promise<Task[]> {
    const result = await db.select({ task: tasks })
      .from(tasks)
      .innerJoin(gags, eq(tasks.gagId, gags.id))
      .where(eq(gags.projectId, projectId));
    return result.map(r => r.task);
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const result = await db.insert(tasks).values(insertTask).returning();
    return result[0];
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined> {
    const result = await db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
    return result[0];
  }

  // Add placeholder methods for remaining interfaces
  async getThreadsByGag(gagId: string) { throw new Error('Not implemented yet'); }
  async createThread(thread: any) { throw new Error('Not implemented yet'); }
  async updateThread(id: string, updates: any) { throw new Error('Not implemented yet'); }
  async getMediaByGag(gagId: string) { throw new Error('Not implemented yet'); }
  async createMedia(media: any) { throw new Error('Not implemented yet'); }
  // ... (add similar placeholders for other methods)
}