#!/usr/bin/env node
import { getDb, closeDb } from '../db/client.js';
import * as schema from '../db/schema.js';
import { NormalizedClip } from '../scraper/normalize_scraped_clip.js';
import { readFile, readdir } from 'fs/promises';
import { join } from 'path';
import { eq, and } from 'drizzle-orm';

/**
 * Ingestion statistics
 */
interface IngestionStats {
  total: number;
  success: number;
  skipped: number;
  failed: number;
  errors: Array<{ file: string; error: string }>;
}

/**
 * Resolve dimension IDs from keys
 */
async function resolveDimensionIds(clip: NormalizedClip['clip']) {
  const db = getDb();

  // Resolve preset
  const [preset] = await db
    .select()
    .from(schema.preset)
    .where(eq(schema.preset.key, clip.presetKey))
    .limit(1);

  if (!preset) {
    throw new Error(`Preset not found: ${clip.presetKey}`);
  }

  // Resolve platform
  const [platform] = await db
    .select()
    .from(schema.platform)
    .where(eq(schema.platform.key, clip.platformKey))
    .limit(1);

  if (!platform) {
    throw new Error(`Platform not found: ${clip.platformKey}`);
  }

  // Resolve aspect ratio
  const [aspectRatio] = await db
    .select()
    .from(schema.aspectRatio)
    .where(eq(schema.aspectRatio.key, clip.aspectKey))
    .limit(1);

  if (!aspectRatio) {
    throw new Error(`Aspect ratio not found: ${clip.aspectKey}`);
  }

  // Resolve awareness model
  const [awarenessModel] = await db
    .select()
    .from(schema.awarenessModel)
    .where(eq(schema.awarenessModel.name, clip.awarenessModelKey))
    .limit(1);

  if (!awarenessModel) {
    throw new Error(`Awareness model not found: ${clip.awarenessModelKey}`);
  }

  return {
    presetId: preset.id,
    platformId: platform.id,
    aspectId: aspectRatio.id,
    awarenessModelId: awarenessModel.id,
  };
}

/**
 * Check if clip already exists (by external URL)
 */
async function clipExists(externalUrl: string, sourceType: number): Promise<boolean> {
  const db = getDb();

  const [existing] = await db
    .select()
    .from(schema.clip)
    .where(and(eq(schema.clip.externalUrl, externalUrl), eq(schema.clip.sourceType, sourceType)))
    .limit(1);

  return !!existing;
}

/**
 * Ingest a single normalized clip into the database
 */
export async function ingestNormalizedClip(normalized: NormalizedClip): Promise<string> {
  const db = getDb();

  // Check for duplicates
  if (await clipExists(normalized.clip.externalUrl, normalized.clip.sourceType)) {
    throw new Error(`Clip already exists: ${normalized.clip.externalUrl}`);
  }

  // Resolve dimension IDs
  const dimensions = await resolveDimensionIds(normalized.clip);

  // Insert clip
  const [insertedClip] = await db
    .insert(schema.clip)
    .values({
      sourceType: normalized.clip.sourceType,
      externalUrl: normalized.clip.externalUrl,
      ownerProjectId: normalized.clip.ownerProjectId,
      presetId: dimensions.presetId,
      platformId: dimensions.platformId,
      aspectId: dimensions.aspectId,
      awarenessModelId: dimensions.awarenessModelId,
      audienceAwarenessCode: normalized.clip.audienceAwarenessCode,
      targetAwarenessCode: normalized.clip.targetAwarenessCode,
      durationS: normalized.clip.durationS,
      languageCode: normalized.clip.languageCode,
      isReference: normalized.clip.isReference,
    })
    .returning();

  console.log(`  ✓ Inserted clip: ${insertedClip.id}`);

  // Insert scenes
  for (const sceneData of normalized.scenes) {
    const [insertedScene] = await db
      .insert(schema.scene)
      .values({
        clipId: insertedClip.id,
        indexInClip: sceneData.indexInClip,
        startS: sceneData.startS,
        endS: sceneData.endS,
        role: sceneData.role,
        title: sceneData.title,
      })
      .returning();

    // Insert text segments
    for (const segmentData of sceneData.textSegments) {
      await db.insert(schema.textSegment).values({
        sceneId: insertedScene.id,
        indexInScene: segmentData.indexInScene,
        startS: segmentData.startS,
        endS: segmentData.endS,
        speakerRole: segmentData.speakerRole,
        text: segmentData.text,
      });
    }

    console.log(
      `    ✓ Inserted scene ${sceneData.indexInClip} with ${sceneData.textSegments.length} text segments`
    );
  }

  // Insert labels
  for (const labelData of normalized.labels) {
    await db.insert(schema.clipLabel).values({
      clipId: insertedClip.id,
      key: labelData.key,
      value: labelData.value || null,
      source: labelData.source,
    });
  }

  if (normalized.labels.length > 0) {
    console.log(`    ✓ Inserted ${normalized.labels.length} labels`);
  }

  // Insert metrics
  for (const metricData of normalized.metrics) {
    await db.insert(schema.clipMetric).values({
      clipId: insertedClip.id,
      key: metricData.key,
      valueNum: metricData.valueNum,
      valueStr: metricData.valueStr,
      source: metricData.source,
    });
  }

  if (normalized.metrics.length > 0) {
    console.log(`    ✓ Inserted ${normalized.metrics.length} metrics`);
  }

  return insertedClip.id;
}

