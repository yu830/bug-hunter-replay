import { describe, expect, test } from 'vitest';

import {
  canExecuteAction,
  shouldExploreStateDepth,
  shouldQueueNextState,
  validateBoundedBfsLimits
} from '../src/crawler/bounded_bfs.js';

describe('bounded BFS limits', () => {
  test('validates positive maxDepth and maxActions values', () => {
    expect(validateBoundedBfsLimits({ maxDepth: 1, maxActions: 1 })).toEqual({
      maxDepth: 1,
      maxActions: 1
    });
    expect(() => validateBoundedBfsLimits({ maxDepth: 0, maxActions: 1 })).toThrow('maxDepth');
    expect(() => validateBoundedBfsLimits({ maxDepth: 1, maxActions: 0 })).toThrow('maxActions');
  });

  test('allows exploration only below maxDepth', () => {
    expect(shouldExploreStateDepth(0, 2)).toBe(true);
    expect(shouldExploreStateDepth(1, 2)).toBe(true);
    expect(shouldExploreStateDepth(2, 2)).toBe(false);
  });

  test('queues child states only while action depth stays below maxDepth', () => {
    expect(shouldQueueNextState(1, 2)).toBe(true);
    expect(shouldQueueNextState(2, 2)).toBe(false);
  });

  test('allows action execution only below maxActions', () => {
    expect(canExecuteAction(0, 2)).toBe(true);
    expect(canExecuteAction(1, 2)).toBe(true);
    expect(canExecuteAction(2, 2)).toBe(false);
  });
});
