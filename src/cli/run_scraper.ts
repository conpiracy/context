#!/usr/bin/env node
import { scrapeYouTubeVideos, saveRawData } from '../scraper/youtube_scraper.js';
import { normalizeYouTubeClip, saveNormalizedClip } from '../scraper/normalize_scraped_clip.js';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Example videos for different style presets
 * These are publicly available educational/explainer videos
 */
const EXAMPLE_VIDEOS = {
  systems_blueprint: [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', // Placeholder - replace with real examples
  ],
  napkin_sketch: [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', // Placeholder - replace with real examples
  ],
  casey_overhead: [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', // Placeholder - replace with real examples
  ],
  imessage_ui: [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', // Placeholder - replace with real examples
  ],
  matrix_vibes: [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', // Placeholder - replace with real examples
  ],
};

/**
 * Run scraper for specified presets
 */
async function runScraper(presetKeys?: string[]) {
  const ownerProjectId = process.env.OWNER_PROJECT_ID || '00000000-0000-0000-0000-000000000001';

  console.log('🚀 Starting YouTube scraper...');
  console.log(`📋 Project ID: ${ownerProjectId}\n`);

  const presetsToScrape = presetKeys || Object.keys(EXAMPLE_VIDEOS);

  for (const presetKey of presetsToScrape) {
    const urls = EXAMPLE_VIDEOS[presetKey as keyof typeof EXAMPLE_VIDEOS];

    if (!urls) {
      console.warn(`⚠ Unknown preset: ${presetKey}`);
      continue;
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log(`📦 Preset: ${presetKey}`);
    console.log('='.repeat(60));

    // Scrape videos
    const rawDataList = await scrapeYouTubeVideos(urls, true);

    // Normalize and save
    let successCount = 0;
    for (const rawData of rawDataList) {
      if (rawData.error || !rawData.transcript || rawData.transcript.length === 0) {
        console.log(`  ⊘ Skipping ${rawData.videoId} (no transcript)`);
        continue;
      }

      try {
        const normalized = normalizeYouTubeClip(rawData, ownerProjectId, {
          awarenessModelKey: 'default',
          audienceCode: 0,
          targetCode: 2,
          isReference: true, // Mark as curated reference
        });

        await saveNormalizedClip(normalized);
        successCount++;
      } catch (error) {
        console.error(`  ✗ Failed to normalize ${rawData.videoId}:`, error);
      }
    }

    console.log(`\n✓ Processed ${successCount}/${urls.length} videos for ${presetKey}`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Scraping complete!');
  console.log('\nNext steps:');
  console.log('  1. Review data in ./data/processed');
  console.log('  2. Run: npm run ingest');
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const presetKeys = process.argv.slice(2);

  runScraper(presetKeys.length > 0 ? presetKeys : undefined)
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('\n❌ Scraper failed:', error);
      process.exit(1);
    });
}
