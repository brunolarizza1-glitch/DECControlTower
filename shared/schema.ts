import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, json, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(), // 'coordinator', 'shop_key', 'rigging_key', 'on_set_key'
  name: text("name").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  timezone: text("timezone").notNull().default("America/Los_Angeles"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const scenes = pgTable("scenes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  number: text("number").notNull(), // e.g., "27", "27A"
  shootDate: timestamp("shoot_date"),
  unit: text("unit"), // A, B, etc.
  location: text("location"),
  pages: text("pages"), // e.g., "2-3/8"
  notes: text("notes"),
  scriptExcerpt: text("script_excerpt"),
  confidence: text("confidence").default("high"), // high, medium, low
  readiness: text("readiness").default("not_started"), // blocked, in_progress, ready, not_started
  createdAt: timestamp("created_at").defaultNow(),
});

export const gags = pgTable("gags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  sceneId: varchar("scene_id").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(), // blood, debris, fire, atmo, water, rigging_mech, pyro
  risk: text("risk").notNull(), // L, M, H
  ownerLane: text("owner_lane").notNull(), // shop, rigging, on_set
  status: text("status").default("not_started"), // blocked, in_progress, ready, not_started, struck
  testDate: timestamp("test_date"),
  packList: text("pack_list"),
  nextMilestone: text("next_milestone"),
  blockerReason: text("blocker_reason"),
  
  // Checklist gates
  materialsInHand: boolean("materials_in_hand").default(false),
  buildDone: boolean("build_done").default(false),
  testPassed: boolean("test_passed").default(false),
  safetyDone: boolean("safety_done").default(false),
  packedStaged: boolean("packed_staged").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  gagId: varchar("gag_id").notNull(),
  title: text("title").notNull(),
  lane: text("lane").notNull(), // shop, rigging, on_set
  dueDate: timestamp("due_date"),
  status: text("status").default("not_started"), // blocked, in_progress, ready, not_started
  blockerReason: text("blocker_reason"),
  assignedTo: varchar("assigned_to"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const threads = pgTable("threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  gagId: varchar("gag_id").notNull(),
  message: text("message").notNull(),
  authorId: varchar("author_id").notNull(),
  isPinned: boolean("is_pinned").default(false),
  isDecision: boolean("is_decision").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const media = pgTable("media", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  gagId: varchar("gag_id").notNull(),
  filename: text("filename").notNull(),
  url: text("url").notNull(),
  type: text("type").notNull(), // image, video
  caption: text("caption"),
  uploaderId: varchar("uploader_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const importVersions = pgTable("import_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  source: text("source").notNull(), // schedule, script
  version: integer("version").notNull(),
  notes: text("notes"),
  changesSummary: json("changes_summary"), // array of changes
  createdAt: timestamp("created_at").defaultNow(),
});

export const changes = pgTable("changes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  importVersionId: varchar("import_version_id").notNull(),
  type: text("type").notNull(), // moved, added, cut
  entityType: text("entity_type").notNull(), // scene, gag
  entityId: varchar("entity_id"),
  description: text("description").notNull(),
  isPublished: boolean("is_published").default(false),
  acknowledgedBy: json("acknowledged_by").default("[]"), // array of user IDs
  createdAt: timestamp("created_at").defaultNow(),
});

export const scriptVersions = pgTable("script_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  version: text("version").notNull(), // v1, v2, etc.
  filename: text("filename").notNull(),
  fileType: text("file_type").notNull(), // fdx, fountain, pdf
  filePath: text("file_path").notNull(),
  parsedScenes: json("parsed_scenes"), // array of parsed scene objects
  createdAt: timestamp("created_at").defaultNow(),
});

export const parsedScenes = pgTable("parsed_scenes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scriptVersionId: varchar("script_version_id").notNull(),
  sceneNumber: text("scene_number").notNull(),
  sceneHeading: text("scene_heading").notNull(),
  timeOfDay: text("time_of_day"), // INT./EXT., DAY/NIGHT
  location: text("location"),
  content: text("content").notNull(),
  confidence: text("confidence").default("medium"), // high, medium, low
  matchedSceneId: varchar("matched_scene_id"), // Reference to scenes table
  createdAt: timestamp("created_at").defaultNow(),
});