/**
 * Ingest all normalized clips from a directory
 */
export async function ingestFromDirectory(
  inputDir: string = './data/processed'
): Promise<IngestionStats> {
  const stats: IngestionStats = {
    total: 0,
    success: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  try {
    // Recursively find all JSON files
    const files = await findJsonFiles(inputDir);

    console.log(`\n📂 Found ${files.length} normalized clip files`);
    console.log('─'.repeat(60));

    for (const file of files) {
      stats.total++;
      console.log(`\n[${stats.total}/${files.length}] Processing: ${file}`);

      try {
        // Read normalized clip data
        const content = await readFile(file, 'utf-8');
        const normalized: NormalizedClip = JSON.parse(content);

        // Check if already exists
        if (await clipExists(normalized.clip.externalUrl, normalized.clip.sourceType)) {
          console.log(`  ⊘ Skipped (already exists): ${normalized.clip.externalUrl}`);
          stats.skipped++;
          continue;
        }

        // Ingest
        await ingestNormalizedClip(normalized);
        stats.success++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        console.error(`  ✗ Failed: ${errorMsg}`);
        stats.failed++;
        stats.errors.push({ file, error: errorMsg });
      }
    }

    console.log('\n' + '─'.repeat(60));
    console.log('\n📊 Ingestion Summary:');
    console.log(`  Total files:    ${stats.total}`);
    console.log(`  ✓ Successful:   ${stats.success}`);
    console.log(`  ⊘ Skipped:      ${stats.skipped}`);
    console.log(`  ✗ Failed:       ${stats.failed}`);

    if (stats.errors.length > 0) {
      console.log('\n❌ Errors:');
      for (const { file, error } of stats.errors) {
        console.log(`  ${file}: ${error}`);
      }
    }
  } catch (error) {
    console.error('❌ Fatal error during ingestion:', error);
    throw error;
  }

  return stats;
}

/**
 * Recursively find all JSON files in a directory
 */
async function findJsonFiles(dir: string): Promise<string[]> {
  const files: string[] = [];

  try {
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);

      if (entry.isDirectory()) {
        const subFiles = await findJsonFiles(fullPath);
        files.push(...subFiles);
      } else if (entry.isFile() && entry.name.endsWith('.json')) {
        files.push(fullPath);
      }
    }
  } catch (error) {
    // Directory might not exist yet
    console.warn(`Warning: Could not read directory ${dir}`);
  }

  return files;
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const inputDir = process.argv[2] || './data/processed';

  console.log('🚀 Starting clip ingestion pipeline...');
  console.log(`📁 Input directory: ${inputDir}\n`);

  ingestFromDirectory(inputDir)
    .then((stats) => {
      closeDb();
      process.exit(stats.failed > 0 ? 1 : 0);
    })
    .catch((error) => {
      console.error('\n❌ Ingestion failed:', error);
      closeDb();
      process.exit(1);
    });
}
