import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSceneSchema, insertGagSchema, insertTaskSchema, insertThreadSchema, insertScriptVersionSchema, insertParsedSceneSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { parseScriptFile } from "./scriptParser";

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, cb) => {
      const uploadDir = path.join(process.cwd(), 'uploads');
      try {
        await fs.mkdir(uploadDir, { recursive: true });
      } catch (err) {
        // Directory might already exist
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    },
  }),
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.fdx', '.fountain', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only FDX, Fountain, and PDF files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Current user endpoint (simulated for MVP)
  app.get("/api/user", async (req, res) => {
    const user = await storage.getUser("user-1");
    res.json(user);
  });

  // Projects
  app.get("/api/projects", async (req, res) => {
    const projects = await storage.getProjects();
    res.json(projects);
  });

  app.get("/api/projects/:id", async (req, res) => {
    const project = await storage.getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.json(project);
  });

  // Scenes
  app.get("/api/projects/:projectId/scenes", async (req, res) => {
    const scenes = await storage.getScenesByProject(req.params.projectId);
    res.json(scenes);
  });

  app.get("/api/scenes/:id", async (req, res) => {
    const scene = await storage.getScene(req.params.id);
    if (!scene) {
      return res.status(404).json({ error: "Scene not found" });
    }
    res.json(scene);
  });

  app.post("/api/scenes", async (req, res) => {
    try {
      const sceneData = insertSceneSchema.parse(req.body);
      const scene = await storage.createScene(sceneData);
      res.status(201).json(scene);
    } catch (error) {
      res.status(400).json({ error: "Invalid scene data" });
    }
  });

  app.patch("/api/scenes/:id", async (req, res) => {
    try {
      const updates = req.body;
      const scene = await storage.updateScene(req.params.id, updates);
      if (!scene) {
        return res.status(404).json({ error: "Scene not found" });
      }
      res.json(scene);
    } catch (error) {
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  // Gags
  app.get("/api/scenes/:sceneId/gags", async (req, res) => {
    const gags = await storage.getGagsByScene(req.params.sceneId);
    res.json(gags);
  });

  app.get("/api/projects/:projectId/gags", async (req, res) => {
    const gags = await storage.getGagsByProject(req.params.projectId);
    res.json(gags);
  });

  app.get("/api/gags/:id", async (req, res) => {
    const gag = await storage.getGag(req.params.id);
    if (!gag) {
      return res.status(404).json({ error: "Gag not found" });
    }
    res.json(gag);
  });

  app.post("/api/gags", async (req, res) => {
    try {
      const gagData = insertGagSchema.parse(req.body);
      const gag = await storage.createGag(gagData);
      res.status(201).json(gag);
    } catch (error) {
      res.status(400).json({ error: "Invalid gag data" });
    }
  });

  app.post("/api/projects/:projectId/gags", async (req, res) => {
    try {
      const gagData = insertGagSchema.parse(req.body);
      const gag = await storage.createGag(gagData);
      res.status(201).json(gag);
    } catch (error) {
      res.status(400).json({ error: "Invalid gag data" });
    }
  });

  app.patch("/api/gags/:id", async (req, res) => {
    try {
      const updates = req.body;
      const gag = await storage.updateGag(req.params.id, updates);
      if (!gag) {
        return res.status(404).json({ error: "Gag not found" });
      }
      res.json(gag);
    } catch (error) {
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  // Tasks
  app.get("/api/gags/:gagId/tasks", async (req, res) => {
    const tasks = await storage.getTasksByGag(req.params.gagId);
    res.json(tasks);
  });

  app.get("/api/users/:userId/tasks", async (req, res) => {
    const tasks = await storage.getTasksByUser(req.params.userId);
    res.json(tasks);
  });

  app.get("/api/projects/:projectId/tasks", async (req, res) => {
    const tasks = await storage.getTasksByProject(req.params.projectId);
    res.json(tasks);
  });

  app.post("/api/tasks", async (req, res) => {
    try {
      const taskData = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(taskData);
      res.status(201).json(task);
    } catch (error) {
      res.status(400).json({ error: "Invalid task data" });
    }
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    try {
      const updates = req.body;
      const task = await storage.updateTask(req.params.id, updates);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      res.json(task);
    } catch (error) {
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  // Threads
  app.get("/api/gags/:gagId/threads", async (req, res) => {
    const threads = await storage.getThreadsByGag(req.params.gagId);
    res.json(threads);
  });

  app.post("/api/threads", async (req, res) => {
    try {
      const threadData = insertThreadSchema.parse(req.body);
      const thread = await storage.createThread(threadData);
      res.status(201).json(thread);
    } catch (error) {
      res.status(400).json({ error: "Invalid thread data" });
    }
  });

  app.patch("/api/threads/:id", async (req, res) => {
    try {
      const updates = req.body;
      const thread = await storage.updateThread(req.params.id, updates);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      res.json(thread);
    } catch (error) {
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  // Media
  app.get("/api/gags/:gagId/media", async (req, res) => {
    const media = await storage.getMediaByGag(req.params.gagId);
    res.json(media);
  });

  // Changes and acknowledgments
  app.get("/api/users/:userId/changes/unacknowledged", async (req, res) => {
    const changes = await storage.getUnacknowledgedChanges(req.params.userId);
    res.json(changes);
  });

  app.post("/api/changes/:changeId/acknowledge", async (req, res) => {
    const { userId } = req.body;
    await storage.acknowledgeChange(req.params.changeId, userId);
    res.json({ success: true });
  });

  // Script upload and parsing
  app.post("/api/projects/:projectId/scripts/upload", upload.single('script'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      const { projectId } = req.params;
      const { version } = req.body;
      
      if (!version) {
        return res.status(400).json({ error: "Version is required" });
      }
      
      // Create script version
      const scriptVersionData = {
        projectId,
        version,
        filename: req.file.originalname,
        fileType: path.extname(req.file.originalname).toLowerCase().slice(1),
        filePath: req.file.path,
        parsedScenes: null,
      };
      
      const scriptVersion = await storage.createScriptVersion(scriptVersionData);
      
      // Parse the script file
      const parsedScenes = await parseScriptFile(req.file.path, req.file.originalname);
      
      // Store parsed scenes
      const createdScenes = [];
      for (const scene of parsedScenes) {
        const parsedScene = await storage.createParsedScene({
          ...scene,
          scriptVersionId: scriptVersion.id,
        });
        createdScenes.push(parsedScene);
      }
      
      res.json({
        scriptVersion,
        parsedScenes: createdScenes,
      });
    } catch (error) {
      console.error('Script upload error:', error);
      res.status(500).json({ error: 'Failed to upload and parse script' });
    }
  });
  
  app.get("/api/projects/:projectId/scripts", async (req, res) => {
    try {
      const scripts = await storage.getScriptVersionsByProject(req.params.projectId);
      res.json(scripts);
    } catch (error) {
      console.error('Error getting script versions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
  
  app.get("/api/scripts/:versionId/scenes", async (req, res) => {
    const scenes = await storage.getParsedScenesByVersion(req.params.versionId);
    res.json(scenes);
  });
  
  app.patch("/api/parsed-scenes/:id/match", async (req, res) => {
    try {
      const { matchedSceneId } = req.body;
      const updatedScene = await storage.updateParsedScene(req.params.id, {
        matchedSceneId,
      });
      
      if (!updatedScene) {
        return res.status(404).json({ error: "Parsed scene not found" });
      }
      
      // If matching to a scene, update the scene's script excerpt
      if (matchedSceneId) {
        await storage.updateScene(matchedSceneId, {
          scriptExcerpt: updatedScene.content,
        });
      }
      
      res.json(updatedScene);
    } catch (error) {
      res.status(400).json({ error: "Failed to match scene" });
    }
  });

  // Calendar data
  app.get("/api/projects/:projectId/calendar", async (req, res) => {
    const scenes = await storage.getScenesByProject(req.params.projectId);
    const gags = await storage.getGagsByProject(req.params.projectId);
    
    // Group by date for calendar display
    const calendarData = scenes.reduce((acc, scene) => {
      if (scene.shootDate) {
        const dateKey = scene.shootDate.toISOString().split('T')[0];
        if (!acc[dateKey]) {
          acc[dateKey] = { scenes: [], gags: [] };
        }
        acc[dateKey].scenes.push(scene);
        
        // Add gags for this scene
        const sceneGags = gags.filter(gag => gag.sceneId === scene.id);
        acc[dateKey].gags.push(...sceneGags);
      }
      return acc;
    }, {} as Record<string, { scenes: any[], gags: any[] }>);
    
    res.json(calendarData);
  });

  const httpServer = createServer(app);
  return httpServer;
}