// Team Management Tables
export const projectMembers = pgTable("project_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  userId: varchar("user_id").notNull(),
  role: text("role").notNull(), // 'coordinator', 'shop_key', 'rigging_key', 'on_set_key'
  permissions: json("permissions").default("[]"), // array of permission strings
  invitedBy: varchar("invited_by").notNull(),
  joinedAt: timestamp("joined_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const teamInvitations = pgTable("team_invitations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  email: text("email").notNull(),
  role: text("role").notNull(), // 'coordinator', 'shop_key', 'rigging_key', 'on_set_key'
  permissions: json("permissions").default("[]"), // array of permission strings
  invitedBy: varchar("invited_by").notNull(),
  token: varchar("token").notNull().unique(), // invitation token
  status: text("status").default("pending"), // pending, accepted, expired
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
});

export const insertSceneSchema = createInsertSchema(scenes).omit({
  id: true,
  createdAt: true,
});

export const insertGagSchema = createInsertSchema(gags).omit({
  id: true,
  createdAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
});

export const insertThreadSchema = createInsertSchema(threads).omit({
  id: true,
  createdAt: true,
});

export const insertMediaSchema = createInsertSchema(media).omit({
  id: true,
  createdAt: true,
});

export const insertImportVersionSchema = createInsertSchema(importVersions).omit({
  id: true,
  createdAt: true,
});

export const insertChangeSchema = createInsertSchema(changes).omit({
  id: true,
  createdAt: true,
});

export const insertScriptVersionSchema = createInsertSchema(scriptVersions).omit({
  id: true,
  createdAt: true,
});

export const insertParsedSceneSchema = createInsertSchema(parsedScenes).omit({
  id: true,
  createdAt: true,
});

export const insertProjectMemberSchema = createInsertSchema(projectMembers).omit({
  id: true,
  createdAt: true,
  joinedAt: true,
});

export const insertTeamInvitationSchema = createInsertSchema(teamInvitations).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;

export type Scene = typeof scenes.$inferSelect;
export type InsertScene = z.infer<typeof insertSceneSchema>;

export type Gag = typeof gags.$inferSelect;
export type InsertGag = z.infer<typeof insertGagSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type Thread = typeof threads.$inferSelect;
export type InsertThread = z.infer<typeof insertThreadSchema>;

export type Media = typeof media.$inferSelect;
export type InsertMedia = z.infer<typeof insertMediaSchema>;

export type ImportVersion = typeof importVersions.$inferSelect;
export type InsertImportVersion = z.infer<typeof insertImportVersionSchema>;

export type Change = typeof changes.$inferSelect;
export type InsertChange = z.infer<typeof insertChangeSchema>;

export type ScriptVersion = typeof scriptVersions.$inferSelect;
export type InsertScriptVersion = z.infer<typeof insertScriptVersionSchema>;

export type ParsedScene = typeof parsedScenes.$inferSelect;
export type InsertParsedScene = z.infer<typeof insertParsedSceneSchema>;

export type ProjectMember = typeof projectMembers.$inferSelect;
export type InsertProjectMember = z.infer<typeof insertProjectMemberSchema>;

export type TeamInvitation = typeof teamInvitations.$inferSelect;
export type InsertTeamInvitation = z.infer<typeof insertTeamInvitationSchema>;

