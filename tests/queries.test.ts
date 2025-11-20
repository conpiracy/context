import { describe, it, expect } from 'vitest';
import * as queries from '../src/db/queries.js';

describe('Query Functions', () => {
  it('should export getExamplesForConditioning function', () => {
    expect(queries.getExamplesForConditioning).toBeDefined();
    expect(typeof queries.getExamplesForConditioning).toBe('function');
  });

  it('should export getStructuralPatternForContext function', () => {
    expect(queries.getStructuralPatternForContext).toBeDefined();
    expect(typeof queries.getStructuralPatternForContext).toBe('function');
  });

  it('should export getClipById function', () => {
    expect(queries.getClipById).toBeDefined();
    expect(typeof queries.getClipById).toBe('function');
  });

  it('should export listClips function', () => {
    expect(queries.listClips).toBeDefined();
    expect(typeof queries.listClips).toBe('function');
  });

  it('should export getDbStats function', () => {
    expect(queries.getDbStats).toBeDefined();
    expect(typeof queries.getDbStats).toBe('function');
  });

  // Note: Full integration tests would require a test database
  // These are basic structural tests to ensure the functions are properly exported
});
