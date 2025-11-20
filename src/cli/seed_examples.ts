#!/usr/bin/env node
import { getDb, closeDb } from '../db/client.js';
import * as schema from '../db/schema.js';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Seed dimension tables with example data
 */
async function seedDimensions() {
  const db = getDb();

  console.log('\n📊 Seeding dimension tables...\n');

  // ========================================================================
  // 1. Awareness Models & Levels
  // ========================================================================
  console.log('1️⃣  Seeding awareness models...');

  const [awarenessModel] = await db
    .insert(schema.awarenessModel)
    .values({
      name: 'default',
      version: 1,
    })
    .onConflictDoNothing()
    .returning();

  console.log(`   ✓ Created awareness model: ${awarenessModel.name}`);

  // Seed awareness levels (A0 - A4)
  const levels = [
    { code: 0, key: 'A0', label: 'Unaware', ordinal: 0 },
    { code: 1, key: 'A1', label: 'Problem Aware', ordinal: 1 },
    { code: 2, key: 'A2', label: 'Solution Aware', ordinal: 2 },
    { code: 3, key: 'A3', label: 'Product Aware', ordinal: 3 },
    { code: 4, key: 'A4', label: 'Most Aware', ordinal: 4 },
  ];

  for (const level of levels) {
    await db
      .insert(schema.awarenessLevel)
      .values({
        modelId: awarenessModel.id,
        code: level.code,
        key: level.key,
        label: level.label,
        ordinal: level.ordinal,
      })
      .onConflictDoNothing();
  }

  console.log(`   ✓ Created ${levels.length} awareness levels\n`);

  // ========================================================================
  // 2. Platforms
  // ========================================================================
  console.log('2️⃣  Seeding platforms...');

  const platforms = [
    { id: 1, key: 'yt_short' },
    { id: 2, key: 'tiktok' },
    { id: 3, key: 'reel' },
    { id: 4, key: 'x' },
    { id: 5, key: 'deck' },
  ];

  for (const platform of platforms) {
    await db
      .insert(schema.platform)
      .values(platform)
      .onConflictDoNothing();
  }

  console.log(`   ✓ Created ${platforms.length} platforms\n`);

  // ========================================================================
  // 3. Aspect Ratios
  // ========================================================================
  console.log('3️⃣  Seeding aspect ratios...');

  const aspectRatios = [
    { id: 1, key: '9_16', width: 9, height: 16 }, // Vertical (shorts, reels, TikTok)
    { id: 2, key: '16_9', width: 16, height: 9 }, // Horizontal (YouTube, decks)
    { id: 3, key: '1_1', width: 1, height: 1 }, // Square (Instagram)
    { id: 4, key: '4_5', width: 4, height: 5 }, // Portrait
  ];

  for (const aspectRatio of aspectRatios) {
    await db
      .insert(schema.aspectRatio)
      .values(aspectRatio)
      .onConflictDoNothing();
  }

  console.log(`   ✓ Created ${aspectRatios.length} aspect ratios\n`);

  // ========================================================================
  // 4. Presets
  // ========================================================================
  console.log('4️⃣  Seeding presets...');

  const presets = [
    {
      key: 'napkin_sketch',
      version: 1,
      name: 'Napkin Sketch',
      category: 'whiteboard',
      defaultAspectId: 1, // 9:16
      engineTarget: 'motioncanvas',
    },
    {
      key: 'systems_blueprint',
      version: 1,
      name: 'Systems Blueprint',
      category: 'technical_diagram',
      defaultAspectId: 2, // 16:9
      engineTarget: 'motioncanvas',
    },
    {
      key: 'casey_overhead',
      version: 1,
      name: 'Casey Overhead',
      category: 'overhead_view',
      defaultAspectId: 1, // 9:16
      engineTarget: 'runway',
    },
    {
      key: 'imessage_ui',
      version: 1,
      name: 'iMessage UI',
      category: 'ui_demo',
      defaultAspectId: 1, // 9:16
      engineTarget: 'motioncanvas',
    },
    {
      key: 'matrix_vibes',
      version: 1,
      name: 'Matrix Vibes',
      category: 'cinematic',
      defaultAspectId: 1, // 9:16
      engineTarget: 'pika',
    },
  ];

  for (const preset of presets) {
    await db
      .insert(schema.preset)
      .values(preset)
      .onConflictDoNothing();
  }

  console.log(`   ✓ Created ${presets.length} presets\n`);

  // ========================================================================
  // 5. Sample Pipeline
  // ========================================================================
  console.log('5️⃣  Seeding sample pipeline...');

  await db
    .insert(schema.pipeline)
    .values({
      key: 'awareness_translate_v1',
      version: 1,
      graphJson: {
        nodes: [
          { id: 'input', type: 'input', config: {} },
          { id: 'analyze', type: 'awareness_analyzer', config: {} },
          { id: 'translate', type: 'content_translator', config: {} },
          { id: 'render', type: 'visual_renderer', config: {} },
          { id: 'output', type: 'output', config: {} },
        ],
        edges: [
          { from: 'input', to: 'analyze' },
          { from: 'analyze', to: 'translate' },
          { from: 'translate', to: 'render' },
          { from: 'render', to: 'output' },
        ],
      },
    })
    .onConflictDoNothing();

  console.log('   ✓ Created sample pipeline\n');
}

