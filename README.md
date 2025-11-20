# Visual Communication Database Pipeline

A machine-first database and research pipeline for visual communication examples (clips, scenes, scripts) and their metadata. Optimized for AI retrieval, awareness-level reasoning, style presets, RAG/embeddings, and automated scraping with data hydration.

## Features

- **16-table PostgreSQL schema** - Comprehensive data model for clips, scenes, transcripts, and metadata
- **Drizzle ORM** - Type-safe database operations with automatic migrations
- **Awareness-level taxonomy** - Track content across awareness levels (A0-A4)
- **Style presets** - napkin_sketch, systems_blueprint, casey_overhead, imessage_ui, matrix_vibes
- **Scraping pipeline** - YouTube transcript extraction with rate limiting
- **Normalization pipeline** - Automatic scene detection and structuring
- **Ingestion pipeline** - Robust batch loading with conflict detection
- **Agent-oriented queries** - JSON-ready functions for AI consumption
- **RAG-ready embeddings** - Vector storage for future retrieval systems
- **CLI tools** - seed, migrate, scrape, ingest, sanity-check

## Prerequisites

- **Node.js** >= 20.0.0
- **PostgreSQL** >= 14
- **npm** >= 10

## Quick Start

### 1. Clone and Install

```bash
git clone <repo-url>
cd visual-db-pipeline
npm install
```

### 2. Configure Database

```bash
cp .env.example .env
```

Edit `.env` and set your PostgreSQL connection:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/visual_db
OWNER_PROJECT_ID=00000000-0000-0000-0000-000000000001
```

### 3. Run Migrations

```bash
npm run db:migrate
```

This creates all 16 tables in your database.

### 4. Seed Dimension Tables

```bash
npm run seed
```

This populates:
- Awareness models & levels (A0-A4)
- Platforms (yt_short, tiktok, reel, x, deck)
- Aspect ratios (9:16, 16:9, 1:1, 4:5)
- Presets (napkin_sketch, systems_blueprint, etc.)
- Sample pipeline definitions
- One example clip with scenes and text segments

### 5. Verify Setup

```bash
npm run sanity
```

You should see:
- ✅ Database connection successful
- 📊 Statistics (1+ clips, 4+ scenes, 5 presets)
- 📹 Detailed clip inspection

## Project Structure

```
visual-db-pipeline/
├── src/
│   ├── db/
│   │   ├── schema.ts           # Drizzle ORM schema (16 tables)
│   │   ├── client.ts           # DB connection & pooling
│   │   └── queries.ts          # Agent-oriented query functions
│   ├── pipelines/
│   │   ├── ingest_external_clips.ts       # Load normalized JSON → DB
│   │   ├── ingest_generated_clip.ts       # Stub for future generation
│   │   └── compute_structural_patterns.ts # Stub for pattern learning
│   ├── scraper/
│   │   ├── youtube_scraper.ts             # Fetch YT transcripts
│   │   └── normalize_scraped_clip.ts      # Raw → normalized format
│   └── cli/
│       ├── migrate.ts          # Run DB migrations
│       ├── seed_examples.ts    # Seed dimension tables
│       ├── sanity_check.ts     # Verify DB state
│       └── run_scraper.ts      # Scrape example videos
├── data/
│   ├── raw/                    # Raw scraped JSON
│   └── processed/              # Normalized JSON ready for ingestion
├── migrations/                 # Drizzle migration files
├── tests/                      # Vitest tests
├── docs/
│   ├── schema.md               # Schema documentation
│   └── pipelines.md            # Pipeline documentation
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## Usage

### Database Operations

```bash
# Generate new migration after schema changes
npm run db:generate

# Apply migrations to database
npm run db:migrate

# Push schema directly (dev only)
npm run db:push

# Open Drizzle Studio (DB GUI)
npm run db:studio
```

### Data Pipeline

```bash
# 1. Scrape example videos
npm run scrape                    # All presets
npm run scrape napkin_sketch      # Specific preset

# 2. Ingest normalized data
npm run ingest                    # From data/processed/
npm run ingest ./custom/path      # From custom directory

# 3. Check results
npm run sanity
```

### Testing

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
```

### Type Checking

```bash
npm run type-check
```

## Agent-Oriented Queries

The system provides query functions optimized for AI agent consumption:

### Get Examples for Conditioning

```typescript
import { getExamplesForConditioning } from './db/queries.js';

const examples = await getExamplesForConditioning({
  presetKey: 'napkin_sketch',
  platformKey: 'yt_short',
  aspectKey: '9_16',
  awarenessModelKey: 'default',
  audienceCode: 0,     // A0: Unaware
  targetCode: 2,        // A2: Solution Aware
  minQualityTag: 'high',
  limit: 5,
});

// Returns clips with full hierarchy: scenes, text segments, labels, metrics
```

### Get Structural Pattern

```typescript
import { getStructuralPatternForContext } from './db/queries.js';

const pattern = await getStructuralPatternForContext({
  presetKey: 'systems_blueprint',
  awarenessModelKey: 'default',
  audienceCode: 1,
  targetCode: 3,
  platformKey: 'yt_short',
});

// Returns learned patterns: avg scene count, hook length, CTA position, etc.
```

### Get Clip by ID

```typescript
import { getClipById } from './db/queries.js';

const clip = await getClipById('clip-uuid-here');

// Returns full clip with scenes, segments, labels, metrics, dimension details
```

### Get Database Stats

```typescript
import { getDbStats } from './db/queries.js';

