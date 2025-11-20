# Database Schema Documentation

This document describes the database schema for the Visual Communication Database pipeline.

## Overview

The schema is organized into five logical groups:
1. **Awareness & Dimensions** - Taxonomies and enumerations
2. **Clips & Hierarchy** - Video content structure
3. **Labels, Metrics, Features** - Annotations and measurements
4. **Embeddings** - RAG-ready vector storage
5. **Pipelines & Patterns** - Generation system and learned patterns

## 1. Awareness & Dimensions

### `awareness_model`
Defines versions of awareness level taxonomies.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | TEXT | Model name (e.g., 'default') |
| version | INT | Version number |
| created_at | TIMESTAMP | Creation timestamp |

### `awareness_level`
Individual awareness levels within a model (A0, A1, A2, etc.).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| model_id | UUID | FK to awareness_model |
| code | SMALLINT | Numeric code (0..N) |
| key | TEXT | Level key ('A0', 'A1', etc.) |
| label | TEXT | Human-readable label |
| ordinal | SMALLINT | Ordering value |

**Unique constraint:** (model_id, code)

### `platform`
Video/content platforms.

| Column | Type | Description |
|--------|------|-------------|
| id | SMALLINT | Primary key |
| key | TEXT | Platform key ('yt_short', 'tiktok', etc.) |

### `aspect_ratio`
Video aspect ratios.

| Column | Type | Description |
|--------|------|-------------|
| id | SMALLINT | Primary key |
| key | TEXT | Ratio key ('9_16', '16_9', etc.) |
| width | INT | Width dimension |
| height | INT | Height dimension |

### `preset`
Visual style presets for generation.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| key | TEXT | Preset key ('napkin_sketch', etc.) |
| version | INT | Version number |
| name | TEXT | Display name |
| category | TEXT | Category ('whiteboard', 'ui_demo', etc.) |
| default_aspect_id | SMALLINT | FK to aspect_ratio |
| engine_target | TEXT | Target engine ('motioncanvas', 'pika', etc.) |
| created_at | TIMESTAMP | Creation timestamp |
| is_active | BOOL | Whether preset is active |

## 2. Clips and Structural Hierarchy

### `clip`
Top-level video/visual content unit.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| source_type | SMALLINT | 0=external, 1=generated |
| external_url | TEXT | URL for external clips |
| owner_project_id | UUID | Project/tenant ID |
| preset_id | UUID | FK to preset |
| platform_id | SMALLINT | FK to platform |
| aspect_id | SMALLINT | FK to aspect_ratio |
| awareness_model_id | UUID | FK to awareness_model |
| audience_awareness_code | SMALLINT | Starting awareness level |
| target_awareness_code | SMALLINT | Target awareness level |
| duration_s | REAL | Duration in seconds |
| language_code | CHAR(5) | Language code ('en-US') |
| is_reference | BOOL | Curated best-in-class flag |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Update timestamp |

**Unique constraint:** (source_type, external_url)

### `scene`
Subsections within a clip (hook, setup, mechanism, CTA).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| clip_id | UUID | FK to clip |
| index_in_clip | SMALLINT | Scene index (0..N-1) |
| start_s | REAL | Start time in seconds |
| end_s | REAL | End time in seconds |
| role | SMALLINT | 0=hook, 1=setup, 2=mechanism, 3=cta, 4=other |
| title | TEXT | Scene label |
| created_at | TIMESTAMP | Creation timestamp |

**Unique constraint:** (clip_id, index_in_clip)

### `text_segment`
Transcript segments within scenes.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| scene_id | UUID | FK to scene |
| index_in_scene | SMALLINT | Segment index |
| start_s | REAL | Start time in seconds |
| end_s | REAL | End time in seconds |
| speaker_role | SMALLINT | 0=voiceover, 1=on_screen, 2=other |
| text | TEXT | Transcript text |
| created_at | TIMESTAMP | Creation timestamp |

**Unique constraint:** (scene_id, index_in_scene)

## 3. Labels, Metrics, Features

