import { describe, expect, test } from 'vitest';

import { createCliProgram, normalizeCliArgv } from '../../src/cli/index.js';

describe('bug-hunter CLI', () => {
  test('prints help with the run, smoke, and diff commands', () => {
    const program = createCliProgram();

    expect(program.helpInformation()).toContain('run|scan [options] <url>');
    expect(program.helpInformation()).toContain('smoke [options] <url>');
    expect(program.helpInformation()).toContain('diff [options] <baseline-report-json> <current-report-json>');
  });

  test('exposes the package version', () => {
    const program = createCliProgram();

    expect(program.version()).toBe('0.0.0');
  });

  test('removes a pnpm forwarded argument separator', () => {
    expect(normalizeCliArgv(['node', 'index.ts', '--', '--help'])).toEqual([
      'node',
      'index.ts',
      '--help'
    ]);
  });
});
