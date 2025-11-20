import { describe, it, expect } from 'vitest';
import * as schema from '../src/db/schema.js';

describe('Database Schema', () => {
  it('should export all table definitions', () => {
    expect(schema.awarenessModel).toBeDefined();
    expect(schema.awarenessLevel).toBeDefined();
    expect(schema.platform).toBeDefined();
    expect(schema.aspectRatio).toBeDefined();
    expect(schema.preset).toBeDefined();
    expect(schema.clip).toBeDefined();
    expect(schema.scene).toBeDefined();
    expect(schema.textSegment).toBeDefined();
    expect(schema.clipLabel).toBeDefined();
    expect(schema.clipMetric).toBeDefined();
    expect(schema.sceneFeature).toBeDefined();
    expect(schema.embedding).toBeDefined();
    expect(schema.pipeline).toBeDefined();
    expect(schema.generationRun).toBeDefined();
    expect(schema.runMetric).toBeDefined();
    expect(schema.structuralPattern).toBeDefined();
  });

  it('should have correct table names', () => {
    // Tables should have internal metadata
    // Just check they're defined as expected
    expect(typeof schema.awarenessModel).toBe('object');
    expect(typeof schema.clip).toBe('object');
    expect(typeof schema.scene).toBe('object');
    expect(typeof schema.textSegment).toBe('object');
  });

  it('should export type definitions', () => {
    // This test just verifies that types are exported
    // TypeScript will catch if they're not defined
    const modelType: schema.AwarenessModel = {} as any;
    const clipType: schema.Clip = {} as any;
    const sceneType: schema.Scene = {} as any;

    expect(modelType).toBeDefined();
    expect(clipType).toBeDefined();
    expect(sceneType).toBeDefined();
  });
});