### `clip_label`
Tags and labels for clips.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| clip_id | UUID | FK to clip |
| key | TEXT | Label key ('quality_tag', 'banger', etc.) |
| value | TEXT | Label value (optional) |
| source | SMALLINT | 0=human, 1=agent |
| created_at | TIMESTAMP | Creation timestamp |

### `clip_metric`
Performance metrics for clips.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| clip_id | UUID | FK to clip |
| key | TEXT | Metric key ('view_through_rate', etc.) |
| value_num | DOUBLE PRECISION | Numeric value |
| value_str | TEXT | String value |
| source | SMALLINT | 0=platform_import, 1=agent_estimate |
| created_at | TIMESTAMP | Creation timestamp |

### `scene_feature`
Computed features for scenes.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| scene_id | UUID | FK to scene |
| feature_key | TEXT | Feature key ('num_cuts', etc.) |
| feature_value | DOUBLE PRECISION | Feature value |
| created_at | TIMESTAMP | Creation timestamp |

## 4. Embeddings (RAG-Ready)

### `embedding`
Vector embeddings for retrieval.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| owner_type | SMALLINT | 0=clip, 1=scene, 2=text_segment |
| owner_id | UUID | ID of owning entity |
| modality | SMALLINT | 0=text, 1=visual |
| model_key | TEXT | Model identifier |
| awareness_model_id | UUID | FK to awareness_model (optional) |
| dim | INT | Vector dimension |
| vector | TEXT | Vector data (JSON if pgvector unavailable) |
| created_at | TIMESTAMP | Creation timestamp |

**Unique constraint:** (owner_type, owner_id, modality, model_key)

**Note:** Uses TEXT for vector storage; upgrade to `vector(dim)` type if pgvector extension is available.

## 5. Pipelines, Runs, Patterns

### `pipeline`
Generation pipeline definitions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| key | TEXT | Pipeline key |
| version | INT | Version number |
| graph_json | JSONB | Node graph definition |
| created_at | TIMESTAMP | Creation timestamp |
| is_active | BOOL | Whether pipeline is active |

### `generation_run`
Records of generation pipeline executions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| owner_project_id | UUID | Project/tenant ID |
| pipeline_id | UUID | FK to pipeline |
| pipeline_version | INT | Pipeline version used |
| input_text | TEXT | Input text |
| input_awareness_model_id | UUID | FK to awareness_model |
| input_audience_code | SMALLINT | Input awareness code |
| target_awareness_code | SMALLINT | Target awareness code |
| target_preset_id | UUID | FK to preset |
| target_platform_id | SMALLINT | FK to platform |
| target_duration_s | REAL | Target duration |
| output_clip_id | UUID | FK to clip (output) |
| status | SMALLINT | 0=success, 1=error, ... |
| error_code | TEXT | Error code if failed |
| created_at | TIMESTAMP | Creation timestamp |

### `run_metric`
Metrics from generation runs.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| run_id | UUID | FK to generation_run |
| key | TEXT | Metric key |
| value_num | DOUBLE PRECISION | Numeric value |
| value_str | TEXT | String value |
| created_at | TIMESTAMP | Creation timestamp |

### `structural_pattern`
Aggregated patterns learned from example clips.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| preset_id | UUID | FK to preset |
| awareness_model_id | UUID | FK to awareness_model |
| audience_awareness_code | SMALLINT | Audience level |
| target_awareness_code | SMALLINT | Target level |
| platform_id | SMALLINT | FK to platform |
| source_clip_ids | UUID[] | Array of example clip IDs |
| summary_text | TEXT | LLM-derived pattern description |
| pattern_json | JSONB | Aggregated statistics |
| created_at | TIMESTAMP | Creation timestamp |

## Indexes and Constraints

All tables use appropriate:
- **Primary keys:** UUID or SMALLINT
- **Foreign keys:** With cascade deletes where appropriate
- **Unique constraints:** To prevent duplicates
- **Timestamps:** For audit trails

## Data Types

- **UUID:** For primary keys of main entities
- **SMALLINT:** For enum-like values and small IDs
- **REAL:** For time measurements (seconds)
- **DOUBLE PRECISION:** For metrics and feature values
- **JSONB:** For flexible structured data
- **TEXT:** For variable-length strings
- **TIMESTAMP WITH TIME ZONE:** For timestamps
