import {
  pgTable,
  uuid,
  text,
  integer,
  smallint,
  timestamp,
  boolean,
  real,
  doublePrecision,
  jsonb,
  char,
  unique,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================================================
// 1) AWARENESS & DIMENSIONS
// ============================================================================

/**
 * awareness_model: Defines versions of awareness level taxonomies
 */
export const awarenessModel = pgTable('awareness_model', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  version: integer('version').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * awareness_level: Individual levels within an awareness model (A0, A1, etc.)
 */
export const awarenessLevel = pgTable('awareness_level', {
  id: uuid('id').primaryKey().defaultRandom(),
  modelId: uuid('model_id').notNull().references(() => awarenessModel.id, { onDelete: 'cascade' }),
  code: smallint('code').notNull(), // 0..N, model-local
  key: text('key').notNull(), // 'A0', 'A1', etc.
  label: text('label').notNull(), // 'unaware', 'aware', etc.
  ordinal: smallint('ordinal').notNull(), // for ordering
}, (table) => ({
  uniqueModelCode: unique().on(table.modelId, table.code),
}));

/**
 * platform: Video/content platforms (YouTube shorts, TikTok, etc.)
 */
export const platform = pgTable('platform', {
  id: smallint('id').primaryKey(),
  key: text('key').notNull().unique(), // 'yt_short', 'tiktok', 'reel', 'x', 'deck'
});

/**
 * aspect_ratio: Video aspect ratios
 */
export const aspectRatio = pgTable('aspect_ratio', {
  id: smallint('id').primaryKey(),
  key: text('key').notNull().unique(), // '9_16', '16_9', '1_1'
  width: integer('width').notNull(),
  height: integer('height').notNull(),
});

/**
 * preset: Visual style presets (napkin sketch, systems blueprint, etc.)
 */
export const preset = pgTable('preset', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: text('key').notNull().unique(), // 'napkin_sketch', 'systems_blueprint', etc.
  version: integer('version').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(), // 'whiteboard', 'ui_demo', etc.
  defaultAspectId: smallint('default_aspect_id').references(() => aspectRatio.id),
  engineTarget: text('engine_target').notNull(), // 'motioncanvas', 'pika', 'runway', etc.
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

// ============================================================================
// 2) CLIPS AND STRUCTURAL HIERARCHY
// ============================================================================

/**
 * clip: Top-level video/visual content unit
 */
export const clip = pgTable('clip', {
  id: uuid('id').primaryKey().defaultRandom(),
  sourceType: smallint('source_type').notNull(), // 0=external, 1=generated
  externalUrl: text('external_url'),
  ownerProjectId: uuid('owner_project_id').notNull(),
  presetId: uuid('preset_id').notNull().references(() => preset.id),
  platformId: smallint('platform_id').notNull().references(() => platform.id),
  aspectId: smallint('aspect_id').notNull().references(() => aspectRatio.id),
  awarenessModelId: uuid('awareness_model_id').notNull().references(() => awarenessModel.id),
  audienceAwarenessCode: smallint('audience_awareness_code').notNull(), // starting level
  targetAwarenessCode: smallint('target_awareness_code').notNull(), // intended target level
  durationS: real('duration_s').notNull(),
  languageCode: char('language_code', { length: 5 }).notNull(), // 'en-US', etc.
  isReference: boolean('is_reference').notNull().default(false), // curated best-in-class
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uniqueExternalUrl: unique().on(table.sourceType, table.externalUrl),
}));

/**
 * scene: Subsections within a clip (hook, setup, mechanism, CTA, etc.)
 */
export const scene = pgTable('scene', {
  id: uuid('id').primaryKey().defaultRandom(),
  clipId: uuid('clip_id').notNull().references(() => clip.id, { onDelete: 'cascade' }),
  indexInClip: smallint('index_in_clip').notNull(), // 0..N-1
  startS: real('start_s').notNull(),
  endS: real('end_s').notNull(),
  role: smallint('role').notNull(), // 0=hook, 1=setup, 2=mechanism, 3=cta, 4=other
  title: text('title').notNull(), // short scene label
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uniqueClipIndex: unique().on(table.clipId, table.indexInClip),
}));

/**
 * text_segment: Transcript segments within scenes
 */
export const textSegment = pgTable('text_segment', {
  id: uuid('id').primaryKey().defaultRandom(),
  sceneId: uuid('scene_id').notNull().references(() => scene.id, { onDelete: 'cascade' }),
  indexInScene: smallint('index_in_scene').notNull(),
  startS: real('start_s').notNull(),
  endS: real('end_s').notNull(),
  speakerRole: smallint('speaker_role').notNull(), // 0=voiceover, 1=on_screen, 2=other
  text: text('text').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uniqueSceneIndex: unique().on(table.sceneId, table.indexInScene),
}));

