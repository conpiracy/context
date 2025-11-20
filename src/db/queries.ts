import { eq, and, sql, desc } from 'drizzle-orm';
import { getDb } from './client.js';
import * as schema from './schema.js';

/**
 * Agent-oriented query functions
 * These return plain JSON objects optimized for AI agent consumption
 */

export interface ExampleForConditioningParams {
  presetKey: string;
  platformKey: string;
  aspectKey: string;
  awarenessModelKey: string;
  audienceCode: number;
  targetCode: number;
  minQualityTag?: string;
  limit?: number;
}

export interface ClipWithDetails {
  clip: schema.Clip;
  preset: schema.Preset;
  platform: schema.Platform;
  aspectRatio: schema.AspectRatio;
  awarenessModel: schema.AwarenessModel;
  scenes: Array<{
    scene: schema.Scene;
    textSegments: schema.TextSegment[];
  }>;
  labels: schema.ClipLabel[];
  metrics: schema.ClipMetric[];
}

/**
 * Retrieve example clips for conditioning AI generation
 * Returns structured clip data with scenes, transcripts, and metadata
 */
export async function getExamplesForConditioning(
  params: ExampleForConditioningParams
): Promise<ClipWithDetails[]> {
  const db = getDb();
  const {
    presetKey,
    platformKey,
    aspectKey,
    awarenessModelKey,
    audienceCode,
    targetCode,
    minQualityTag,
    limit: limitVal = 10,
  } = params;

  try {
    // First, resolve dimension IDs
    const [preset] = await db
      .select()
      .from(schema.preset)
      .where(eq(schema.preset.key, presetKey))
      .limit(1);

    const [platform] = await db
      .select()
      .from(schema.platform)
      .where(eq(schema.platform.key, platformKey))
      .limit(1);

    const [aspectRatio] = await db
      .select()
      .from(schema.aspectRatio)
      .where(eq(schema.aspectRatio.key, aspectKey))
      .limit(1);

    const [awarenessModel] = await db
      .select()
      .from(schema.awarenessModel)
      .where(eq(schema.awarenessModel.name, awarenessModelKey))
      .limit(1);

    if (!preset || !platform || !aspectRatio || !awarenessModel) {
      throw new Error('Invalid dimension keys provided');
    }

    // Find matching clips
    const clips = await db
      .select()
      .from(schema.clip)
      .where(
        and(
          eq(schema.clip.presetId, preset.id),
          eq(schema.clip.platformId, platform.id),
          eq(schema.clip.aspectId, aspectRatio.id),
          eq(schema.clip.awarenessModelId, awarenessModel.id),
          eq(schema.clip.audienceAwarenessCode, audienceCode),
          eq(schema.clip.targetAwarenessCode, targetCode),
          eq(schema.clip.isReference, true) // Only return curated examples
        )
      )
      .orderBy(desc(schema.clip.createdAt))
      .limit(limitVal);

    // Enrich each clip with related data
    const enrichedClips: ClipWithDetails[] = [];

    for (const clip of clips) {
      // Filter by quality tag if specified
      if (minQualityTag) {
        const [qualityLabel] = await db
          .select()
          .from(schema.clipLabel)
          .where(
            and(
              eq(schema.clipLabel.clipId, clip.id),
              eq(schema.clipLabel.key, 'quality_tag'),
              eq(schema.clipLabel.value, minQualityTag)
            )
          )
          .limit(1);

        if (!qualityLabel) continue;
      }

      // Get scenes
      const scenes = await db
        .select()
        .from(schema.scene)
        .where(eq(schema.scene.clipId, clip.id))
        .orderBy(schema.scene.indexInClip);

      // Get text segments for each scene
      const scenesWithSegments = [];
      for (const scene of scenes) {
        const textSegments = await db
          .select()
          .from(schema.textSegment)
          .where(eq(schema.textSegment.sceneId, scene.id))
          .orderBy(schema.textSegment.indexInScene);

        scenesWithSegments.push({ scene, textSegments });
      }

      // Get labels and metrics
      const labels = await db
        .select()
        .from(schema.clipLabel)
        .where(eq(schema.clipLabel.clipId, clip.id));

      const metrics = await db
        .select()
        .from(schema.clipMetric)
        .where(eq(schema.clipMetric.clipId, clip.id));

      enrichedClips.push({
        clip,
        preset,
        platform,
        aspectRatio,
        awarenessModel,
        scenes: scenesWithSegments,
        labels,
        metrics,
      });
    }

    return enrichedClips;
  } catch (error) {
    console.error('Error in getExamplesForConditioning:', error);
    throw new Error(
      `Failed to retrieve examples: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

export interface StructuralPatternParams {
  presetKey: string;
  awarenessModelKey: string;
  audienceCode: number;
  targetCode: number;
  platformKey: string;
}

/**
 * Retrieve structural pattern for a given context
 * Returns learned patterns about scene structure, timing, etc.
 */
export async function getStructuralPatternForContext(
  params: StructuralPatternParams
): Promise<schema.StructuralPattern | null> {
  const db = getDb();
  const { presetKey, awarenessModelKey, audienceCode, targetCode, platformKey } = params;

  try {
    // Resolve dimension IDs
    const [preset] = await db
      .select()
      .from(schema.preset)
      .where(eq(schema.preset.key, presetKey))
      .limit(1);

    const [awarenessModel] = await db
      .select()
      .from(schema.awarenessModel)
      .where(eq(schema.awarenessModel.name, awarenessModelKey))
      .limit(1);

    const [platform] = await db
      .select()
      .from(schema.platform)
      .where(eq(schema.platform.key, platformKey))
      .limit(1);

    if (!preset || !awarenessModel || !platform) {
      throw new Error('Invalid dimension keys provided');
    }

    // Find matching pattern
    const [pattern] = await db
      .select()
      .from(schema.structuralPattern)
      .where(
        and(
          eq(schema.structuralPattern.presetId, preset.id),
          eq(schema.structuralPattern.awarenessModelId, awarenessModel.id),
          eq(schema.structuralPattern.audienceAwarenessCode, audienceCode),
          eq(schema.structuralPattern.targetAwarenessCode, targetCode),
          eq(schema.structuralPattern.platformId, platform.id)
        )
      )
      .orderBy(desc(schema.structuralPattern.createdAt))
      .limit(1);

    return pattern || null;
  } catch (error) {
    console.error('Error in getStructuralPatternForContext:', error);
    throw new Error(
      `Failed to retrieve structural pattern: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Get a single clip by ID with all related data
 */
export async function getClipById(clipId: string): Promise<ClipWithDetails | null> {
  const db = getDb();

  try {
    const [clip] = await db
      .select()
      .from(schema.clip)
      .where(eq(schema.clip.id, clipId))
      .limit(1);

    if (!clip) return null;

    // Get related dimensions
    const [preset] = await db
      .select()
      .from(schema.preset)
      .where(eq(schema.preset.id, clip.presetId))
      .limit(1);

    const [platform] = await db
      .select()
      .from(schema.platform)
      .where(eq(schema.platform.id, clip.platformId))
      .limit(1);

    const [aspectRatio] = await db
      .select()
      .from(schema.aspectRatio)
      .where(eq(schema.aspectRatio.id, clip.aspectId))
      .limit(1);

    const [awarenessModel] = await db
      .select()
      .from(schema.awarenessModel)
      .where(eq(schema.awarenessModel.id, clip.awarenessModelId))
      .limit(1);

    if (!preset || !platform || !aspectRatio || !awarenessModel) {
      throw new Error('Clip has invalid foreign key references');
    }

    // Get scenes with text segments
    const scenes = await db
      .select()
      .from(schema.scene)
      .where(eq(schema.scene.clipId, clip.id))
      .orderBy(schema.scene.indexInClip);

    const scenesWithSegments = [];
    for (const scene of scenes) {
      const textSegments = await db
        .select()
        .from(schema.textSegment)
        .where(eq(schema.textSegment.sceneId, scene.id))
        .orderBy(schema.textSegment.indexInScene);

      scenesWithSegments.push({ scene, textSegments });
    }

    // Get labels and metrics
    const labels = await db
      .select()
      .from(schema.clipLabel)
      .where(eq(schema.clipLabel.clipId, clip.id));

    const metrics = await db
      .select()
      .from(schema.clipMetric)
      .where(eq(schema.clipMetric.clipId, clip.id));

    return {
      clip,
      preset,
      platform,
      aspectRatio,
      awarenessModel,
      scenes: scenesWithSegments,
      labels,
      metrics,
    };
  } catch (error) {
    console.error('Error in getClipById:', error);
    throw new Error(`Failed to retrieve clip: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * List all clips with basic information
 */
export async function listClips(limitVal: number = 50) {
  const db = getDb();

  try {
    const clips = await db
      .select()
      .from(schema.clip)
      .orderBy(desc(schema.clip.createdAt))
      .limit(limitVal);

    return clips;
  } catch (error) {
    console.error('Error in listClips:', error);
    throw new Error(`Failed to list clips: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get statistics about the database
 */
export async function getDbStats() {
  const db = getDb();

  try {
    const clipCount = await db.select({ count: sql<number>`count(*)` }).from(schema.clip);
    const sceneCount = await db.select({ count: sql<number>`count(*)` }).from(schema.scene);
    const presetCount = await db.select({ count: sql<number>`count(*)` }).from(schema.preset);
    const patternCount = await db.select({ count: sql<number>`count(*)` }).from(schema.structuralPattern);

    return {
      clips: Number(clipCount[0]?.count) || 0,
      scenes: Number(sceneCount[0]?.count) || 0,
      presets: Number(presetCount[0]?.count) || 0,
      patterns: Number(patternCount[0]?.count) || 0,
    };
  } catch (error) {
    console.error('Error in getDbStats:', error);
    return {
      clips: 0,
      scenes: 0,
      presets: 0,
      patterns: 0,
    };
  }
}
