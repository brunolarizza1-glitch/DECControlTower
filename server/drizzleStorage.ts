import { eq, and, desc, asc } from 'drizzle-orm';
import { db } from './database';
import {
  users, projects, scenes, gags, tasks, threads, media, importVersions, changes, scriptVersions, parsedScenes, fieldMappings, scheduleChanges, canonicalScenes, mappingProfiles, projectMembers, teamInvitations,
  type User, type InsertUser,
  type Project, type InsertProject,
  type Scene, type InsertScene,
  type Gag, type InsertGag,
  type Task, type InsertTask,
  type Thread, type InsertThread,
  type Media, type InsertMedia,
  type ImportVersion, type InsertImportVersion,
  type Change, type InsertChange,
  type ScriptVersion, type InsertScriptVersion,
  type ParsedScene, type InsertParsedScene,
  type FieldMapping, type InsertFieldMapping,
  type ScheduleChange, type InsertScheduleChange,
  type CanonicalScene, type InsertCanonicalScene,
  type MappingProfile, type InsertMappingProfile,
  type ProjectMember, type InsertProjectMember,
  type TeamInvitation, type InsertTeamInvitation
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

  async deleteProject(id: string): Promise<void> {
    // Delete related data first (foreign key constraints)
    await db.delete(gags).where(eq(gags.projectId, id));
    await db.delete(scenes).where(eq(scenes.projectId, id));
    // Delete the project
    await db.delete(projects).where(eq(projects.id, id));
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

  async deleteScene(id: string): Promise<void> {
    // Delete related gags first (foreign key constraints)
    await db.delete(gags).where(eq(gags.sceneId, id));
    // Delete the scene
    await db.delete(scenes).where(eq(scenes.id, id));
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

  // Thread methods
  async getThreadsByGag(gagId: string): Promise<Thread[]> {
    return await db.select().from(threads).where(eq(threads.gagId, gagId)).orderBy(asc(threads.createdAt));
  }

  async createThread(insertThread: InsertThread): Promise<Thread> {
    const result = await db.insert(threads).values(insertThread).returning();
    return result[0];
  }

  async updateThread(id: string, updates: Partial<Thread>): Promise<Thread | undefined> {
    const result = await db.update(threads).set(updates).where(eq(threads.id, id)).returning();
    return result[0];
  }

  // Media methods
  async getMediaByGag(gagId: string): Promise<Media[]> {
    return await db.select().from(media).where(eq(media.gagId, gagId)).orderBy(desc(media.createdAt));
  }

  async createMedia(insertMedia: InsertMedia): Promise<Media> {
    const result = await db.insert(media).values(insertMedia).returning();
    return result[0];
  }

  // Import Version methods
  async getImportVersionsByProject(projectId: string): Promise<ImportVersion[]> {
    return await db.select().from(importVersions).where(eq(importVersions.projectId, projectId)).orderBy(desc(importVersions.createdAt));
  }

  async createImportVersion(insertVersion: InsertImportVersion): Promise<ImportVersion> {
    const result = await db.insert(importVersions).values(insertVersion).returning();
    return result[0];
  }

  // Changes methods
  async getChangesByImportVersion(versionId: string): Promise<Change[]> {
    return await db.select().from(changes).where(eq(changes.importVersionId, versionId)).orderBy(desc(changes.createdAt));
  }

  async getUnacknowledgedChanges(userId: string): Promise<Change[]> {
    // This would require a more complex query to check if userId is not in acknowledgedBy JSON array
    // For now, return all non-published changes as a placeholder
    return await db.select().from(changes).where(eq(changes.isPublished, false)).orderBy(desc(changes.createdAt));
  }

  async createChange(insertChange: InsertChange): Promise<Change> {
    const result = await db.insert(changes).values(insertChange).returning();
    return result[0];
  }

  async acknowledgeChange(changeId: string, userId: string): Promise<void> {
    // This would require updating the JSON array in acknowledgedBy
    // For now, just mark as published as a placeholder
    await db.update(changes).set({ isPublished: true }).where(eq(changes.id, changeId));
  }

  // Script Version methods
  async getScriptVersionsByProject(projectId: string): Promise<ScriptVersion[]> {
    return await db.select().from(scriptVersions).where(eq(scriptVersions.projectId, projectId)).orderBy(desc(scriptVersions.createdAt));
  }

  async createScriptVersion(insertScriptVersion: InsertScriptVersion): Promise<ScriptVersion> {
    const result = await db.insert(scriptVersions).values(insertScriptVersion).returning();
    return result[0];
  }

  // Parsed Scenes methods
  async getParsedScenesByVersion(versionId: string): Promise<ParsedScene[]> {
    return await db.select().from(parsedScenes).where(eq(parsedScenes.scriptVersionId, versionId)).orderBy(asc(parsedScenes.sceneNumber));
  }

  async createParsedScene(insertParsedScene: InsertParsedScene): Promise<ParsedScene> {
    const result = await db.insert(parsedScenes).values(insertParsedScene).returning();
    return result[0];
  }

  async updateParsedScene(id: string, updates: Partial<ParsedScene>): Promise<ParsedScene | undefined> {
    const result = await db.update(parsedScenes).set(updates).where(eq(parsedScenes.id, id)).returning();
    return result[0];
  }

  // Field Mapping methods
  async getFieldMapping(projectId: string, fileType: string): Promise<FieldMapping | undefined> {
    const result = await db.select().from(fieldMappings)
      .where(and(eq(fieldMappings.projectId, projectId), eq(fieldMappings.fileType, fileType)))
      .limit(1);
    return result[0];
  }

  async createOrUpdateFieldMapping(insertMapping: InsertFieldMapping): Promise<FieldMapping> {
    // First try to find existing
    const existing = await this.getFieldMapping(insertMapping.projectId, insertMapping.fileType);
    if (existing) {
      const result = await db.update(fieldMappings)
        .set({ ...insertMapping, updatedAt: new Date() })
        .where(eq(fieldMappings.id, existing.id))
        .returning();
      return result[0];
    } else {
      const result = await db.insert(fieldMappings).values({
        ...insertMapping,
        id: crypto.randomUUID()
      }).returning();
      return result[0];
    }
  }

  // Schedule Changes methods
  async getScheduleChangesByVersion(versionId: string): Promise<ScheduleChange[]> {
    return await db.select().from(scheduleChanges).where(eq(scheduleChanges.importVersionId, versionId)).orderBy(desc(scheduleChanges.createdAt));
  }

  async getUnacknowledgedScheduleChanges(userId: string): Promise<ScheduleChange[]> {
    // This would require a more complex query to check JSON acknowledged field
    // For now, return all non-published changes as a placeholder
    return await db.select().from(scheduleChanges).where(eq(scheduleChanges.published, false)).orderBy(desc(scheduleChanges.createdAt));
  }

  async createScheduleChange(insertChange: InsertScheduleChange): Promise<ScheduleChange> {
    const result = await db.insert(scheduleChanges).values({
      ...insertChange,
      id: crypto.randomUUID()
    }).returning();
    return result[0];
  }

  async acknowledgeScheduleChange(changeId: string, userId: string): Promise<ScheduleChange | undefined> {
    // This would require updating the JSON acknowledged field
    // For now, just mark as published as a placeholder
    const result = await db.update(scheduleChanges)
      .set({ published: true })
      .where(eq(scheduleChanges.id, changeId))
      .returning();
    return result[0];
  }

  async publishScheduleChanges(versionId: string): Promise<void> {
    await db.update(scheduleChanges)
      .set({ published: true })
      .where(eq(scheduleChanges.importVersionId, versionId));
  }

  // Canonical Scenes methods
  async getCanonicalScenesByProject(projectId: string): Promise<CanonicalScene[]> {
    return await db.select().from(canonicalScenes).where(eq(canonicalScenes.projectId, projectId)).orderBy(asc(canonicalScenes.sceneNumber));
  }

  async createCanonicalScene(insertScene: InsertCanonicalScene): Promise<CanonicalScene> {
    const result = await db.insert(canonicalScenes).values({
      ...insertScene,
      id: crypto.randomUUID()
    }).returning();
    return result[0];
  }

  async updateCanonicalScene(id: string, updates: Partial<CanonicalScene>): Promise<CanonicalScene | undefined> {
    const result = await db.update(canonicalScenes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(canonicalScenes.id, id))
      .returning();
    return result[0];
  }

  // Mapping Profiles methods
  async getMappingProfilesByProject(projectId: string, sourceType?: string): Promise<MappingProfile[]> {
    const whereClause = sourceType 
      ? and(eq(mappingProfiles.projectId, projectId), eq(mappingProfiles.sourceType, sourceType))
      : eq(mappingProfiles.projectId, projectId);
    return await db.select().from(mappingProfiles).where(whereClause).orderBy(desc(mappingProfiles.createdAt));
  }

  async getDefaultMappingProfile(projectId: string, sourceType: string): Promise<MappingProfile | undefined> {
    const result = await db.select().from(mappingProfiles)
      .where(and(
        eq(mappingProfiles.projectId, projectId),
        eq(mappingProfiles.sourceType, sourceType),
        eq(mappingProfiles.isDefault, true)
      ))
      .limit(1);
    return result[0];
  }

  async createMappingProfile(insertProfile: InsertMappingProfile): Promise<MappingProfile> {
    const result = await db.insert(mappingProfiles).values({
      ...insertProfile,
      id: crypto.randomUUID()
    }).returning();
    return result[0];
  }

  async updateMappingProfile(id: string, updates: Partial<MappingProfile>): Promise<MappingProfile | undefined> {
    const result = await db.update(mappingProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(mappingProfiles.id, id))
      .returning();
    return result[0];
  }

  async setDefaultMappingProfile(projectId: string, sourceType: string, profileId: string): Promise<void> {
    // First unset all defaults for this project/sourceType
    await db.update(mappingProfiles)
      .set({ isDefault: false })
      .where(and(
        eq(mappingProfiles.projectId, projectId),
        eq(mappingProfiles.sourceType, sourceType)
      ));
    
    // Then set the specified profile as default
    await db.update(mappingProfiles)
      .set({ isDefault: true })
      .where(eq(mappingProfiles.id, profileId));
  }

  // Team Management methods
  async getProjectMembers(projectId: string): Promise<ProjectMember[]> {
    return await db.select().from(projectMembers).where(eq(projectMembers.projectId, projectId));
  }

  async getProjectMember(projectId: string, userId: string): Promise<ProjectMember | undefined> {
    const result = await db.select().from(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
      .limit(1);
    return result[0];
  }

  async addProjectMember(member: InsertProjectMember): Promise<ProjectMember> {
    const result = await db.insert(projectMembers).values(member).returning();
    return result[0];
  }

  async updateProjectMember(id: string, updates: Partial<ProjectMember>): Promise<ProjectMember | undefined> {
    const result = await db.update(projectMembers).set(updates).where(eq(projectMembers.id, id)).returning();
    return result[0];
  }

  async removeProjectMember(projectId: string, userId: string): Promise<void> {
    await db.delete(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)));
  }

  // Team Invitations methods
  async createTeamInvitation(invitation: InsertTeamInvitation): Promise<TeamInvitation> {
    const result = await db.insert(teamInvitations).values(invitation).returning();
    return result[0];
  }

  async getTeamInvitation(token: string): Promise<TeamInvitation | undefined> {
    const result = await db.select().from(teamInvitations).where(eq(teamInvitations.token, token)).limit(1);
    return result[0];
  }

  async getProjectInvitations(projectId: string): Promise<TeamInvitation[]> {
    return await db.select().from(teamInvitations).where(eq(teamInvitations.projectId, projectId));
  }

  async updateInvitationStatus(token: string, status: string, acceptedAt?: Date): Promise<TeamInvitation | undefined> {
    const updates: any = { status };
    if (acceptedAt) {
      updates.acceptedAt = acceptedAt;
    }
    const result = await db.update(teamInvitations)
      .set(updates)
      .where(eq(teamInvitations.token, token))
      .returning();
    return result[0];
  }

  async deleteInvitation(id: string): Promise<void> {
    await db.delete(teamInvitations).where(eq(teamInvitations.id, id));
  }
}