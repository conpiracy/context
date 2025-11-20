CREATE TABLE IF NOT EXISTS "aspect_ratio" (
	"id" smallint PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	CONSTRAINT "aspect_ratio_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "awareness_level" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"model_id" uuid NOT NULL,
	"code" smallint NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"ordinal" smallint NOT NULL,
	CONSTRAINT "awareness_level_model_id_code_unique" UNIQUE("model_id","code")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "awareness_model" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "clip" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_type" smallint NOT NULL,
	"external_url" text,
	"owner_project_id" uuid NOT NULL,
	"preset_id" uuid NOT NULL,
	"platform_id" smallint NOT NULL,
	"aspect_id" smallint NOT NULL,
	"awareness_model_id" uuid NOT NULL,
	"audience_awareness_code" smallint NOT NULL,
	"target_awareness_code" smallint NOT NULL,
	"duration_s" real NOT NULL,
	"language_code" char(5) NOT NULL,
	"is_reference" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clip_source_type_external_url_unique" UNIQUE("source_type","external_url")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "clip_label" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clip_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value" text,
	"source" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "clip_metric" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clip_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value_num" double precision,
	"value_str" text,
	"source" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "embedding" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_type" smallint NOT NULL,
	"owner_id" uuid NOT NULL,
	"modality" smallint NOT NULL,
	"model_key" text NOT NULL,
	"awareness_model_id" uuid,
	"dim" integer NOT NULL,
	"vector" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "embedding_owner_type_owner_id_modality_model_key_unique" UNIQUE("owner_type","owner_id","modality","model_key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "generation_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_project_id" uuid NOT NULL,
	"pipeline_id" uuid NOT NULL,
	"pipeline_version" integer NOT NULL,
	"input_text" text NOT NULL,
	"input_awareness_model_id" uuid NOT NULL,
	"input_audience_code" smallint NOT NULL,
	"target_awareness_code" smallint NOT NULL,
	"target_preset_id" uuid NOT NULL,
	"target_platform_id" smallint NOT NULL,
	"target_duration_s" real NOT NULL,
	"output_clip_id" uuid,
	"status" smallint NOT NULL,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pipeline" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"version" integer NOT NULL,
	"graph_json" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "pipeline_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "platform" (
	"id" smallint PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	CONSTRAINT "platform_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "preset" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"version" integer NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"default_aspect_id" smallint,
	"engine_target" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "preset_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "run_metric" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value_num" double precision,
	"value_str" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scene" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clip_id" uuid NOT NULL,
	"index_in_clip" smallint NOT NULL,
	"start_s" real NOT NULL,
	"end_s" real NOT NULL,
	"role" smallint NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scene_clip_id_index_in_clip_unique" UNIQUE("clip_id","index_in_clip")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scene_feature" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scene_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"feature_value" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "structural_pattern" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"preset_id" uuid NOT NULL,
	"awareness_model_id" uuid NOT NULL,
	"audience_awareness_code" smallint NOT NULL,
	"target_awareness_code" smallint NOT NULL,
	"platform_id" smallint NOT NULL,
	"source_clip_ids" uuid[] NOT NULL,
	"summary_text" text NOT NULL,
	"pattern_json" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "text_segment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scene_id" uuid NOT NULL,
	"index_in_scene" smallint NOT NULL,
	"start_s" real NOT NULL,
	"end_s" real NOT NULL,
	"speaker_role" smallint NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "text_segment_scene_id_index_in_scene_unique" UNIQUE("scene_id","index_in_scene")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "awareness_level" ADD CONSTRAINT "awareness_level_model_id_awareness_model_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."awareness_model"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "clip" ADD CONSTRAINT "clip_preset_id_preset_id_fk" FOREIGN KEY ("preset_id") REFERENCES "public"."preset"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "clip" ADD CONSTRAINT "clip_platform_id_platform_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platform"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "clip" ADD CONSTRAINT "clip_aspect_id_aspect_ratio_id_fk" FOREIGN KEY ("aspect_id") REFERENCES "public"."aspect_ratio"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "clip" ADD CONSTRAINT "clip_awareness_model_id_awareness_model_id_fk" FOREIGN KEY ("awareness_model_id") REFERENCES "public"."awareness_model"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "clip_label" ADD CONSTRAINT "clip_label_clip_id_clip_id_fk" FOREIGN KEY ("clip_id") REFERENCES "public"."clip"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "clip_metric" ADD CONSTRAINT "clip_metric_clip_id_clip_id_fk" FOREIGN KEY ("clip_id") REFERENCES "public"."clip"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "embedding" ADD CONSTRAINT "embedding_awareness_model_id_awareness_model_id_fk" FOREIGN KEY ("awareness_model_id") REFERENCES "public"."awareness_model"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "generation_run" ADD CONSTRAINT "generation_run_pipeline_id_pipeline_id_fk" FOREIGN KEY ("pipeline_id") REFERENCES "public"."pipeline"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "generation_run" ADD CONSTRAINT "generation_run_input_awareness_model_id_awareness_model_id_fk" FOREIGN KEY ("input_awareness_model_id") REFERENCES "public"."awareness_model"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "generation_run" ADD CONSTRAINT "generation_run_target_preset_id_preset_id_fk" FOREIGN KEY ("target_preset_id") REFERENCES "public"."preset"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "generation_run" ADD CONSTRAINT "generation_run_target_platform_id_platform_id_fk" FOREIGN KEY ("target_platform_id") REFERENCES "public"."platform"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "generation_run" ADD CONSTRAINT "generation_run_output_clip_id_clip_id_fk" FOREIGN KEY ("output_clip_id") REFERENCES "public"."clip"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "preset" ADD CONSTRAINT "preset_default_aspect_id_aspect_ratio_id_fk" FOREIGN KEY ("default_aspect_id") REFERENCES "public"."aspect_ratio"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "run_metric" ADD CONSTRAINT "run_metric_run_id_generation_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."generation_run"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "scene" ADD CONSTRAINT "scene_clip_id_clip_id_fk" FOREIGN KEY ("clip_id") REFERENCES "public"."clip"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "scene_feature" ADD CONSTRAINT "scene_feature_scene_id_scene_id_fk" FOREIGN KEY ("scene_id") REFERENCES "public"."scene"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "structural_pattern" ADD CONSTRAINT "structural_pattern_preset_id_preset_id_fk" FOREIGN KEY ("preset_id") REFERENCES "public"."preset"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "structural_pattern" ADD CONSTRAINT "structural_pattern_awareness_model_id_awareness_model_id_fk" FOREIGN KEY ("awareness_model_id") REFERENCES "public"."awareness_model"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "structural_pattern" ADD CONSTRAINT "structural_pattern_platform_id_platform_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platform"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "text_segment" ADD CONSTRAINT "text_segment_scene_id_scene_id_fk" FOREIGN KEY ("scene_id") REFERENCES "public"."scene"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