const stats = await getDbStats();
// { clips: 10, scenes: 42, presets: 5, patterns: 3 }
```

## Schema Overview

### Dimension Tables
- `awareness_model` - Awareness taxonomy versions
- `awareness_level` - A0-A4 levels within models
- `platform` - yt_short, tiktok, reel, x, deck
- `aspect_ratio` - 9:16, 16:9, 1:1, 4:5
- `preset` - Style presets (napkin_sketch, etc.)

### Content Hierarchy
- `clip` - Top-level video unit
- `scene` - Subsections (hook, setup, mechanism, CTA)
- `text_segment` - Transcript segments within scenes

### Annotations
- `clip_label` - Tags (quality_tag, banger, test_only)
- `clip_metric` - Performance metrics (VTR, watch %, etc.)
- `scene_feature` - Computed features (cuts, density, motion)

### RAG & Patterns
- `embedding` - Vector storage for text/visual embeddings
- `structural_pattern` - Learned patterns from examples

### Generation System
- `pipeline` - Generation pipeline definitions
- `generation_run` - Execution records
- `run_metric` - Run performance metrics

See [docs/schema.md](docs/schema.md) for full details.

## Data Flow

### Ingesting External Content

```
YouTube URL
    ↓
[Scraper] → data/raw/youtube/{videoId}.json
    ↓
[Normalizer] → data/processed/{preset}/{clipId}.json
    ↓
[Ingestion] → PostgreSQL database
```

### Generating New Content (Future)

```
Input Text + Context
    ↓
[Generation Pipeline] → Assets + Metadata
    ↓
[Ingestion] → PostgreSQL database
```

## Extending the System

### Add a New Scraper

```typescript
// src/scraper/tiktok_scraper.ts
export async function scrapeTikTokVideo(url: string) {
  // Implementation
}
```

### Add a New Preset

```sql
INSERT INTO preset (key, version, name, category, default_aspect_id, engine_target)
VALUES ('new_style', 1, 'New Style', 'category', 1, 'motioncanvas');
```

Or add to `seed_examples.ts`.

### Add Custom Query

```typescript
// src/db/queries.ts
export async function getClipsByQualityTag(tag: string) {
  const db = getDb();
  // Implementation
}
```

### Compute Structural Patterns

Implement in `src/pipelines/compute_structural_patterns.ts`:
1. Query clips matching context
2. Analyze scene timing, text density, cuts, etc.
3. Use LLM to generate summary
4. Store in `structural_pattern` table

## Awareness Level System

The database supports awareness-level reasoning:

- **A0 (Unaware):** No problem awareness
- **A1 (Problem Aware):** Knows the pain point
- **A2 (Solution Aware):** Knows solutions exist
- **A3 (Product Aware):** Knows your product
- **A4 (Most Aware):** Ready to act

Each clip tracks:
- `audience_awareness_code` - Starting level
- `target_awareness_code` - Intended ending level

This enables conditioning generation on awareness transitions.

## Style Presets

Built-in presets:

| Preset | Category | Aspect | Engine |
|--------|----------|--------|--------|
| napkin_sketch | whiteboard | 9:16 | motioncanvas |
| systems_blueprint | technical_diagram | 16:9 | motioncanvas |
| casey_overhead | overhead_view | 9:16 | runway |
| imessage_ui | ui_demo | 9:16 | motioncanvas |
| matrix_vibes | cinematic | 9:16 | pika |

## Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
pg_isready

# Test connection
psql $DATABASE_URL

# Reset database (CAUTION: destroys data)
npm run db:push
```

### Migration Errors

```bash
# Drop all tables and re-migrate (dev only)
npm run db:push

# Or manually:
psql $DATABASE_URL -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npm run db:migrate
```

### Scraping Failures

- **No transcript:** Not all videos have public captions
- **Rate limit:** Add delays in `youtube_scraper.ts`
- **Invalid URL:** Check URL format matches expected patterns

### Ingestion Failures

- **"Preset not found":** Run `npm run seed` first
- **"Clip already exists":** Duplicate URL; skip or delete existing
- **FK constraint:** Ensure dimension tables populated

## Development

### Run Tests

```bash
npm test
```

### Add New Migration

```bash
# 1. Edit src/db/schema.ts
# 2. Generate migration
npm run db:generate

# 3. Review migration file in migrations/
# 4. Apply
npm run db:migrate
```

### Code Style

- TypeScript strict mode enabled
- ESM modules (not CommonJS)
- Use Drizzle for all DB operations
- Error handling on all async operations
- Log operations for observability

## Performance Considerations

- **Connection pooling:** Max 10 connections (see `client.ts`)
- **Batch operations:** Use transactions for multiple inserts
- **Indexes:** Primary keys and unique constraints auto-indexed
- **Query optimization:** Use Drizzle's query builder for prepared statements

## Security Notes

- Never commit `.env` file
- Use connection pooling to prevent exhaustion
- Validate all external inputs before DB insertion
- Sanitize user-provided URLs in scraper
- Use parameterized queries (Drizzle does this automatically)

## Future Roadmap

- [ ] TikTok, Instagram Reels, X scrapers
- [ ] ML-based scene detection (not heuristics)
- [ ] Visual feature extraction (frame analysis)
- [ ] Embedding generation for RAG
- [ ] Structural pattern computation
- [ ] Real generation pipeline integration
- [ ] Web API for external access
- [ ] Admin UI (Drizzle Studio + custom views)

## License

MIT

## Contributing

1. Fork the repo
2. Create a feature branch
3. Make changes with tests
4. Run `npm test` and `npm run type-check`
5. Submit PR

## Support

- **Issues:** GitHub Issues
- **Docs:** See `/docs` directory
- **Schema:** `docs/schema.md`
- **Pipelines:** `docs/pipelines.md`

---

Built with TypeScript, Drizzle ORM, PostgreSQL, and Node.js 22+.
