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
  type ParsedScene, type InsertParsedScene
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Projects
  getProject(id: string): Promise<Project | undefined>;
  getProjects(): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  
  // Scenes
  getScene(id: string): Promise<Scene | undefined>;
  getScenesByProject(projectId: string): Promise<Scene[]>;
  createScene(scene: InsertScene): Promise<Scene>;
  updateScene(id: string, updates: Partial<Scene>): Promise<Scene | undefined>;
  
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
      number: "27A",
      shootDate: new Date("2024-12-18"),
      unit: "A",
      location: "Warehouse Interior",
      pages: "2-3/8",
      notes: "",
      scriptExcerpt: "Hero enters the warehouse, glass breaks dramatically",
      confidence: "high",
      readiness: "in_progress",
      createdAt: new Date(),
    };

    const scene2: Scene = {
      id: "scene-2",
      projectId: "project-1",
      number: "15",
      shootDate: new Date("2024-12-19"),
      unit: "A",
      location: "Warehouse Interior",
      pages: "1-1/2",
      notes: "",
      scriptExcerpt: "Blood spray effect as character is hit",
      confidence: "high",
      readiness: "ready",
      createdAt: new Date(),
    };

    this.scenes.set(scene1.id, scene1);
    this.scenes.set(scene2.id, scene2);

    // Create some sample gags
    const gag1: Gag = {
      id: "gag-1",
      projectId: "project-1",
      sceneId: "scene-1",
      title: "Glass Break",
      category: "debris",
      risk: "M",
      ownerLane: "rigging",
      status: "blocked",
      testDate: new Date("2024-12-17"),
      packList: "Breakaway glass panels, safety equipment",
      nextMilestone: "Test execution",
      blockerReason: "Waiting for specialized glass supplier",
      materialsInHand: false,
      buildDone: true,
      testPassed: false,
      safetyDone: false,
      packedStaged: false,
      createdAt: new Date(),
    };

    const gag2: Gag = {
      id: "gag-2", 
      projectId: "project-1",
      sceneId: "scene-2",
      title: "Blood Spray",
      category: "blood",
      risk: "L",
      ownerLane: "shop",
      status: "ready",
      testDate: new Date("2024-12-17"),
      packList: "Blood bags, tubing, pump system",
      nextMilestone: "On-set execution",
      blockerReason: null,
      materialsInHand: true,
      buildDone: true,
      testPassed: true,
      safetyDone: true,
      packedStaged: true,
      createdAt: new Date(),
    };

    this.gags.set(gag1.id, gag1);
    this.gags.set(gag2.id, gag2);

    // Create sample tasks with role assignments and various statuses
    const tasks: Task[] = [
      {
        id: "task-1",
        gagId: "gag-1",
        title: "Source breakaway glass panels",
        description: "Order specialized sugar glass for warehouse sequence",
        assignedTo: "rigging-user",
        ownerLane: "rigging",
        status: "blocked",
        dueDate: new Date("2024-12-16"),
        blockerReason: "Supplier out of stock until Dec 20",
        priority: "high",
        createdAt: new Date(),
      },
      {
        id: "task-2", 
        gagId: "gag-1",
        title: "Install safety nets around glass break area",
        description: "Set up protective barriers for crew safety",
        assignedTo: "rigging-user",
        ownerLane: "rigging",
        status: "in_progress",
        dueDate: new Date("2024-12-17"),
        priority: "high",
        createdAt: new Date(),
      },
      {
        id: "task-3",
        gagId: "gag-2", 
        title: "Test blood pump pressure settings",
        description: "Calibrate pump for proper spray velocity",
        assignedTo: "shop-user",
        ownerLane: "shop",
        status: "ready",
        dueDate: new Date("2024-12-17"),
        priority: "medium",
        createdAt: new Date(),
      },
      {
        id: "task-4",
        gagId: "gag-2",
        title: "Mix blood formula to match hero's costume",
        description: "Create custom blood color for continuity",
        assignedTo: "shop-user", 
        ownerLane: "shop",
        status: "blocked",
        dueDate: new Date("2024-12-16"),
        blockerReason: "Waiting for costume fabric sample from wardrobe",
        priority: "medium",
        createdAt: new Date(),
      },
      {
        id: "task-5",
        gagId: "gag-1",
        title: "Reset glass panels after rehearsal",
        description: "Replace and reset breakaway elements",
        assignedTo: "on-set-user",
        ownerLane: "on_set", 
        status: "ready",
        dueDate: new Date("2024-12-18"),
        priority: "high",
        createdAt: new Date(),
      },
      {
        id: "task-6",
        gagId: "gag-2",
        title: "Set up blood hit on actor's mark",
        description: "Position tubing and trigger system",
        assignedTo: "on-set-user",
        ownerLane: "on_set",
        status: "blocked", 
        dueDate: new Date("2024-12-19"),
        blockerReason: "Actor not available for fitting until morning of shoot",
        priority: "high",
        createdAt: new Date(),
      }
    ];

    tasks.forEach(task => {
      this.tasks.set(task.id, task);
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id, createdAt: new Date() };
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
    const project: Project = { ...insertProject, id, createdAt: new Date() };
    this.projects.set(id, project);
    return project;
  }

  // Scene methods
  async getScene(id: string): Promise<Scene | undefined> {
    return this.scenes.get(id);
  }

  async getScenesByProject(projectId: string): Promise<Scene[]> {
    return Array.from(this.scenes.values()).filter(scene => scene.projectId === projectId);
  }

  async createScene(insertScene: InsertScene): Promise<Scene> {
    const id = randomUUID();
    const scene: Scene = { ...insertScene, id, createdAt: new Date() };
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

  // Gag methods
  async getGag(id: string): Promise<Gag | undefined> {
    return this.gags.get(id);
  }

  async getGagsByScene(sceneId: string): Promise<Gag[]> {
    return Array.from(this.gags.values()).filter(gag => gag.sceneId === sceneId);
  }

  async getGagsByProject(projectId: string): Promise<Gag[]> {
    const projectScenes = await this.getScenesByProject(projectId);
    const sceneIds = projectScenes.map(scene => scene.id);
    return Array.from(this.gags.values()).filter(gag => sceneIds.includes(gag.sceneId));
  }

  async createGag(insertGag: InsertGag): Promise<Gag> {
    const id = randomUUID();
    const gag: Gag = { ...insertGag, id, createdAt: new Date() };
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
    const projectGags = Array.from(this.gags.values()).filter(gag => gag.projectId === projectId);
    const gagIds = projectGags.map(gag => gag.id);
    return Array.from(this.tasks.values()).filter(task => gagIds.includes(task.gagId));
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = randomUUID();
    const task: Task = { ...insertTask, id, createdAt: new Date() };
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
    return Array.from(this.threads.values())
      .filter(thread => thread.gagId === gagId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async createThread(insertThread: InsertThread): Promise<Thread> {
    const id = randomUUID();
    const thread: Thread = { ...insertThread, id, createdAt: new Date() };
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
    return Array.from(this.media.values())
      .filter(media => media.gagId === gagId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createMedia(insertMedia: InsertMedia): Promise<Media> {
    const id = randomUUID();
    const media: Media = { ...insertMedia, id, createdAt: new Date() };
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
    const version: ImportVersion = { ...insertVersion, id, createdAt: new Date() };
    this.importVersions.set(id, version);
    return version;
  }

  // Change methods
  async getChangesByImportVersion(versionId: string): Promise<Change[]> {
    return Array.from(this.changes.values())
      .filter(change => change.importVersionId === versionId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getUnacknowledgedChanges(userId: string): Promise<Change[]> {
    return Array.from(this.changes.values())
      .filter(change => {
        const acknowledged = Array.isArray(change.acknowledgedBy) ? change.acknowledgedBy : [];
        return change.isPublished && !acknowledged.includes(userId);
      })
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
    if (!change) return;
    
    const acknowledged = Array.isArray(change.acknowledgedBy) ? change.acknowledgedBy : [];
    if (!acknowledged.includes(userId)) {
      acknowledged.push(userId);
      const updatedChange = { ...change, acknowledgedBy: acknowledged };
      this.changes.set(changeId, updatedChange);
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
}

export const storage = new MemStorage();