/**
 * Create sample clips with scenes and text segments
 */
async function seedSampleClips() {
  const db = getDb();

  console.log('📦 Seeding sample clips...\n');

  const ownerProjectId = process.env.OWNER_PROJECT_ID || '00000000-0000-0000-0000-000000000001';

  // Get dimension IDs
  const [awarenessModel] = await db.select().from(schema.awarenessModel).limit(1);
  const [preset] = await db.select().from(schema.preset).limit(1);
  const [platform] = await db.select().from(schema.platform).limit(1);
  const [aspectRatio] = await db.select().from(schema.aspectRatio).limit(1);

  if (!awarenessModel || !preset || !platform || !aspectRatio) {
    throw new Error('Dimension tables not seeded properly');
  }

  // Create a sample clip
  const [clip] = await db
    .insert(schema.clip)
    .values({
      sourceType: 0, // external
      externalUrl: 'https://example.com/sample-video',
      ownerProjectId,
      presetId: preset.id,
      platformId: platform.id,
      aspectId: aspectRatio.id,
      awarenessModelId: awarenessModel.id,
      audienceAwarenessCode: 0, // A0: Unaware
      targetAwarenessCode: 2, // A2: Solution Aware
      durationS: 45.0,
      languageCode: 'en-US',
      isReference: true,
    })
    .returning();

  console.log(`✓ Created sample clip: ${clip.id}`);

  // Create scenes
  const scenes = [
    {
      indexInClip: 0,
      startS: 0.0,
      endS: 8.0,
      role: 0, // hook
      title: 'Hook',
    },
    {
      indexInClip: 1,
      startS: 8.0,
      endS: 20.0,
      role: 1, // setup
      title: 'Setup',
    },
    {
      indexInClip: 2,
      startS: 20.0,
      endS: 40.0,
      role: 2, // mechanism
      title: 'Mechanism',
    },
    {
      indexInClip: 3,
      startS: 40.0,
      endS: 45.0,
      role: 3, // cta
      title: 'Call to Action',
    },
  ];

  for (const sceneData of scenes) {
    const [scene] = await db
      .insert(schema.scene)
      .values({
        clipId: clip.id,
        ...sceneData,
      })
      .returning();

    // Add sample text segments
    const sampleTexts = [
      'This is an example text segment.',
      'It demonstrates the structure of our database.',
      'Each scene can have multiple segments.',
    ];

    for (let i = 0; i < Math.min(2, sampleTexts.length); i++) {
      await db.insert(schema.textSegment).values({
        sceneId: scene.id,
        indexInScene: i,
        startS: sceneData.startS + (i * 2),
        endS: sceneData.startS + ((i + 1) * 2),
        speakerRole: 0, // voiceover
        text: sampleTexts[i],
      });
    }

    console.log(`  ✓ Created scene ${sceneData.indexInClip}: ${sceneData.title}`);
  }

  // Add labels
  await db.insert(schema.clipLabel).values([
    {
      clipId: clip.id,
      key: 'quality_tag',
      value: 'high',
      source: 0, // human
    },
    {
      clipId: clip.id,
      key: 'banger',
      value: 'true',
      source: 1, // agent
    },
  ]);

  console.log('  ✓ Created labels');

  // Add metrics
  await db.insert(schema.clipMetric).values([
    {
      clipId: clip.id,
      key: 'view_through_rate',
      valueNum: 0.85,
      valueStr: null,
      source: 0, // platform_import
    },
    {
      clipId: clip.id,
      key: 'avg_watch_pct',
      valueNum: 0.92,
      valueStr: null,
      source: 0,
    },
  ]);

  console.log('  ✓ Created metrics\n');
}

/**
 * Main seed function
 */
async function seed() {
  console.log('🌱 Starting database seeding...');
  console.log('─'.repeat(60));

  try {
    // Seed dimensions
    await seedDimensions();

    // Seed sample clips
    await seedSampleClips();

    console.log('─'.repeat(60));
    console.log('✅ Database seeded successfully!');
    console.log('\nNext steps:');
    console.log('  1. Run: npm run sanity');
    console.log('  2. Run: npm run scrape (optional)');
    console.log('  3. Run: npm run ingest (after scraping)');
  } catch (error) {
    console.error('\n❌ Seeding failed:', error);
    throw error;
  } finally {
    await closeDb();
  }
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  seed()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