// Field Mappings table
export const fieldMappings = pgTable('field_mappings', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id),
  fileType: text('file_type').notNull(), // 'csv' | 'xlsx'
  mappings: jsonb('mappings').notNull(), // Column name to field mappings
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Enhanced Changes table for schedule imports
export const scheduleChanges = pgTable('schedule_changes', {
  id: text('id').primaryKey(),
  importVersionId: text('import_version_id').notNull().references(() => importVersions.id),
  entityType: text('entity_type').notNull(), // 'scene' | 'gag'
  entityId: text('entity_id'), // null for new entities
  changeType: text('change_type').notNull(), // 'added' | 'moved' | 'cut' | 'modified'
  oldData: jsonb('old_data'), // Previous state
  newData: jsonb('new_data').notNull(), // New state
  affectedRoles: text('affected_roles').array().notNull(), // Roles that need to acknowledge
  acknowledged: jsonb('acknowledged').notNull().default('{}'), // { userId: timestamp }
  published: boolean('published').default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const insertFieldMappingSchema = createInsertSchema(fieldMappings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertScheduleChangeSchema = createInsertSchema(scheduleChanges).omit({
  id: true,
  createdAt: true,
});

// Field Mapping types
export type FieldMapping = typeof fieldMappings.$inferSelect;
export type InsertFieldMapping = z.infer<typeof insertFieldMappingSchema>;

// Schedule Change types
export type ScheduleChange = typeof scheduleChanges.$inferSelect;
export type InsertScheduleChange = z.infer<typeof insertScheduleChangeSchema>;

// Canonical Scene Schema - used by all imports
export const canonicalScenes = pgTable('canonical_scenes', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id),
  
  // Core scene fields
  sceneNumber: text('scene_number').notNull(), // supports letters like 27A
  sceneSlug: text('scene_slug'), // INT/EXT + Location + TOD
  unit: text('unit').notNull().default('Main'), // 'Main' by default if blank
  shootDate: text('shoot_date'), // YYYY-MM-DD, stored in project timezone
  shootStartTime: text('shoot_start_time'), // HH:MM, optional
  location: text('location'), // normalized location
  locationRaw: text('location_raw'), // original location input
  pagesDecimal: text('pages_decimal'), // decimal representation (0.375 for 3/8)
  pagesRaw: text('pages_raw'), // original pages string (3/8, 1 2/8, etc.)
  companyMove: boolean('company_move').default(false),
  banner: text('banner'), // e.g., 'DAY 3'
  isOmitted: boolean('is_omitted').default(false),
  notes: text('notes'),
  
  // Import metadata
  sourceType: text('source_type').notNull(), // 'script' | 'one_liner' | 'shooting'
  originalFilename: text('original_filename').notNull(),
  importedAt: timestamp('imported_at').notNull().defaultNow(),
  mappingProfileId: text('mapping_profile_id'),
  confidenceScore: integer('confidence_score').notNull().default(85), // 0-100
  
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const insertCanonicalSceneSchema = createInsertSchema(canonicalScenes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type CanonicalScene = typeof canonicalScenes.$inferSelect;
export type InsertCanonicalScene = z.infer<typeof insertCanonicalSceneSchema>;

// Mapping Profiles for import auto-detection and saving defaults
export const mappingProfiles = pgTable('mapping_profiles', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id),
  name: text('name').notNull(), // e.g., "One-Liner v2", "Shooting Schedule Default"
  sourceType: text('source_type').notNull(), // 'script' | 'one_liner' | 'shooting'
  columnToFieldMap: jsonb('column_to_field_map').notNull(), // { "SCN": "scene_number", "SLUG": "scene_slug" }
  dateFormat: text('date_format').default('YYYY-MM-DD'), // YYYY-MM-DD, MM/DD/YYYY, DD-MMM-YYYY
  timeFormat: text('time_format').default('HH:mm'), // HH:mm, h:mm A
  delimiterRules: jsonb('delimiter_rules').default('{"trim": true, "collapseSpaces": true, "convertSmartQuotes": true}'),
  isDefault: boolean('is_default').default(false), // One default per project/sourceType
  confidence: integer('confidence').default(0), // 0-100, calculated during auto-detection
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const insertMappingProfileSchema = createInsertSchema(mappingProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type MappingProfile = typeof mappingProfiles.$inferSelect;
export type InsertMappingProfile = z.infer<typeof insertMappingProfileSchema>;
