# Pipelines Documentation

This document describes the data pipelines for scraping, normalizing, and ingesting visual communication examples.

## Overview

The pipeline consists of three main stages:

1. **Scraping** - Fetch raw data from external sources
2. **Normalization** - Transform raw data into standardized format
3. **Ingestion** - Load normalized data into the database

```
External Sources  →  Raw Data  →  Normalized Data  →  Database
   (YouTube)         (JSON)         (JSON)              (PostgreSQL)
```

## 1. Scraping Stage

### Purpose
Extract video metadata and transcripts from public sources.

### Implementation
- **Module:** `src/scraper/youtube_scraper.ts`
- **CLI:** `src/cli/run_scraper.ts`

### Capabilities

#### YouTube Scraper
- Extracts video ID from various URL formats
- Fetches publicly available transcripts
- Calculates video duration from transcript
- Handles rate limiting and errors gracefully

#### Output Format (Raw Data)
```json
{
  "videoId": "ABC123",
  "url": "https://youtube.com/watch?v=ABC123",
  "title": "Video Title",
  "description": "Description",
  "duration": 45.5,
  "transcript": [
    {
      "text": "Hello everyone",
      "offset": 0,
      "duration": 2000
    }
  ],
  "scrapedAt": "2025-11-20T07:00:00Z",
  "error": null
}
```

### Storage
Raw scraped data is saved to:
```
data/raw/youtube/{videoId}_{timestamp}.json
```

### Usage
```bash
# Scrape all presets
npm run scrape

# Scrape specific preset
npm run scrape napkin_sketch

# Scrape multiple presets
npm run scrape systems_blueprint casey_overhead
```

### Configuration
Preset-to-URL mappings are defined in `src/cli/run_scraper.ts`:
```typescript
const EXAMPLE_VIDEOS = {
  systems_blueprint: [/* URLs */],
  napkin_sketch: [/* URLs */],
  // etc.
};
```

### Rate Limiting
- 1 second delay between requests
- Respects YouTube's Terms of Service
- Uses publicly available transcript data only

## 2. Normalization Stage

### Purpose
Transform raw scraped data into database-ready format.

### Implementation
- **Module:** `src/scraper/normalize_scraped_clip.ts`

### Process

#### 1. Infer Dimensions
- **Preset:** Keyword matching on transcript and URL
- **Platform:** URL pattern matching
- **Aspect Ratio:** Derived from platform

#### 2. Scene Detection
Heuristic-based scene segmentation:
- **Hook:** First 10 seconds or 20% of duration
- **Setup:** Early middle section
- **Mechanism:** Late middle section
- **CTA:** Last 5 seconds or 15% of duration

#### 3. Text Segmentation
Groups transcript entries by detected scene role.

#### Output Format (Normalized Data)
```json
{
  "clip": {
    "sourceType": 0,
    "externalUrl": "...",
    "ownerProjectId": "...",
    "presetKey": "napkin_sketch",
    "platformKey": "yt_short",
    "aspectKey": "9_16",
    "awarenessModelKey": "default",
    "audienceAwarenessCode": 0,
    "targetAwarenessCode": 2,
    "durationS": 45.5,
    "languageCode": "en-US",
    "isReference": true
  },
  "scenes": [
    {
      "indexInClip": 0,
      "startS": 0.0,
      "endS": 8.0,
      "role": 0,
      "title": "Hook",
      "textSegments": [
        {
          "indexInScene": 0,
          "startS": 0.0,
          "endS": 2.0,
          "speakerRole": 0,
          "text": "..."
        }
      ]
    }
  ],
  "labels": [
    {
      "key": "source",
      "value": "youtube",
      "source": 1
    }
  ],
  "metrics": []
}
```

### Storage
Normalized data is saved to:
```
data/processed/{presetKey}/{clipId}.json
```

### Customization

Override inference with options:
```typescript
normalizeYouTubeClip(rawData, ownerProjectId, {
  awarenessModelKey: 'custom',
  audienceCode: 1,
  targetCode: 3,
  isReference: true,
});
```

## 3. Ingestion Stage

### Purpose
Load normalized clips into the PostgreSQL database.

