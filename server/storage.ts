import { 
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
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Projects
  getProject(id: string): Promise<Project | undefined>;
  getProjects(): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  deleteProject(id: string): Promise<void>;
  
  // Scenes
  getScene(id: string): Promise<Scene | undefined>;
  getScenesByProject(projectId: string): Promise<Scene[]>;
  createScene(scene: InsertScene): Promise<Scene>;
  updateScene(id: string, updates: Partial<Scene>): Promise<Scene | undefined>;
  deleteScene(id: string): Promise<void>;
  
  // Gags
  getGag(id: string): Promise<Gag | undefined>;
  getGagsByScene(sceneId: string): Promise<Gag[]>;
  getGagsByProject(projectId: string): Promise<Gag[]>;
  createGag(gag: InsertGag): Promise<Gag>;
  updateGag(id: string, updates: Partial<Gag>): Promise<Gag | undefined>;
  
  // Tasks
  getTask(id: string): Promise<Task | undefined>;
  getTasksByGag(gagId: string): Promise<Task[]>;
  getTasksByUser(userId: string): Promise<Task[]>;
  getTasksByProject(projectId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined>;
  
  // Threads
  getThreadsByGag(gagId: string): Promise<Thread[]>;
  createThread(thread: InsertThread): Promise<Thread>;
  updateThread(id: string, updates: Partial<Thread>): Promise<Thread | undefined>;
  
  // Media
  getMediaByGag(gagId: string): Promise<Media[]>;
  createMedia(media: InsertMedia): Promise<Media>;
  
  // Import Versions
  getImportVersionsByProject(projectId: string): Promise<ImportVersion[]>;
  createImportVersion(version: InsertImportVersion): Promise<ImportVersion>;
  
  // Changes
  getChangesByImportVersion(versionId: string): Promise<Change[]>;
  getUnacknowledgedChanges(userId: string): Promise<Change[]>;
  createChange(change: InsertChange): Promise<Change>;
  acknowledgeChange(changeId: string, userId: string): Promise<void>;
  
  // Script Versions
  getScriptVersionsByProject(projectId: string): Promise<ScriptVersion[]>;
  createScriptVersion(scriptVersion: InsertScriptVersion): Promise<ScriptVersion>;
  
  // Parsed Scenes
  getParsedScenesByVersion(versionId: string): Promise<ParsedScene[]>;
  createParsedScene(parsedScene: InsertParsedScene): Promise<ParsedScene>;
  updateParsedScene(id: string, updates: Partial<ParsedScene>): Promise<ParsedScene | undefined>;
  
  // Field Mappings
  getFieldMapping(projectId: string, fileType: string): Promise<FieldMapping | undefined>;
  createOrUpdateFieldMapping(mapping: InsertFieldMapping): Promise<FieldMapping>;
  
  // Schedule Changes
  getScheduleChangesByVersion(versionId: string): Promise<ScheduleChange[]>;
  getUnacknowledgedScheduleChanges(userId: string): Promise<ScheduleChange[]>;
  createScheduleChange(change: InsertScheduleChange): Promise<ScheduleChange>;
  acknowledgeScheduleChange(changeId: string, userId: string): Promise<ScheduleChange | undefined>;
  publishScheduleChanges(versionId: string): Promise<void>;
  
  // Canonical Scenes
  getCanonicalScenesByProject(projectId: string): Promise<CanonicalScene[]>;
  createCanonicalScene(scene: InsertCanonicalScene): Promise<CanonicalScene>;
  updateCanonicalScene(id: string, updates: Partial<CanonicalScene>): Promise<CanonicalScene | undefined>;
  
  // Mapping Profiles
  getMappingProfilesByProject(projectId: string, sourceType?: string): Promise<MappingProfile[]>;
  getDefaultMappingProfile(projectId: string, sourceType: string): Promise<MappingProfile | undefined>;
  createMappingProfile(profile: InsertMappingProfile): Promise<MappingProfile>;
  updateMappingProfile(id: string, updates: Partial<MappingProfile>): Promise<MappingProfile | undefined>;
  setDefaultMappingProfile(projectId: string, sourceType: string, profileId: string): Promise<void>;

  // Team Management
  getProjectMembers(projectId: string): Promise<ProjectMember[]>;
  getProjectMember(projectId: string, userId: string): Promise<ProjectMember | undefined>;
  addProjectMember(member: InsertProjectMember): Promise<ProjectMember>;
  updateProjectMember(id: string, updates: Partial<ProjectMember>): Promise<ProjectMember | undefined>;
  removeProjectMember(projectId: string, userId: string): Promise<void>;
  
  // Team Invitations
  createTeamInvitation(invitation: InsertTeamInvitation): Promise<TeamInvitation>;
  getTeamInvitation(token: string): Promise<TeamInvitation | undefined>;
  getProjectInvitations(projectId: string): Promise<TeamInvitation[]>;
  updateInvitationStatus(token: string, status: string, acceptedAt?: Date): Promise<TeamInvitation | undefined>;
  deleteInvitation(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private projects: Map<string, Project> = new Map();
  private scenes: Map<string, Scene> = new Map();
  private gags: Map<string, Gag> = new Map();
  private tasks: Map<string, Task> = new Map();
  private threads: Map<string, Thread> = new Map();
  private media: Map<string, Media> = new Map();
  private importVersions: Map<string, ImportVersion> = new Map();
  private changes: Map<string, Change> = new Map();
  private scriptVersions: Map<string, ScriptVersion> = new Map();
  private parsedScenes: Map<string, ParsedScene> = new Map();
  private fieldMappings: Map<string, FieldMapping> = new Map();
  private scheduleChanges: Map<string, ScheduleChange> = new Map();
  private canonicalScenes: Map<string, CanonicalScene> = new Map();
  private mappingProfiles: Map<string, MappingProfile> = new Map();

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Create default user
    const defaultUser: User = {
      id: "user-1",
      username: "johndoe",
      email: "john@studio.com",
      role: "coordinator",
      name: "John Doe",
      avatar: null,
      createdAt: new Date(),
    };
    this.users.set(defaultUser.id, defaultUser);

    // Create default project
    const defaultProject: Project = {
      id: "project-1",
      title: "Marvel Feature Film",
      timezone: "America/Los_Angeles",
      createdAt: new Date(),
    };
    this.projects.set(defaultProject.id, defaultProject);

    // Create some sample scenes
    const scene1: Scene = {
      id: "scene-1",
      projectId: "project-1",
      number: "1",
      location: "Stark Tower - Lab",
      unit: "Main",
      pages: "2 3/8",
      readiness: "ready",
      confidence: "high",
      shootDate: new Date("2024-12-18"),
      notes: "Complex VFX setup required",
      scriptExcerpt: null,
      createdAt: new Date(),
    };

    const scene2: Scene = {
      id: "scene-2", 
      projectId: "project-1",
      number: "15A",
      location: "Warehouse - Exterior",
      unit: "Second",
      pages: "1 1/2",
      readiness: "in_progress",
      confidence: "medium",
      shootDate: new Date("2024-12-19"),
      notes: "Weather contingency needed",
      scriptExcerpt: null,
      createdAt: new Date(),
    };

    const scene3: Scene = {
      id: "scene-3",
      projectId: "project-1",
      number: "23",
      location: "City Street",
      unit: "Main",
      pages: "3",
      readiness: "blocked",
      confidence: "low",
      shootDate: new Date("2024-12-20"),
      notes: "Pending permits",
      scriptExcerpt: null,
      createdAt: new Date(),
    };

    [scene1, scene2, scene3].forEach(scene => {
      this.scenes.set(scene.id, scene);
    });

    // Create sample gags
    const gag1: Gag = {
      id: "gag-1",
      projectId: "project-1",
      sceneId: "scene-1",
      title: "Arc Reactor Explosion",
      category: "pyro",
      risk: "H",
      ownerLane: "shop",
      status: "ready",
      testDate: new Date("2024-12-17"),
      packList: "LED components, pyro charges",
      nextMilestone: "Final test",
      blockerReason: null,
      materialsInHand: true,
      buildDone: true,
      testPassed: true,
      safetyDone: true,
      packedStaged: false,
      createdAt: new Date(),
    };

    const gag2: Gag = {
      id: "gag-2",
      projectId: "project-1", 
      sceneId: "scene-2",
      title: "Car Flip Stunt",
      category: "rigging_mech",
      risk: "H",
      ownerLane: "rigging",
      status: "in_progress",
      testDate: new Date("2024-12-18"),
      packList: "Pneumatic cylinders, safety cables",
      nextMilestone: "Safety inspection",
      blockerReason: null,
      materialsInHand: true,
      buildDone: true,
      testPassed: false,
      safetyDone: false,
      packedStaged: false,
      createdAt: new Date(),
    };

    [gag1, gag2].forEach(gag => {
      this.gags.set(gag.id, gag);
    });

    // Create sample tasks
    const task1: Task = {
      id: "task-1",
      gagId: "gag-1",
      title: "Build arc reactor prop",
      lane: "shop",
      status: "in_progress",
      dueDate: new Date("2024-12-17"),
      blockerReason: null,
      assignedTo: "user-1",
      createdAt: new Date(),
    };

    this.tasks.set(task1.id, task1);
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      avatar: insertUser.avatar ?? null,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  // Project methods
  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getProjects(): Promise<Project[]> {
    return Array.from(this.projects.values());
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const project: Project = { 
      ...insertProject, 
      id, 
      timezone: insertProject.timezone ?? "America/Los_Angeles",
      createdAt: new Date() 
    };
    this.projects.set(id, project);
    return project;
  }

  async deleteProject(id: string): Promise<void> {
    this.projects.delete(id);
    // Also clean up related data
    for (const [sceneId, scene] of this.scenes.entries()) {
      if (scene.projectId === id) {
        this.scenes.delete(sceneId);
      }
    }
    for (const [gagId, gag] of this.gags.entries()) {
      if (gag.projectId === id) {
        this.gags.delete(gagId);
      }
    }
  }

  // Scene methods
  async getScene(id: string): Promise<Scene | undefined> {
    return this.scenes.get(id);
  }

  async getScenesByProject(projectId: string): Promise<Scene[]> {
    return Array.from(this.scenes.values())
      .filter(scene => scene.projectId === projectId)
      .sort((a, b) => {
        const aNum = parseFloat(a.number.replace(/[^0-9.]/g, ''));
        const bNum = parseFloat(b.number.replace(/[^0-9.]/g, ''));
        return aNum - bNum;
      });
  }

  async createScene(insertScene: InsertScene): Promise<Scene> {
    const id = randomUUID();
    const scene: Scene = { 
      ...insertScene, 
      id, 
      shootDate: insertScene.shootDate ?? null,
      unit: insertScene.unit ?? null,
      location: insertScene.location ?? null,
      pages: insertScene.pages ?? null,
      notes: insertScene.notes ?? null,
      scriptExcerpt: insertScene.scriptExcerpt ?? null,
      confidence: insertScene.confidence ?? "high",
      readiness: insertScene.readiness ?? "not_started",
      createdAt: new Date() 
    };
    this.scenes.set(id, scene);
    return scene;
  }

  async updateScene(id: string, updates: Partial<Scene>): Promise<Scene | undefined> {
    const scene = this.scenes.get(id);
    if (!scene) return undefined;
    
    const updatedScene = { ...scene, ...updates };
    this.scenes.set(id, updatedScene);
    return updatedScene;
  }

  async deleteScene(id: string): Promise<void> {
    this.scenes.delete(id);
  }

  // Gag methods
  async getGag(id: string): Promise<Gag | undefined> {
    return this.gags.get(id);
  }

  async getGagsByScene(sceneId: string): Promise<Gag[]> {
    return Array.from(this.gags.values()).filter(gag => gag.sceneId === sceneId);
  }

  async getGagsByProject(projectId: string): Promise<Gag[]> {
    return Array.from(this.gags.values()).filter(gag => gag.projectId === projectId);
  }

  async createGag(insertGag: InsertGag): Promise<Gag> {
    const id = randomUUID();
    const gag: Gag = { 
      ...insertGag, 
      id, 
      status: insertGag.status ?? "not_started",
      testDate: insertGag.testDate ?? null,
      packList: insertGag.packList ?? null,
      nextMilestone: insertGag.nextMilestone ?? null,
      blockerReason: insertGag.blockerReason ?? null,
      materialsInHand: insertGag.materialsInHand ?? false,
      buildDone: insertGag.buildDone ?? false,
      testPassed: insertGag.testPassed ?? false,
      safetyDone: insertGag.safetyDone ?? false,
      packedStaged: insertGag.packedStaged ?? false,
      createdAt: new Date() 
    };
    this.gags.set(id, gag);
    return gag;
  }

  async updateGag(id: string, updates: Partial<Gag>): Promise<Gag | undefined> {
    const gag = this.gags.get(id);
    if (!gag) return undefined;
    
    const updatedGag = { ...gag, ...updates };
    this.gags.set(id, updatedGag);
    return updatedGag;
  }

  // Task methods
  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async getTasksByGag(gagId: string): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.gagId === gagId);
  }

  async getTasksByUser(userId: string): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.assignedTo === userId);
  }

  async getTasksByProject(projectId: string): Promise<Task[]> {
    const gags = await this.getGagsByProject(projectId);
    const gagIds = gags.map(gag => gag.id);
    return Array.from(this.tasks.values()).filter(task => gagIds.includes(task.gagId));
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = randomUUID();
    const task: Task = { 
      ...insertTask, 
      id, 
      status: insertTask.status ?? "not_started",
      dueDate: insertTask.dueDate ?? null,
      blockerReason: insertTask.blockerReason ?? null,
      assignedTo: insertTask.assignedTo ?? null,
      createdAt: new Date() 
    };
    this.tasks.set(id, task);
    return task;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    
    const updatedTask = { ...task, ...updates };
    this.tasks.set(id, updatedTask);
    return updatedTask;
  }

  // Thread methods
  async getThreadsByGag(gagId: string): Promise<Thread[]> {
    return Array.from(this.threads.values()).filter(thread => thread.gagId === gagId);
  }

  async createThread(insertThread: InsertThread): Promise<Thread> {
    const id = randomUUID();
    const thread: Thread = { 
      ...insertThread, 
      id, 
      isPinned: insertThread.isPinned ?? false,
      isDecision: insertThread.isDecision ?? false,
      createdAt: new Date() 
    };
    this.threads.set(id, thread);
    return thread;
  }

  async updateThread(id: string, updates: Partial<Thread>): Promise<Thread | undefined> {
    const thread = this.threads.get(id);
    if (!thread) return undefined;
    
    const updatedThread = { ...thread, ...updates };
    this.threads.set(id, updatedThread);
    return updatedThread;
  }

  // Media methods
  async getMediaByGag(gagId: string): Promise<Media[]> {
    return Array.from(this.media.values()).filter(media => media.gagId === gagId);
  }

  async createMedia(insertMedia: InsertMedia): Promise<Media> {
    const id = randomUUID();
    const media: Media = { 
      ...insertMedia, 
      id, 
      caption: insertMedia.caption ?? null,
      createdAt: new Date() 
    };
    this.media.set(id, media);
    return media;
  }

  // Import Version methods
  async getImportVersionsByProject(projectId: string): Promise<ImportVersion[]> {
    return Array.from(this.importVersions.values())
      .filter(version => version.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createImportVersion(insertVersion: InsertImportVersion): Promise<ImportVersion> {
    const id = randomUUID();
    const version: ImportVersion = { 
      ...insertVersion, 
      id, 
      notes: insertVersion.notes ?? null,
      changesSummary: insertVersion.changesSummary ?? null,
      createdAt: new Date() 
    };
    this.importVersions.set(id, version);
    return version;
  }

  // Change methods
  async getChangesByImportVersion(versionId: string): Promise<Change[]> {
    return Array.from(this.changes.values()).filter(change => change.importVersionId === versionId);
  }

  async getUnacknowledgedChanges(userId: string): Promise<Change[]> {
    return Array.from(this.changes.values())
      .filter(change => !change.acknowledgedBy.includes(userId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createChange(insertChange: InsertChange): Promise<Change> {
    const id = randomUUID();
    const change: Change = { ...insertChange, id, createdAt: new Date() };
    this.changes.set(id, change);
    return change;
  }

  async acknowledgeChange(changeId: string, userId: string): Promise<void> {
    const change = this.changes.get(changeId);
    if (change && !change.acknowledgedBy.includes(userId)) {
      change.acknowledgedBy.push(userId);
      this.changes.set(changeId, change);
    }
  }

  // Script Version methods
  async getScriptVersionsByProject(projectId: string): Promise<ScriptVersion[]> {
    return Array.from(this.scriptVersions.values())
      .filter(version => version.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createScriptVersion(insertVersion: InsertScriptVersion): Promise<ScriptVersion> {
    const id = randomUUID();
    const version: ScriptVersion = { ...insertVersion, id, createdAt: new Date() };
    this.scriptVersions.set(id, version);
    return version;
  }

  // Parsed Scene methods
  async getParsedScenesByVersion(versionId: string): Promise<ParsedScene[]> {
    return Array.from(this.parsedScenes.values())
      .filter(scene => scene.scriptVersionId === versionId)
      .sort((a, b) => a.sceneNumber.localeCompare(b.sceneNumber));
  }

  async createParsedScene(insertScene: InsertParsedScene): Promise<ParsedScene> {
    const id = randomUUID();
    const scene: ParsedScene = { ...insertScene, id, createdAt: new Date() };
    this.parsedScenes.set(id, scene);
    return scene;
  }

  async updateParsedScene(id: string, updates: Partial<ParsedScene>): Promise<ParsedScene | undefined> {
    const scene = this.parsedScenes.get(id);
    if (!scene) return undefined;
    
    const updatedScene = { ...scene, ...updates };
    this.parsedScenes.set(id, updatedScene);
    return updatedScene;
  }

  // Field Mapping methods
  async getFieldMapping(projectId: string, fileType: string): Promise<FieldMapping | undefined> {
    return Array.from(this.fieldMappings.values())
      .find(mapping => mapping.projectId === projectId && mapping.fileType === fileType);
  }

  async createOrUpdateFieldMapping(insertMapping: InsertFieldMapping): Promise<FieldMapping> {
    const existing = await this.getFieldMapping(insertMapping.projectId, insertMapping.fileType);
    
    if (existing) {
      const updated: FieldMapping = {
        ...existing,
        ...insertMapping,
        updatedAt: new Date(),
      };
      this.fieldMappings.set(existing.id, updated);
      return updated;
    } else {
      const id = randomUUID();
      const mapping: FieldMapping = {
        ...insertMapping,
        id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.fieldMappings.set(id, mapping);
      return mapping;
    }
  }

  // Schedule Change methods
  async getScheduleChangesByVersion(versionId: string): Promise<ScheduleChange[]> {
    return Array.from(this.scheduleChanges.values())
      .filter(change => change.importVersionId === versionId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getUnacknowledgedScheduleChanges(userId: string): Promise<ScheduleChange[]> {
    return Array.from(this.scheduleChanges.values())
      .filter(change => {
        const acknowledged = change.acknowledged as Record<string, string>;
        return change.published && !acknowledged[userId];
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createScheduleChange(insertChange: InsertScheduleChange): Promise<ScheduleChange> {
    const id = randomUUID();
    const change: ScheduleChange = {
      ...insertChange,
      id,
      createdAt: new Date(),
    };
    this.scheduleChanges.set(id, change);
    return change;
  }

  async acknowledgeScheduleChange(changeId: string, userId: string): Promise<ScheduleChange | undefined> {
    const change = this.scheduleChanges.get(changeId);
    if (!change) return undefined;

    const acknowledged = change.acknowledged as Record<string, string>;
    acknowledged[userId] = new Date().toISOString();

    const updated = { ...change, acknowledged };
    this.scheduleChanges.set(changeId, updated);
    return updated;
  }

  async publishScheduleChanges(versionId: string): Promise<void> {
    const changes = await this.getScheduleChangesByVersion(versionId);
    
    for (const change of changes) {
      const updated = { ...change, published: true };
      this.scheduleChanges.set(change.id, updated);
    }
  }

  // Canonical Scenes methods
  async getCanonicalScenesByProject(projectId: string): Promise<CanonicalScene[]> {
    return Array.from(this.canonicalScenes.values())
      .filter(scene => scene.projectId === projectId)
      .sort((a, b) => {
        // Sort by scene number, handling alphanumeric (27, 27A, 28)
        const aNum = parseInt(a.sceneNumber);
        const bNum = parseInt(b.sceneNumber);
        if (aNum !== bNum) return aNum - bNum;
        return a.sceneNumber.localeCompare(b.sceneNumber);
      });
  }

  async createCanonicalScene(insertScene: InsertCanonicalScene): Promise<CanonicalScene> {
    const id = randomUUID();
    const scene: CanonicalScene = {
      ...insertScene,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.canonicalScenes.set(id, scene);
    return scene;
  }

  async updateCanonicalScene(id: string, updates: Partial<CanonicalScene>): Promise<CanonicalScene | undefined> {
    const existing = this.canonicalScenes.get(id);
    if (!existing) return undefined;

    const updated = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.canonicalScenes.set(id, updated);
    return updated;
  }

  // Mapping Profiles methods
  async getMappingProfilesByProject(projectId: string, sourceType?: string): Promise<MappingProfile[]> {
    return Array.from(this.mappingProfiles.values())
      .filter(profile => {
        if (profile.projectId !== projectId) return false;
        if (sourceType && profile.sourceType !== sourceType) return false;
        return true;
      })
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getDefaultMappingProfile(projectId: string, sourceType: string): Promise<MappingProfile | undefined> {
    return Array.from(this.mappingProfiles.values())
      .find(profile => 
        profile.projectId === projectId && 
        profile.sourceType === sourceType && 
        profile.isDefault
      );
  }

  async createMappingProfile(insertProfile: InsertMappingProfile): Promise<MappingProfile> {
    const id = randomUUID();
    const profile: MappingProfile = {
      ...insertProfile,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.mappingProfiles.set(id, profile);
    return profile;
  }

  async updateMappingProfile(id: string, updates: Partial<MappingProfile>): Promise<MappingProfile | undefined> {
    const existing = this.mappingProfiles.get(id);
    if (!existing) return undefined;

    const updated = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.mappingProfiles.set(id, updated);
    return updated;
  }

  async setDefaultMappingProfile(projectId: string, sourceType: string, profileId: string): Promise<void> {
    // Clear existing default for this project/sourceType
    for (const profile of this.mappingProfiles.values()) {
      if (profile.projectId === projectId && profile.sourceType === sourceType && profile.isDefault) {
        const updated = { ...profile, isDefault: false, updatedAt: new Date() };
        this.mappingProfiles.set(profile.id, updated);
      }
    }
    
    // Set new default
    const profile = this.mappingProfiles.get(profileId);
    if (profile) {
      const updated = { ...profile, isDefault: true, updatedAt: new Date() };
      this.mappingProfiles.set(profileId, updated);
    }
  }
}

import { DrizzleStorage } from './drizzleStorage';

// Use production database storage
export const storage = new DrizzleStorage();

// Keep MemStorage for fallback during development
export const memStorage = new MemStorage();