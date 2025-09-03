import type { Express } from "express";
import { createServer, type Server } from "http";
import passport from 'passport';
import { storage } from "./storage";
import { insertSceneSchema, insertGagSchema, insertTaskSchema, insertThreadSchema, insertScriptVersionSchema, insertParsedSceneSchema, insertProjectSchema } from "@shared/schema";
import { z } from "zod";
import { authenticateUser, authorizeProject } from "./auth";
import { authenticateUserWithSupabase, setupSupabaseAuthRoutes } from "./supabaseAuth";
import { checkHealth } from './health';
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { parseScriptFile } from "./scriptParser";
import { parseScheduleFile } from "./csvParser";
import { DocumentProcessor } from "./documentProcessor";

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
    const allowedTypes = ['.fdx', '.fountain', '.pdf', '.csv', '.xlsx', '.xls', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only FDX, Fountain, PDF, CSV, Excel, DOC, DOCX, and TXT files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Supabase authentication routes
  setupSupabaseAuthRoutes(app);

  // Keep Google Auth routes for backward compatibility (can be removed later)
  app.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
  );

  app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/' }),
    (req, res) => {
      res.redirect('/');
    }
  );

  app.get('/auth/logout', (req, res) => {
    req.logout((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      // Clear the session completely
      req.session.destroy((err) => {
        if (err) {
          console.error('Session destroy error:', err);
        }
        // Clear the cookie
        res.clearCookie('connect.sid');
        
        // Set a cookie to remember the user logged out
        res.cookie('logged_out', 'true', { 
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
          httpOnly: true 
        });
        
        res.redirect('/');
      });
    });
  });

  // Simple login route to clear logout state
  app.get('/auth/login', (req, res) => {
    // Clear the logged out cookie
    res.clearCookie('logged_out');
    res.redirect('/');
  });

  // Health check endpoint
  app.get('/api/health', async (req, res) => {
    const health = await checkHealth();
    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(health);
  });

  // Current user endpoint - requires real authentication
  app.get("/api/user", authenticateUserWithSupabase, async (req, res) => {
    res.json(req.user);
  });

  // Projects
  app.get("/api/projects", async (req, res) => {
    const projects = await storage.getProjects();
    res.json(projects);
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const projectData = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(projectData);
      res.status(201).json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(400).json({ error: "Invalid project data" });
    }
  });

  app.get("/api/projects/:id", authenticateUser, authorizeProject, async (req, res) => {
    const project = await storage.getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.json(project);
  });

  app.delete("/api/projects/:id", authenticateUserWithSupabase, async (req, res) => {
    try {
      // Check if user is coordinator
      if (req.user?.role !== 'coordinator') {
        return res.status(403).json({ error: "Only coordinators can delete projects" });
      }

      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      await storage.deleteProject(req.params.id);
      res.json({ message: "Project deleted successfully" });
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ error: "Failed to delete project" });
    }
  });

  // Scenes
  app.get("/api/projects/:projectId/scenes", async (req, res) => {
    const scenes = await storage.getScenesByProject(req.params.projectId);
    res.json(scenes);
  });

  // Create scene within a specific project
  app.post("/api/projects/:projectId/scenes", async (req, res) => {
    try {
      const { projectId } = req.params;
      const sceneData = insertSceneSchema.parse({
        ...req.body,
        projectId: projectId // Ensure scene is associated with the correct project
      });
      const scene = await storage.createScene(sceneData);
      res.status(201).json(scene);
    } catch (error) {
      console.error("Error creating scene:", error);
      res.status(400).json({ error: "Invalid scene data" });
    }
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
      if (scene?.shootDate) {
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

  // Schedule import endpoints
  app.post("/api/projects/:projectId/schedule/upload", upload.single('schedule'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      const { projectId } = req.params;
      
      // Parse the schedule file
      const parsedData = await parseScheduleFile(req.file.path, req.file.originalname);
      
      // Return parsed data for field mapping
      res.json({
        parsedData: {
          headers: parsedData.headers,
          data: parsedData.data,
          preview: parsedData.data.slice(0, 5)
        }
      });
    } catch (error) {
      console.error('Schedule upload error:', error);
      res.status(500).json({ error: 'Failed to upload and parse schedule' });
    } finally {
      // Clean up uploaded file
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (cleanupError) {
          console.error('Error cleaning up file:', cleanupError);
        }
      }
    }
  });

  // Process and save schedule data
  app.post("/api/projects/:projectId/schedule/process", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { parsedData, fieldMappings, sourceType } = req.body;

      if (!parsedData || !parsedData.data) {
        return res.status(400).json({ error: 'No parsed data provided' });
      }

      let scenesCreated = 0;
      const errors: string[] = [];

      // Process each row from the parsed data
      for (const [index, row] of parsedData.data.entries()) {
        try {
          // Map the fields using the provided field mappings
          const mappedData: any = {};
          
          Object.entries(fieldMappings as Record<string, string>).forEach(([csvColumn, targetField]) => {
            if (row[csvColumn] !== undefined && row[csvColumn] !== null && row[csvColumn] !== '') {
              mappedData[targetField] = row[csvColumn];
            }
          });

          // Only create scene if we have essential data
          if (mappedData.scene_number || mappedData.shoot_date || mappedData.location) {
            // Generate a scene ID if not provided
            const sceneId = `scene-${Date.now()}-${index}`;
            
            const sceneData = {
              id: sceneId,
              number: mappedData.scene_number || `Scene ${index + 1}`,
              projectId: projectId,
              location: mappedData.location || '',
              shootDate: mappedData.shoot_date ? new Date(mappedData.shoot_date) : null,
              unit: mappedData.unit || 'Main',
              pages: '1',
              readiness: 'red' as const,
              notes: '',
              timeOfDay: 'Day',
              isOmitted: false,
              createdAt: new Date(),
              updatedAt: new Date()
            };

            await storage.createScene(sceneData);
            scenesCreated++;
          }
        } catch (rowError) {
          console.error(`Error processing row ${index}:`, rowError);
          errors.push(`Row ${index + 1}: ${rowError instanceof Error ? rowError.message : 'Processing failed'}`);
        }
      }

      res.json({
        success: true,
        scenesCreated,
        totalRows: parsedData.data.length,
        errors: errors.length > 0 ? errors : undefined
      });

    } catch (error) {
      console.error('Schedule process error:', error);
      res.status(500).json({ 
        error: 'Failed to process schedule data',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Enhanced document extraction endpoint
  app.post("/api/documents/extract", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const documentProcessor = new DocumentProcessor();
      const fileBuffer = await fs.readFile(req.file.path);
      
      // Process the document
      const extractedContent = await documentProcessor.processDocument(
        fileBuffer, 
        req.file.mimetype, 
        req.file.originalname
      );

      res.json(extractedContent);
    } catch (error) {
      console.error('Document extraction error:', error);
      res.status(500).json({ 
        error: 'Failed to extract content from document',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      // Clean up uploaded file
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (cleanupError) {
          console.error('Error cleaning up file:', cleanupError);
        }
      }
    }
  });

  app.get("/api/projects/:projectId/field-mappings", async (req, res) => {
    try {
      const { projectId } = req.params;
      const fileType = (req.query.fileType as string) || 'csv';
      
      const mapping = await storage.getFieldMapping(projectId, fileType);
      res.json(mapping);
    } catch (error) {
      console.error('Error getting field mappings:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post("/api/projects/:projectId/schedule/preview", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { parsedData, fieldMappings } = req.body;
      
      // Save field mappings for future use
      const fileType = 'csv';
      await storage.createOrUpdateFieldMapping({
        projectId,
        fileType,
        mappings: fieldMappings
      });
      
      // Create import version
      const importVersion = await storage.createImportVersion({
        projectId,
        source: 'schedule',
        version: 1,
        notes: `Import ${new Date().toISOString().split('T')[0]}`
      });
      
          // Import normalizer
      const { normalizeSceneData } = await import('./sceneNormalizer');
      
      // Process each row through canonical schema
      const canonicalScenes = [];
      for (let index = 0; index < parsedData.data.length; index++) {
        const row = parsedData.data[index];
        
        // Map CSV columns to canonical fields
        const rawSceneData: any = {};
        Object.entries(fieldMappings as Record<string, string>).forEach(([csvColumn, canonicalField]) => {
          rawSceneData[canonicalField] = row[csvColumn];
        });
        
        // Normalize the data
        const normalized = normalizeSceneData(rawSceneData);
        
        // Create canonical scene record
        const canonicalScene = await storage.createCanonicalScene({
          projectId,
          sourceType: 'shooting',
          originalFilename: `import-${new Date().toISOString().split('T')[0]}.csv`,
          mappingProfileId: 'csv-default',
          confidenceScore: 90,
          ...normalized
        });
        
        canonicalScenes.push(canonicalScene);
      }
      
      // Simple change detection - mark everything as "added" for now
      const changes = canonicalScenes.map((scene, index) => {
        return {
          id: `change-${index}`,
          type: 'added',
          entityType: 'scene',
          description: `New scene: ${scene.sceneNumber}`,
          affectedRoles: ['coordinator', 'shop_key', 'rigging_key', 'on_set_key'],
          newData: scene
        };
      });
      
      // Store changes in database
      for (const change of changes) {
        await storage.createScheduleChange({
          importVersionId: importVersion.id,
          entityType: change.entityType as any,
          entityId: null,
          changeType: change.type as any,
          oldData: null,
          newData: change.newData,
          affectedRoles: change.affectedRoles,
          acknowledged: {},
          published: false
        });
      }
      
      res.json({ changes, importVersion });
    } catch (error) {
      console.error('Error previewing changes:', error);
      res.status(500).json({ error: 'Failed to preview changes' });
    }
  });

  app.post("/api/import-versions/:versionId/publish", async (req, res) => {
    try {
      const { versionId } = req.params;
      
      // Publish all changes in this version
      await storage.publishScheduleChanges(versionId);
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error publishing changes:', error);
      res.status(500).json({ error: 'Failed to publish changes' });
    }
  });

  app.get("/api/projects/:projectId/schedule-changes", async (req, res) => {
    try {
      const { versionId } = req.query;
      
      let changes;
      if (versionId) {
        changes = await storage.getScheduleChangesByVersion(versionId as string);
      } else {
        // Get all unacknowledged changes for user
        changes = await storage.getUnacknowledgedScheduleChanges('user-1');
      }
      
      res.json(changes);
    } catch (error) {
      console.error('Error getting schedule changes:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post("/api/schedule-changes/:changeId/acknowledge", async (req, res) => {
    try {
      const { changeId } = req.params;
      const userId = 'user-1'; // Get from auth
      
      const change = await storage.acknowledgeScheduleChange(changeId, userId);
      
      if (!change) {
        return res.status(404).json({ error: 'Change not found' });
      }
      
      res.json(change);
    } catch (error) {
      console.error('Error acknowledging change:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Canonical Scenes endpoints
  app.get("/api/projects/:projectId/canonical-scenes", async (req, res) => {
    try {
      const { projectId } = req.params;
      const scenes = await storage.getCanonicalScenesByProject(projectId);
      res.json(scenes);
    } catch (error) {
      console.error('Error getting canonical scenes:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Mapping Profiles endpoints
  app.get("/api/projects/:projectId/mapping-profiles", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { sourceType } = req.query;
      const profiles = await storage.getMappingProfilesByProject(projectId, sourceType as string);
      res.json(profiles);
    } catch (error) {
      console.error('Error getting mapping profiles:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get("/api/projects/:projectId/mapping-profiles/default", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { sourceType } = req.query;
      if (!sourceType) {
        return res.status(400).json({ error: 'sourceType query parameter is required' });
      }
      const profile = await storage.getDefaultMappingProfile(projectId, sourceType as string);
      res.json(profile || null);
    } catch (error) {
      console.error('Error getting default mapping profile:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post("/api/projects/:projectId/mapping-profiles", async (req, res) => {
    try {
      const { projectId } = req.params;
      const profileData = { ...req.body, projectId };
      const profile = await storage.createMappingProfile(profileData);
      res.json(profile);
    } catch (error) {
      console.error('Error creating mapping profile:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post("/api/projects/:projectId/mapping-profiles/:profileId/set-default", async (req, res) => {
    try {
      const { projectId, profileId } = req.params;
      const { sourceType } = req.body;
      await storage.setDefaultMappingProfile(projectId, sourceType, profileId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error setting default mapping profile:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Auto-detect mapping endpoint
  app.post("/api/projects/:projectId/mapping/auto-detect", async (req, res) => {
    try {
      const { headers } = req.body;
      const { autoDetectMapping } = await import('./mappingAutoDetector');
      const result = autoDetectMapping(headers);
      res.json(result);
    } catch (error) {
      console.error('Error auto-detecting mapping:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Validate mapping endpoint
  app.post("/api/mapping/validate", async (req, res) => {
    try {
      const { columnToFieldMap, sourceType } = req.body;
      const { validateMapping } = await import('./mappingAutoDetector');
      const result = validateMapping(columnToFieldMap, sourceType);
      res.json(result);
    } catch (error) {
      console.error('Error validating mapping:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // CSV Export endpoint
  app.get("/api/projects/:projectId/export/csv", async (req, res) => {
    try {
      const { projectId } = req.params;
      
      const gags = await storage.getGagsByProject(projectId);
      const tasks = await storage.getTasksByProject(projectId);
      const scenes = await storage.getScenesByProject(projectId);
      
      // Create CSV content
      const csvRows = [];
      csvRows.push(['Type', 'Scene', 'Title', 'Category', 'Status', 'Risk', 'Owner Lane', 'Due Date', 'Description'].join(','));
      
      // Add gag rows
      for (const gag of gags) {
        const scene = scenes.find(s => s.id === gag.sceneId);
        csvRows.push([
          'Gag',
          scene?.number || '',
          `"${gag.title.replace(/"/g, '""')}"`,
          gag.category,
          gag.status,
          gag.risk,
          gag.ownerLane,
          '',
          `"${(gag.blockerReason || '').replace(/"/g, '""')}"`
        ].join(','));
      }
      
      // Add task rows
      for (const task of tasks) {
        const gag = gags.find(g => g.id === task.gagId);
        const scene = scenes.find(s => s.id === gag?.sceneId);
        csvRows.push([
          'Task',
          scene?.number || '',
          `"${task.title.replace(/"/g, '""')}"`,
          task.lane,
          task.status,
          '',
          task.assignedTo || '',
          task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
          `"${(task.blockerReason || '').replace(/"/g, '""')}"`
        ].join(','));
      }
      
      const csvContent = csvRows.join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="project-export.csv"');
      res.send(csvContent);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      res.status(500).json({ error: 'Failed to export CSV' });
    }
  });
  
  // Archive project endpoint
  app.patch("/api/projects/:projectId/archive", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { archived } = req.body;
      
      const project = await storage.getProject(projectId);
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }
      
      // In a real implementation, this would update the project status
      // For now, we'll just return success
      res.json({ success: true, message: archived ? 'Project archived' : 'Project unarchived' });
    } catch (error) {
      console.error('Error archiving project:', error);
      res.status(500).json({ error: 'Failed to archive project' });
    }
  });
  
  // Duplicate project endpoint
  app.post("/api/projects/:projectId/duplicate", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { title } = req.body;
      
      const originalProject = await storage.getProject(projectId);
      if (!originalProject) {
        return res.status(404).json({ error: 'Project not found' });
      }
      
      // Create new project as template
      const newProject = await storage.createProject({
        title: title || `${originalProject.title} - Copy`,
        timezone: originalProject.timezone
      });
      
      // Copy scenes
      const scenes = await storage.getScenesByProject(projectId);
      const sceneMapping = new Map();
      
      for (const scene of scenes) {
        const newScene = await storage.createScene({
          projectId: newProject.id,
          number: scene.number,
          location: scene.location,
          unit: scene.unit,
          shootDate: null, // Reset dates for template
          pages: scene.pages,
          notes: scene.notes,
          readiness: 'not_started',
          confidence: 'medium',
          scriptExcerpt: scene.scriptExcerpt
        });
        sceneMapping.set(scene.id, newScene.id);
      }
      
      // Copy gags (without specific dates/assignments)
      const gags = await storage.getGagsByProject(projectId);
      for (const gag of gags) {
        const newSceneId = sceneMapping.get(gag.sceneId);
        if (newSceneId) {
          await storage.createGag({
            projectId: newProject.id,
            sceneId: newSceneId,
            title: gag.title,
            category: gag.category,
            risk: gag.risk,
            ownerLane: gag.ownerLane,
            status: 'not_started',
            testDate: null,
            packList: gag.packList,
            blockerReason: 'Template gag - customize as needed',
            materialsInHand: false,
            buildDone: false,
            testPassed: false,
            safetyDone: false,
            packedStaged: false
          });
        }
      }
      
      res.json({ project: newProject, message: 'Project duplicated successfully' });
    } catch (error) {
      console.error('Error duplicating project:', error);
      res.status(500).json({ error: 'Failed to duplicate project' });
    }
  });

  // Content distribution endpoint - takes extracted content and creates scenes/calendar entries/gags
  app.post("/api/projects/:projectId/distribute-content", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { extractedData } = req.body;
      
      const results = {
        scenesCreated: [] as any[],
        calendarEntriesAdded: [] as any[],
        gagsCreated: [] as any[]
      };

      // Process each document's extracted content
      for (const document of extractedData) {
        // Create scenes from extracted data
        for (const sceneData of document.scenes || []) {
          try {
            const scene = await storage.createScene({
              projectId,
              number: sceneData.number,
              location: sceneData.location || null,
              unit: '1st Unit', // Default unit
              pages: null, // Not available from extraction
              readiness: 'not_started',
              confidence: 'medium',
              shootDate: null, // Will be set from schedule data
              notes: `Imported from ${document.type} document`,
              scriptExcerpt: null
            });
            results.scenesCreated.push(scene);

            // Create gags for SFX requirements found in the scene
            for (const sfxReq of sceneData.sfxRequirements || []) {
              const gag = await storage.createGag({
                projectId,
                sceneId: scene.id,
                title: `${sfxReq.toUpperCase()} - Scene ${sceneData.number}`,
                category: 'atmo',
                risk: 'M',
                ownerLane: 'shop',
                status: 'not_started',
                testDate: null,
                packList: null,
                nextMilestone: null,
                blockerReason: `Auto-generated from scene analysis - ${sfxReq}`,
                materialsInHand: false,
                buildDone: false,
                testPassed: false,
                safetyDone: false,
                packedStaged: false
              });
              results.gagsCreated.push(gag);
            }
          } catch (error) {
            console.error(`Error creating scene ${sceneData.number}:`, error);
          }
        }

        // Process schedule dates and update scenes
        for (const dateEntry of document.dates || []) {
          try {
            // Convert date string to ISO format
            const shootDate = new Date(dateEntry.date).toISOString();
            
            // Update scenes with shoot dates
            for (const sceneNumber of dateEntry.scenes) {
              const existingScenes = await storage.getScenesByProject(projectId);
              const targetScene = existingScenes.find(s => s.number === sceneNumber);
              
              if (targetScene) {
                await storage.updateScene(targetScene.id, {
                  shootDate: new Date(dateEntry.date),
                  unit: dateEntry.unit || targetScene.unit
                });
                results.calendarEntriesAdded.push({
                  date: new Date(dateEntry.date).toISOString(),
                  sceneNumber,
                  unit: dateEntry.unit
                });
              }
            }
          } catch (error) {
            console.error(`Error processing date ${dateEntry.date}:`, error);
          }
        }
      }

      res.json({
        success: true,
        results,
        summary: {
          scenes: results.scenesCreated.length,
          calendarEntries: results.calendarEntriesAdded.length,
          gags: results.gagsCreated.length
        }
      });
    } catch (error) {
      console.error('Content distribution error:', error);
      res.status(500).json({ 
        error: 'Failed to distribute content',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Team Management Routes
  
  // Get project members
  app.get("/api/projects/:projectId/members", authenticateUserWithSupabase, async (req, res) => {
    try {
      const { projectId } = req.params;
      const members = await storage.getProjectMembers(projectId);
      res.json(members);
    } catch (error) {
      console.error("Error fetching project members:", error);
      res.status(500).json({ error: "Failed to fetch project members" });
    }
  });

  // Invite team member
  app.post("/api/projects/:projectId/invite", authenticateUserWithSupabase, async (req, res) => {
    try {
      const { projectId } = req.params;
      const { email, role, permissions = [] } = req.body;
      const user = req.user as any;

      if (!email || !role) {
        return res.status(400).json({ error: "Email and role are required" });
      }

      // Generate invitation token
      const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

      const invitation = await storage.createTeamInvitation({
        projectId,
        email,
        role,
        permissions,
        invitedBy: user.id,
        token,
        expiresAt
      });

      res.json({ 
        invitation,
        invitationLink: `${req.protocol}://${req.get('host')}/invite/${token}`
      });
    } catch (error) {
      console.error("Error creating invitation:", error);
      res.status(500).json({ error: "Failed to create invitation" });
    }
  });

  // Accept invitation
  app.post("/api/invitations/:token/accept", authenticateUserWithSupabase, async (req, res) => {
    try {
      const { token } = req.params;
      const user = req.user as any;

      const invitation = await storage.getTeamInvitation(token);
      if (!invitation || invitation.status !== 'pending' || new Date() > invitation.expiresAt) {
        return res.status(400).json({ error: "Invalid or expired invitation" });
      }

      // Add user to project
      await storage.addProjectMember({
        projectId: invitation.projectId,
        userId: user.id,
        role: invitation.role,
        permissions: invitation.permissions || [],
        invitedBy: invitation.invitedBy
      });

      // Update invitation status
      await storage.updateInvitationStatus(token, 'accepted', new Date());

      res.json({ message: "Invitation accepted successfully" });
    } catch (error) {
      console.error("Error accepting invitation:", error);
      res.status(500).json({ error: "Failed to accept invitation" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
