import { YouTubeRawData } from './youtube_scraper.js';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

/**
 * Normalized clip data ready for database insertion
 */
export interface NormalizedClip {
  // Clip metadata
  clip: {
    sourceType: 0; // 0 = external
    externalUrl: string;
    ownerProjectId: string;
    presetKey: string;
    platformKey: string;
    aspectKey: string;
    awarenessModelKey: string;
    audienceAwarenessCode: number;
    targetAwarenessCode: number;
    durationS: number;
    languageCode: string;
    isReference: boolean;
  };

  // Scene breakdown
  scenes: Array<{
    indexInClip: number;
    startS: number;
    endS: number;
    role: number; // 0=hook, 1=setup, 2=mechanism, 3=cta, 4=other
    title: string;
    textSegments: Array<{
      indexInScene: number;
      startS: number;
      endS: number;
      speakerRole: number; // 0=voiceover, 1=on_screen, 2=other
      text: string;
    }>;
  }>;

  // Labels
  labels: Array<{
    key: string;
    value: string | null;
    source: number; // 0=human, 1=agent
  }>;

  // Metrics
  metrics: Array<{
    key: string;
    valueNum: number | null;
    valueStr: string | null;
    source: number; // 0=platform_import, 1=agent_estimate
  }>;
}

/**
 * Scene detection heuristics
 * In a real implementation, this would use more sophisticated analysis
 * (video cuts, topic changes, etc.)
 */
function detectScenes(
  transcript: YouTubeRawData['transcript'],
  totalDuration: number
): NormalizedClip['scenes'] {
  if (!transcript || transcript.length === 0) {
    return [];
  }

  const scenes: NormalizedClip['scenes'] = [];

  // Simple heuristic: create scenes based on time segments
  // First 10 seconds = hook
  // Middle = setup + mechanism
  // Last 5 seconds = CTA

  const hookEnd = Math.min(10, totalDuration * 0.2);
  const ctaStart = Math.max(totalDuration - 5, totalDuration * 0.85);

  let currentScene: NormalizedClip['scenes'][0] | null = null;
  let segmentIndex = 0;

  for (const entry of transcript) {
    const startS = entry.offset / 1000;
    const endS = (entry.offset + entry.duration) / 1000;

    // Determine role
    let role: number;
    let title: string;

    if (startS < hookEnd) {
      role = 0; // hook
      title = 'Hook';
    } else if (startS >= ctaStart) {
      role = 3; // cta
      title = 'Call to Action';
    } else if (startS < totalDuration * 0.5) {
      role = 1; // setup
      title = 'Setup';
    } else {
      role = 2; // mechanism
      title = 'Mechanism';
    }

    // Create new scene if role changes or no current scene
    if (!currentScene || currentScene.role !== role) {
      if (currentScene) {
        scenes.push(currentScene);
      }

      currentScene = {
        indexInClip: scenes.length,
        startS,
        endS,
        role,
        title,
        textSegments: [],
      };
      segmentIndex = 0;
    }

    // Add text segment to current scene
    currentScene.textSegments.push({
      indexInScene: segmentIndex++,
      startS,
      endS,
      speakerRole: 0, // assume voiceover
      text: entry.text,
    });

    currentScene.endS = endS;
  }

  // Add final scene
  if (currentScene) {
    scenes.push(currentScene);
  }

  return scenes;
}

/**
 * Infer preset from URL or content analysis
 * In production, this would use more sophisticated classification
 */
function inferPreset(data: YouTubeRawData): string {
  const url = data.url.toLowerCase();
  const transcriptText = data.transcript?.map((t) => t.text).join(' ').toLowerCase() || '';

  // Simple keyword matching
  if (
    transcriptText.includes('system') ||
    transcriptText.includes('architecture') ||
    transcriptText.includes('component')
  ) {
    return 'systems_blueprint';
  }

  if (transcriptText.includes('sketch') || transcriptText.includes('draw')) {
    return 'napkin_sketch';
  }

  if (url.includes('casey') || transcriptText.includes('overhead')) {
    return 'casey_overhead';
  }

  if (transcriptText.includes('message') || transcriptText.includes('chat')) {
    return 'imessage_ui';
  }

  // Default
  return 'napkin_sketch';
}

/**
 * Infer platform from URL
 */
function inferPlatform(url: string): string {
  const lower = url.toLowerCase();

  if (lower.includes('youtube.com/shorts') || lower.includes('youtu.be')) {
    return 'yt_short';
  }
  if (lower.includes('tiktok.com')) {
    return 'tiktok';
  }
  if (lower.includes('instagram.com/reel')) {
    return 'reel';
  }
  if (lower.includes('x.com') || lower.includes('twitter.com')) {
    return 'x';
  }

  // Default to YouTube short
  return 'yt_short';
}

/**
 * Infer aspect ratio from platform
 */
function inferAspectRatio(platform: string): string {
  switch (platform) {
    case 'yt_short':
    case 'tiktok':
    case 'reel':
      return '9_16'; // vertical
    case 'deck':
      return '16_9'; // horizontal
    default:
      return '9_16';
  }
}

/**
 * Normalize raw YouTube data into database-ready format
 */
export function normalizeYouTubeClip(
  rawData: YouTubeRawData,
  ownerProjectId: string,
  options?: {
    awarenessModelKey?: string;
    audienceCode?: number;
    targetCode?: number;
    isReference?: boolean;
  }
): NormalizedClip {
  const platform = inferPlatform(rawData.url);
  const preset = inferPreset(rawData);
  const aspect = inferAspectRatio(platform);

  const normalized: NormalizedClip = {
    clip: {
      sourceType: 0, // external
      externalUrl: rawData.url,
      ownerProjectId,
      presetKey: preset,
      platformKey: platform,
      aspectKey: aspect,
      awarenessModelKey: options?.awarenessModelKey || 'default',
      audienceAwarenessCode: options?.audienceCode ?? 0,
      targetAwarenessCode: options?.targetCode ?? 2,
      durationS: rawData.duration || 0,
      languageCode: 'en-US',
      isReference: options?.isReference ?? false,
    },
    scenes: detectScenes(rawData.transcript || [], rawData.duration || 0),
    labels: [
      {
        key: 'source',
        value: 'youtube',
        source: 1, // agent
      },
    ],
    metrics: [],
  };

  // Add error label if scraping failed
  if (rawData.error) {
    normalized.labels.push({
      key: 'scrape_error',
      value: rawData.error,
      source: 1,
    });
  }

  return normalized;
}

/**
 * Save normalized clip data to disk
 */
export async function saveNormalizedClip(
  normalized: NormalizedClip,
  outputDir: string = './data/processed'
): Promise<string> {
  const presetDir = join(outputDir, normalized.clip.presetKey);
  await mkdir(presetDir, { recursive: true });

  const clipId = randomUUID();
  const filename = `${clipId}.json`;
  const filepath = join(presetDir, filename);

  await writeFile(filepath, JSON.stringify(normalized, null, 2), 'utf-8');

  console.log(`💾 Saved normalized clip to ${filepath}`);
  return filepath;
}