// ============================================================================
// 3) LABELS, METRICS, FEATURES
// ============================================================================

/**
 * clip_label: Tags and labels for clips (quality_tag, banger, test_only, etc.)
 */
export const clipLabel = pgTable('clip_label', {
  id: uuid('id').primaryKey().defaultRandom(),
  clipId: uuid('clip_id').notNull().references(() => clip.id, { onDelete: 'cascade' }),
  key: text('key').notNull(), // 'quality_tag', 'banger', 'test_only', etc.
  value: text('value'),
  source: smallint('source').notNull(), // 0=human, 1=agent
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * clip_metric: Performance metrics for clips
 */
export const clipMetric = pgTable('clip_metric', {
  id: uuid('id').primaryKey().defaultRandom(),
  clipId: uuid('clip_id').notNull().references(() => clip.id, { onDelete: 'cascade' }),
  key: text('key').notNull(), // 'view_through_rate', 'avg_watch_pct', etc.
  valueNum: doublePrecision('value_num'),
  valueStr: text('value_str'),
  source: smallint('source').notNull(), // 0=platform_import, 1=agent_estimate
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * scene_feature: Computed features for scenes (cuts, text density, motion, etc.)
 */
export const sceneFeature = pgTable('scene_feature', {
  id: uuid('id').primaryKey().defaultRandom(),
  sceneId: uuid('scene_id').notNull().references(() => scene.id, { onDelete: 'cascade' }),
  featureKey: text('feature_key').notNull(), // 'num_cuts', 'text_density', 'motion_intensity', etc.
  featureValue: doublePrecision('feature_value').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 4) EMBEDDINGS (RAG-READY)
// ============================================================================

/**
 * embedding: Vector embeddings for RAG retrieval
 * NOTE: Using TEXT for vector storage if pgvector not available; upgrade to vector(dim) if available
 */
export const embedding = pgTable('embedding', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerType: smallint('owner_type').notNull(), // 0=clip, 1=scene, 2=text_segment
  ownerId: uuid('owner_id').notNull(),
  modality: smallint('modality').notNull(), // 0=text, 1=visual
  modelKey: text('model_key').notNull(), // 'clip-text-001', etc.
  awarenessModelId: uuid('awareness_model_id').references(() => awarenessModel.id),
  dim: integer('dim').notNull(),
  vector: text('vector').notNull(), // Store as JSON string if pgvector not available
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uniqueOwnerModality: unique().on(table.ownerType, table.ownerId, table.modality, table.modelKey),
}));

// ============================================================================
// 5) PIPELINES, RUNS, PATTERNS
// ============================================================================

/**
 * pipeline: Generation pipeline definitions
 */
export const pipeline = pgTable('pipeline', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: text('key').notNull().unique(), // 'awareness_translate_v1', etc.
  version: integer('version').notNull(),
  graphJson: jsonb('graph_json').notNull(), // node graph definition
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

/**
 * generation_run: Records of generation pipeline executions
 */
export const generationRun = pgTable('generation_run', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerProjectId: uuid('owner_project_id').notNull(),
  pipelineId: uuid('pipeline_id').notNull().references(() => pipeline.id),
  pipelineVersion: integer('pipeline_version').notNull(),
  inputText: text('input_text').notNull(),
  inputAwarenessModelId: uuid('input_awareness_model_id').notNull().references(() => awarenessModel.id),
  inputAudienceCode: smallint('input_audience_code').notNull(),
  targetAwarenessCode: smallint('target_awareness_code').notNull(),
  targetPresetId: uuid('target_preset_id').notNull().references(() => preset.id),
  targetPlatformId: smallint('target_platform_id').notNull().references(() => platform.id),
  targetDurationS: real('target_duration_s').notNull(),
  outputClipId: uuid('output_clip_id').references(() => clip.id),
  status: smallint('status').notNull(), // 0=success, 1=error, ...
  errorCode: text('error_code'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * run_metric: Metrics from generation runs
 */
export const runMetric = pgTable('run_metric', {
  id: uuid('id').primaryKey().defaultRandom(),
  runId: uuid('run_id').notNull().references(() => generationRun.id, { onDelete: 'cascade' }),
  key: text('key').notNull(), // 'user_rating', 'ctr', etc.
  valueNum: doublePrecision('value_num'),
  valueStr: text('value_str'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * structural_pattern: Aggregated patterns learned from example clips
 */
export const structuralPattern = pgTable('structural_pattern', {
  id: uuid('id').primaryKey().defaultRandom(),
  presetId: uuid('preset_id').notNull().references(() => preset.id),
  awarenessModelId: uuid('awareness_model_id').notNull().references(() => awarenessModel.id),
  audienceAwarenessCode: smallint('audience_awareness_code').notNull(),
  targetAwarenessCode: smallint('target_awareness_code').notNull(),
  platformId: smallint('platform_id').notNull().references(() => platform.id),
  sourceClipIds: uuid('source_clip_ids').array().notNull(), // examples used
  summaryText: text('summary_text').notNull(), // LLM-derived description
  patternJson: jsonb('pattern_json').notNull(), // aggregated stats
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type AwarenessModel = typeof awarenessModel.$inferSelect;
export type AwarenessLevel = typeof awarenessLevel.$inferSelect;
export type Platform = typeof platform.$inferSelect;
export type AspectRatio = typeof aspectRatio.$inferSelect;
export type Preset = typeof preset.$inferSelect;
export type Clip = typeof clip.$inferSelect;
export type Scene = typeof scene.$inferSelect;
export type TextSegment = typeof textSegment.$inferSelect;
export type ClipLabel = typeof clipLabel.$inferSelect;
export type ClipMetric = typeof clipMetric.$inferSelect;
export type SceneFeature = typeof sceneFeature.$inferSelect;
export type Embedding = typeof embedding.$inferSelect;
export type Pipeline = typeof pipeline.$inferSelect;
export type GenerationRun = typeof generationRun.$inferSelect;
export type RunMetric = typeof runMetric.$inferSelect;
export type StructuralPattern = typeof structuralPattern.$inferSelect;

// Insert types
export type NewAwarenessModel = typeof awarenessModel.$inferInsert;
export type NewAwarenessLevel = typeof awarenessLevel.$inferInsert;
export type NewPlatform = typeof platform.$inferInsert;
export type NewAspectRatio = typeof aspectRatio.$inferInsert;
export type NewPreset = typeof preset.$inferInsert;
export type NewClip = typeof clip.$inferInsert;
export type NewScene = typeof scene.$inferInsert;
export type NewTextSegment = typeof textSegment.$inferInsert;
export type NewClipLabel = typeof clipLabel.$inferInsert;
export type NewClipMetric = typeof clipMetric.$inferInsert;
export type NewSceneFeature = typeof sceneFeature.$inferInsert;
export type NewEmbedding = typeof embedding.$inferInsert;
export type NewPipeline = typeof pipeline.$inferInsert;
export type NewGenerationRun = typeof generationRun.$inferInsert;
export type NewRunMetric = typeof runMetric.$inferInsert;
export type NewStructuralPattern = typeof structuralPattern.$inferInsert;