### Implementation
- **Module:** `src/pipelines/ingest_external_clips.ts`

### Process

#### 1. Resolve Dimensions
Looks up database IDs for:
- Preset key → preset_id
- Platform key → platform_id
- Aspect key → aspect_id
- Awareness model key → awareness_model_id

#### 2. Duplicate Detection
Checks for existing clips by:
- `(source_type, external_url)` unique constraint

#### 3. Insert Hierarchy
Inserts in order:
1. **Clip** row
2. **Scene** rows (with clip_id FK)
3. **Text segment** rows (with scene_id FK)
4. **Labels** (with clip_id FK)
5. **Metrics** (with clip_id FK)

### Usage
```bash
# Ingest all files from data/processed/
npm run ingest

# Ingest from custom directory
tsx src/pipelines/ingest_external_clips.ts ./custom/path
```

### Output
```
📂 Found 5 normalized clip files
────────────────────────────────────────

[1/5] Processing: data/processed/napkin_sketch/abc123.json
  ✓ Inserted clip: def456
    ✓ Inserted scene 0: Hook with 3 text segments
    ✓ Inserted scene 1: Setup with 5 text segments
    ✓ Inserted labels: 2
    ✓ Inserted metrics: 0

[2/5] Processing: ...
  ⊘ Skipped (already exists): https://...

────────────────────────────────────────

📊 Ingestion Summary:
  Total files:    5
  ✓ Successful:   3
  ⊘ Skipped:      1
  ✗ Failed:       1
```

### Error Handling

Errors that stop ingestion:
- Missing dimension (preset, platform, aspect, awareness model)
- Invalid foreign keys
- Database connection failure

Errors logged but skipped:
- Duplicate external URLs
- Malformed JSON files

## Complete Workflow

### First-Time Setup
```bash
# 1. Configure environment
cp .env.example .env
# Edit .env with DATABASE_URL

# 2. Run migrations
npm run db:migrate

# 3. Seed dimension tables
npm run seed

# 4. Verify setup
npm run sanity
```

### Adding New Examples
```bash
# 1. Scrape videos
npm run scrape napkin_sketch

# 2. Review normalized output
ls -la data/processed/napkin_sketch/

# 3. Ingest into database
npm run ingest

# 4. Verify
npm run sanity
```

### Programmatic Usage

```typescript
import { scrapeYouTubeVideo, saveRawData } from './scraper/youtube_scraper.js';
import { normalizeYouTubeClip, saveNormalizedClip } from './scraper/normalize_scraped_clip.js';
import { ingestNormalizedClip } from './pipelines/ingest_external_clips.ts';

// Scrape
const raw = await scrapeYouTubeVideo('https://youtube.com/...');
await saveRawData(raw);

// Normalize
const normalized = normalizeYouTubeClip(raw, projectId);
await saveNormalizedClip(normalized);

// Ingest
const clipId = await ingestNormalizedClip(normalized);
```

## Future Enhancements

### Planned Features
1. **Multi-source scraping** - TikTok, Instagram Reels, X
2. **Advanced scene detection** - ML-based cut detection
3. **Visual feature extraction** - Frame analysis, motion detection
4. **Structural pattern computation** - Automatic pattern learning
5. **Embedding generation** - Text and visual embeddings for RAG

### Extensibility Points
- Add new scrapers in `src/scraper/`
- Add new normalization rules in `normalize_scraped_clip.ts`
- Add new ingestion pipelines in `src/pipelines/`
- Add post-processing in `compute_structural_patterns.ts`

## Troubleshooting

### Common Issues

**"Preset not found: napkin_sketch"**
- Run `npm run seed` to populate dimension tables

**"Clip already exists"**
- Duplicate URL detected; delete from DB or change URL

**"Failed to scrape transcript"**
- Video may not have public captions
- Check network connectivity
- Verify URL is valid

**"Database connection failed"**
- Check DATABASE_URL in .env
- Ensure PostgreSQL is running
- Verify credentials and network access

### Debug Mode

Enable verbose logging:
```typescript
// In scraper
console.log('DEBUG:', rawData);

// In normalizer
console.log('DEBUG:', normalized);

// In ingestion
console.log('DEBUG:', insertedClip);
```
