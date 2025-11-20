import { YoutubeTranscript } from 'youtube-transcript';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

/**
 * Raw scraped data from YouTube
 */
export interface YouTubeRawData {
  videoId: string;
  url: string;
  title?: string;
  description?: string;
  duration?: number;
  transcript?: Array<{
    text: string;
    offset: number; // milliseconds
    duration: number; // milliseconds
  }>;
  scrapedAt: string;
  error?: string;
}

/**
 * Extract video ID from various YouTube URL formats
 */
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\?\/]+)/,
    /youtube\.com\/embed\/([^&\?\/]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Scrape YouTube video transcript and metadata
 *
 * NOTE: This uses youtube-transcript which scrapes from publicly available
 * captions/transcripts. Always respect YouTube's Terms of Service and
 * rate limits.
 */
export async function scrapeYouTubeVideo(url: string): Promise<YouTubeRawData> {
  const videoId = extractVideoId(url);

  if (!videoId) {
    throw new Error(`Invalid YouTube URL: ${url}`);
  }

  const rawData: YouTubeRawData = {
    videoId,
    url,
    scrapedAt: new Date().toISOString(),
  };

  try {
    // Fetch transcript
    const transcriptData = await YoutubeTranscript.fetchTranscript(videoId);

    rawData.transcript = transcriptData.map((entry) => ({
      text: entry.text,
      offset: entry.offset,
      duration: entry.duration || 0,
    }));

    // Calculate total duration from transcript
    if (rawData.transcript.length > 0) {
      const lastEntry = rawData.transcript[rawData.transcript.length - 1];
      rawData.duration = (lastEntry.offset + lastEntry.duration) / 1000; // convert to seconds
    }

    console.log(`✓ Scraped transcript for ${videoId} (${rawData.transcript.length} segments)`);
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.warn(`⚠ Failed to scrape transcript for ${videoId}: ${errorMsg}`);
    rawData.error = errorMsg;
    rawData.transcript = [];
  }

  return rawData;
}

/**
 * Save raw scraped data to disk
 */
export async function saveRawData(
  data: YouTubeRawData,
  outputDir: string = './data/raw/youtube'
): Promise<string> {
  await mkdir(outputDir, { recursive: true });

  const filename = `${data.videoId}_${Date.now()}.json`;
  const filepath = join(outputDir, filename);

  await writeFile(filepath, JSON.stringify(data, null, 2), 'utf-8');

  console.log(`💾 Saved raw data to ${filepath}`);
  return filepath;
}

/**
 * Batch scrape multiple YouTube videos
 */
export async function scrapeYouTubeVideos(
  urls: string[],
  saveToFile: boolean = true
): Promise<YouTubeRawData[]> {
  const results: YouTubeRawData[] = [];

  for (const url of urls) {
    try {
      console.log(`\n🔍 Scraping: ${url}`);
      const data = await scrapeYouTubeVideo(url);
      results.push(data);

      if (saveToFile) {
        await saveRawData(data);
      }

      // Be nice to YouTube - add delay between requests
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`❌ Failed to scrape ${url}:`, error);
      results.push({
        videoId: extractVideoId(url) || 'unknown',
        url,
        scrapedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return results;
}
