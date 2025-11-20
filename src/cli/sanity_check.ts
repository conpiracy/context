#!/usr/bin/env node
import { getDb, closeDb, testConnection } from '../db/client.js';
import { getDbStats, getClipById, listClips } from '../db/queries.js';
import * as schema from '../db/schema.js';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Run sanity checks on the database
 */
async function sanityCheck() {
  console.log('🔍 Running database sanity checks...\n');
  console.log('─'.repeat(60));

  try {
    // ========================================================================
    // 1. Test Connection
    // ========================================================================
    console.log('\n1️⃣  Testing database connection...');
    const connected = await testConnection();

    if (!connected) {
      throw new Error('Failed to connect to database');
    }

    console.log('   ✅ Database connection successful\n');

    // ========================================================================
    // 2. Check Statistics
    // ========================================================================
    console.log('2️⃣  Checking database statistics...');
    const stats = await getDbStats();

    console.log(`   📊 Clips:    ${stats.clips}`);
    console.log(`   📊 Scenes:   ${stats.scenes}`);
    console.log(`   📊 Presets:  ${stats.presets}`);
    console.log(`   📊 Patterns: ${stats.patterns}\n`);

    if (stats.clips === 0) {
      console.warn('   ⚠️  No clips found. Run: npm run seed\n');
      return;
    }

    // ========================================================================
    // 3. List Dimension Tables
    // ========================================================================
    console.log('3️⃣  Checking dimension tables...');
    const db = getDb();

    const awarenessModels = await db.select().from(schema.awarenessModel);
    console.log(`   ✓ Awareness models: ${awarenessModels.length}`);

    const platforms = await db.select().from(schema.platform);
    console.log(`   ✓ Platforms: ${platforms.length}`);
    platforms.forEach((p) => console.log(`      - ${p.key}`));

    const aspectRatios = await db.select().from(schema.aspectRatio);
    console.log(`   ✓ Aspect ratios: ${aspectRatios.length}`);
    aspectRatios.forEach((a) => console.log(`      - ${a.key} (${a.width}x${a.height})`));

    const presets = await db.select().from(schema.preset);
    console.log(`   ✓ Presets: ${presets.length}`);
    presets.forEach((p) => console.log(`      - ${p.key} (${p.category})`));

    console.log();

    // ========================================================================
    // 4. List Recent Clips
    // ========================================================================
    console.log('4️⃣  Listing recent clips...');
    const clips = await listClips(5);

    console.log(`   Found ${clips.length} clip(s):\n`);

    for (const clip of clips) {
      console.log(`   📹 Clip ID: ${clip.id}`);
      console.log(`      URL: ${clip.externalUrl || 'N/A'}`);
      console.log(`      Duration: ${clip.durationS}s`);
      console.log(`      Awareness: A${clip.audienceAwarenessCode} → A${clip.targetAwarenessCode}`);
      console.log(`      Reference: ${clip.isReference ? 'Yes' : 'No'}`);
      console.log();
    }

    // ========================================================================
    // 5. Detailed Clip Inspection
    // ========================================================================
    if (clips.length > 0) {
      console.log('5️⃣  Inspecting first clip in detail...');
      const detailedClip = await getClipById(clips[0].id);

      if (detailedClip) {
        console.log(`\n   📹 Clip: ${detailedClip.clip.id}`);
        console.log(`   🎨 Preset: ${detailedClip.preset.name}`);
        console.log(`   📱 Platform: ${detailedClip.platform.key}`);
        console.log(`   📐 Aspect: ${detailedClip.aspectRatio.key}`);
        console.log(`   🧠 Awareness: ${detailedClip.awarenessModel.name} v${detailedClip.awarenessModel.version}`);
        console.log(`\n   🎬 Scenes (${detailedClip.scenes.length}):`);

        for (const { scene, textSegments } of detailedClip.scenes) {
          const roleNames = ['Hook', 'Setup', 'Mechanism', 'CTA', 'Other'];
          const roleName = roleNames[scene.role] || 'Unknown';

          console.log(`      ${scene.indexInClip}. ${scene.title} (${roleName})`);
          console.log(`         Time: ${scene.startS}s - ${scene.endS}s`);
          console.log(`         Segments: ${textSegments.length}`);

          if (textSegments.length > 0) {
            console.log(`         First text: "${textSegments[0].text.substring(0, 60)}..."`);
          }
        }

        console.log(`\n   🏷️  Labels (${detailedClip.labels.length}):`);
        for (const label of detailedClip.labels) {
          console.log(`      ${label.key}: ${label.value || '(no value)'}`);
        }

        console.log(`\n   📈 Metrics (${detailedClip.metrics.length}):`);
        for (const metric of detailedClip.metrics) {
          const value = metric.valueNum !== null ? metric.valueNum : metric.valueStr;
          console.log(`      ${metric.key}: ${value}`);
        }
      }
    }

    console.log('\n' + '─'.repeat(60));
    console.log('✅ All sanity checks passed!\n');
  } catch (error) {
    console.error('\n❌ Sanity check failed:', error);
    throw error;
  } finally {
    await closeDb();
  }
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  sanityCheck()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
