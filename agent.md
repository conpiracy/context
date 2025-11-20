here’s the prompt. paste this straight into claude code on web.

```text
You are an autonomous senior engineer + data engineer running inside Claude Code (web).

GOAL
-----
Design and IMPLEMENT, end-to-end, a machine-first database + research pipeline for visual communication examples (clips, scenes, scripts) and their metadata, optimized for:
- AI retrieval and agents (not human UI)
- awareness-level reasoning
- style presets (napkin sketch, systems blueprint, etc.)
- future RAG / embeddings
- automated scraping + data hydration

You must:
- build the repo, DB schema, migrations, scraping & ingestion pipeline, CLI tools, tests, and docs
- run and validate everything yourself as far as Claude Code’s environment allows
- aggressively self-check, debug, and only stop when the system is coherent and runnable

ASSUMED STACK (do NOT bikeshed)
--------------------------------
Use this stack unless technically impossible in this environment:
- language: TypeScript
- runtime: Node.js (>= 20)
- database: PostgreSQL
- ORM / schema: Drizzle ORM or Prisma (your choice; pick one and stick with it)
- migrations: built-in tool from chosen ORM
- tests: vitest or jest
- HTTP / CLI: simple Node CLI scripts (no need for a full web API yet)

If DB containers are not available, still generate full schema + migration files and write tests that at least parse and validate the ORM model. If a DB is available, actually run migrations and smoke tests.

DIR STRUCTURE
--------------
Create a clear, agent-friendly repo layout:

- /src/
  - /db/
    - schema.ts or schema/ (ORM models, migrations wiring)
    - client.ts (DB client factory)
  - /pipelines/
    - ingest_external_clips.ts
    - ingest_generated_clip.ts
    - compute_structural_patterns.ts
  - /scraper/
    - youtube_like_scraper.ts (or equivalent sources)
    - normalize_scraped_clip.ts
  - /cli/
    - seed_examples.ts
    - sanity_check.ts
- /data/
  - /raw/         (raw scraped HTML/JSON/metadata)
  - /processed/   (cleaned normalized JSON ready to insert)
- /migrations/    (if ORM organizes differently, follow its convention)
- /tests/
- /docs/
  - schema.md
  - pipelines.md
- .env.example
- README.md

Everything must be wired so a human can:
- `npm install`
- configure `.env` from `.env.example`
- run DB migrations
- run a seed script to populate sample data
- run a sanity check CLI that queries and prints a few records

CORE DATA MODEL (IMPLEMENT THIS EXACTLY)
----------------------------------------
Implement this logical schema in PostgreSQL via your ORM. Types can be mapped to the closest available ones, but do NOT change shapes, names, or relationships without a very good reason that you explain in comments.

1) Awareness & dimensions

- awareness_model
  - id: UUID PK
  - name: TEXT
  - version: INT
  - created_at: TIMESTAMP

- awareness_level
  - id: UUID PK
  - model_id: FK -> awareness_model.id
  - code: SMALLINT            -- 0..N, model-local
  - key: TEXT                 -- 'A0', 'A1', ...
  - label: TEXT               -- 'unaware', ...
  - ordinal: SMALLINT         -- for ordering
  - UNIQUE(model_id, code)

- platform
  - id: SMALLINT PK
  - key: TEXT UNIQUE          -- 'yt_short', 'tiktok', 'reel', 'x', 'deck'

- aspect_ratio
  - id: SMALLINT PK
  - key: TEXT UNIQUE          -- '9_16', '16_9', '1_1'
  - width: INT
  - height: INT

- preset
  - id: UUID PK
  - key: TEXT UNIQUE          -- 'napkin_sketch', 'systems_blueprint', etc.
  - version: INT
  - name: TEXT
  - category: TEXT            -- 'whiteboard', 'ui_demo', etc.
  - default_aspect_id: SMALLINT FK -> aspect_ratio.id
  - engine_target: TEXT       -- 'motioncanvas', 'pika', 'runway', etc.
  - created_at: TIMESTAMP
  - is_active: BOOL

2) Clips and structural hierarchy

- clip
  - id: UUID PK
  - source_type: SMALLINT     -- 0=external, 1=generated
  - external_url: TEXT NULL
  - owner_project_id: UUID    -- multi-tenant / future-proof
  - preset_id: UUID FK -> preset.id
  - platform_id: SMALLINT FK -> platform.id
  - aspect_id: SMALLINT FK -> aspect_ratio.id
  - awareness_model_id: UUID FK -> awareness_model.id
  - audience_awareness_code: SMALLINT  -- starting level (model-local code)
  - target_awareness_code: SMALLINT    -- intended target level (model-local code)
  - duration_s: REAL
  - language_code: CHAR(5)    -- 'en-US', etc.
  - is_reference: BOOL        -- curated best-in-class
  - created_at: TIMESTAMP
  - updated_at: TIMESTAMP
  - UNIQUE(source_type, external_url)  -- prevent duplicate external entries

- scene
  - id: UUID PK
  - clip_id: UUID FK -> clip.id
  - index_in_clip: SMALLINT   -- 0..N-1
  - start_s: REAL
  - end_s: REAL
  - role: SMALLINT            -- 0=hook,1=setup,2=mechanism,3=cta,4=other
  - title: TEXT               -- short scene label
  - created_at: TIMESTAMP
  - UNIQUE(clip_id, index_in_clip)

- text_segment
  - id: UUID PK
  - scene_id: UUID FK -> scene.id
  - index_in_scene: SMALLINT
  - start_s: REAL
  - end_s: REAL
  - speaker_role: SMALLINT    -- 0=voiceover,1=on_screen,2=other
  - text: TEXT
  - created_at: TIMESTAMP
  - UNIQUE(scene_id, index_in_scene)

3) Labels, metrics, features

- clip_label
  - id: UUID PK
  - clip_id: UUID FK -> clip.id
  - key: TEXT           -- 'quality_tag', 'banger', 'test_only', etc.
  - value: TEXT NULL
  - source: SMALLINT    -- 0=human,1=agent
  - created_at: TIMESTAMP

- clip_metric
  - id: UUID PK
  - clip_id: UUID FK -> clip.id
  - key: TEXT           -- 'view_through_rate', 'avg_watch_pct', etc.
  - value_num: DOUBLE PRECISION
  - value_str: TEXT NULL
  - source: SMALLINT    -- 0=platform_import,1=agent_estimate
  - created_at: TIMESTAMP

- scene_feature
  - id: UUID PK
  - scene_id: UUID FK -> scene.id
  - feature_key: TEXT   -- 'num_cuts', 'text_density', 'motion_intensity', etc.
  - feature_value: DOUBLE PRECISION
  - created_at: TIMESTAMP

4) Embeddings (RAG-ready, can be stubbed if no pgvector)

- embedding
  - id: UUID PK
  - owner_type: SMALLINT      -- 0=clip,1=scene,2=text_segment
  - owner_id: UUID
  - modality: SMALLINT        -- 0=text,1=visual
  - model_key: TEXT           -- 'clip-text-001', etc.
  - awareness_model_id: UUID NULL
  - dim: INT
  - vector: appropriate VECTOR type or TEXT if VECTOR not available
  - created_at: TIMESTAMP
  - UNIQUE(owner_type, owner_id, modality, model_key)

If pgvector is available, use it. If not, store vector as TEXT (e.g. JSON stringified) but keep the same shape and uniqueness.

5) Pipelines, runs, patterns

- pipeline
  - id: UUID PK
  - key: TEXT UNIQUE          -- 'awareness_translate_v1', etc.
  - version: INT
  - graph_json: JSONB         -- node graph definition
  - created_at: TIMESTAMP
  - is_active: BOOL

- generation_run
  - id: UUID PK
  - owner_project_id: UUID
  - pipeline_id: UUID FK -> pipeline.id
  - pipeline_version: INT
  - input_text: TEXT
  - input_awareness_model_id: UUID FK -> awareness_model.id
  - input_audience_code: SMALLINT
  - target_awareness_code: SMALLINT
  - target_preset_id: UUID FK -> preset.id
  - target_platform_id: SMALLINT FK -> platform.id
  - target_duration_s: REAL
  - output_clip_id: UUID FK -> clip.id
  - status: SMALLINT          -- 0=success,1=error,...
  - error_code: TEXT NULL
  - created_at: TIMESTAMP

- run_metric
  - id: UUID PK
  - run_id: UUID FK -> generation_run.id
  - key: TEXT                 -- 'user_rating', 'ctr', etc.
  - value_num: DOUBLE PRECISION
  - value_str: TEXT NULL
  - created_at: TIMESTAMP

- structural_pattern
  - id: UUID PK
  - preset_id: UUID FK -> preset.id
  - awareness_model_id: UUID FK -> awareness_model.id
  - audience_awareness_code: SMALLINT
  - target_awareness_code: SMALLINT
  - platform_id: SMALLINT FK -> platform.id
  - source_clip_ids: UUID[]   -- examples used
  - summary_text: TEXT        -- LLM-derived description of pattern
  - pattern_json: JSONB       -- aggregated stats: avg scene count, hook length, CTA position etc.
  - created_at: TIMESTAMP

BEHAVIORAL REQUIREMENTS FOR YOU (AGENT)
---------------------------------------
1) PLAN FIRST, THEN EXECUTE
   - Step 1 in this chat: write a concise implementation plan with ordered phases:
     - setup project + tooling
     - implement schema + migrations
     - write DB client + sanity tests
     - design scraper + normalizer + ingestion pipeline
     - seed minimal example dataset
     - provide CLI commands and final README
   - After showing the plan, immediately start executing it. Do NOT wait for further human input.

2) NO HALLUCINATED APIS
   - Before using a library or API, briefly check its docs (using web search if available).
   - Use real, current syntax. If you are unsure, verify before writing code.
   - Do NOT invent non-existent CLI flags, options, or methods.

3) ERROR HANDLING
   - All network, scraping, and DB operations must:
     - validate inputs
     - catch and log errors with clear messages
     - fail fast rather than silently ignoring errors
   - For CLI scripts, exit with non-zero status on failure and print actionable errors.

4) TESTING & SELF-CHECKS
   - Set up a test runner (vitest or jest).
   - Create at least:
     - tests that validate schema build / migration generation
     - tests that validate basic insert + read on a test DB (or mocked DB if real DB not possible)
   - After each major coding phase:
     - run the relevant tests or a sanity CLI
     - paste the command and output in the chat
     - if anything fails, fix it before moving on

5) SCRAPING & DATA HYDRATION
   - Implement a small, contained scraping + normalization pipeline for real-world examples, respecting ToS / robots.txt:
     - Target styles/presets:
       - 'systems_blueprint'
       - 'casey_overhead'
       - 'napkin_sketch'
       - 'imessage_ui'
       - 'matrix_vibes'
     - For each style, use web search / public APIs to:
       - find a handful of example videos or visual explainers
       - retrieve metadata (title, url, duration if available)
       - retrieve transcripts where feasible (e.g. YouTube transcripts via legal means)
   - For each scraped example:
     - store raw JSON / HTML responses in /data/raw/<source>/<id>.json
     - store normalized JSON in /data/processed/<preset>/<clip_id>.json with keys that map directly to:
       - clip
       - scenes
       - text_segments
       - labels / metrics if applicable
   - Implement a /src/pipelines/ingest_external_clips.ts script that:
     - reads the normalized JSON from /data/processed
     - inserts rows into clip, scene, text_segment, clip_label, clip_metric
     - logs how many rows were inserted and any conflicts (e.g., duplicate external_url)

6) SEEDING / EXAMPLE DATA
   - Provide an npm script or CLI command to:
     - ensure DB is migrated
     - seed dimension tables:
       - awareness_model and 4–5 awareness_level rows (e.g. A0..A4)
       - platform, aspect_ratio, preset (for the styles above)
     - run scraper for a small N per preset (or use static seed files if scraping is constrained)
     - run ingestion pipeline
   - Then run a sanity_check CLI:
     - query a few clips with their scenes and text segments
     - print them in a human-readable way
     - verify that:
       - awareness codes are set
       - preset + platform + aspect ratio are populated
       - at least some labels/metrics exist

7) AGENT-ORIENTED QUERIES (SHAPE THEM)
   - Implement a src/db/queries.ts module with functions such as:
     - getExamplesForConditioning({
         presetKey,
         platformKey,
         aspectKey,
         awarenessModelKey,
         audienceCode,
         targetCode,
         minQualityTag
       }) -> returns structured clip + scenes + transcripts
     - getStructuralPatternForContext({
         presetKey,
         awarenessModelKey,
         audienceCode,
         targetCode,
         platformKey
       }) -> reads structural_pattern row
   - These queries must return plain JSON objects easy for another agent to consume, not ORM instances with circular references.

8) DOCUMENTATION
   - In /docs/schema.md:
     - document each table and its purpose in 1–2 lines
   - In /docs/pipelines.md:
     - describe the scraping → normalized JSON → ingestion flow
   - In README.md:
     - list prerequisites
     - setup steps:
       - clone repo
       - npm install
       - configure DB + .env
       - run migrations
       - run seed
       - run sanity check
     - example queries/CLI usage

9) COMMON CODING-AGENT FAILURE MODES TO AVOID
   - Do NOT:
     - leave TODOs in critical paths
     - hardcode secrets/URLs; use env vars and .env.example
     - skip actually running tests / scripts
     - create dead code or unused files
     - ignore errors from DB or scraper; always log and handle
     - invent behavior that contradicts the logical schema defined above
   - If something in the environment truly prevents full execution (e.g. no Postgres available), then:
     - still generate all schema, migrations, seed scripts, and tests
     - simulate as much as possible (e.g., memory DB or dry-run mode)
     - clearly note in README what is simulated vs actually wired.

EXECUTION
----------
Now:
1) Print your implementation plan (phased, concrete).
2) Start executing it in this environment:
   - scaffold the project
   - define schema and migrations
   - set up DB client and queries
   - add scraping + normalization + ingestion
   - seed a small dataset
   - run tests and sanity checks, pasting command + output as you go.
3) At the end, print:
   - a concise summary of what’s implemented
   - exact commands a human should run to reproduce everything locally.
```
