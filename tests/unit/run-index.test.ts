import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import { parseRunIndexJson, readRunIndex, RUN_INDEX_SCHEMA_VERSION, updateRunIndex } from '../../src/report/run_index.js';
import type { BugHunterReport } from '../../src/types/report.js';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })));
  temporaryDirectories.length = 0;
});

describe('run index writer', () => {
  test('normalizes older local index entries without target or grouped artifact paths', () => {
    const index = parseRunIndexJson(
      JSON.stringify({
        schemaVersion: RUN_INDEX_SCHEMA_VERSION,
        updatedAt: '2026-07-05T00:00:02.000Z',
        runs: [
          {
            runId: 'legacy-index-run',
            mode: 'scan',
            startUrl: 'https://example.com',
            startedAt: '2026-07-05T00:00:00.000Z',
            endedAt: '2026-07-05T00:00:01.000Z',
            issuesFound: 1,
            actionsDiscovered: 1,
            actionsExecuted: 1,
            networkEventsCaptured: 2,
            reportJsonPath: 'reports/legacy/report.json',
            reportMarkdownPath: 'reports/legacy/report.md',
            reportHtmlPath: 'reports/legacy/report.html',
            reproSpecPath: 'reports/legacy/repro.spec.ts'
          }
        ]
      }),
      'legacy-index.json'
    );

    expect(index.runs[0]).toMatchObject({
      runId: 'legacy-index-run',
      target: 'https://example.com',
      artifactPaths: {
        reportJsonPath: 'reports/legacy/report.json',
        reportMarkdownPath: 'reports/legacy/report.md',
        reportHtmlPath: 'reports/legacy/report.html',
        reproSpecPath: 'reports/legacy/repro.spec.ts'
      }
    });
  });

  test('creates reports/index.json when it does not exist', async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), 'bug-hunter-index-create-'));
    temporaryDirectories.push(outputRoot);
    const report = reportFixture({ config: { ...baseConfig(outputRoot), output: outputRoot } });

    const index = await updateRunIndex(report, 'scan', {
      updatedAt: '2026-07-05T00:00:02.000Z'
    });
    const persisted = await readRunIndex(join(outputRoot, 'index.json'));

    expect(index).toEqual(persisted);
    expect(persisted).toMatchObject({
      schemaVersion: RUN_INDEX_SCHEMA_VERSION,
      updatedAt: '2026-07-05T00:00:02.000Z',
      runs: [
        {
          runId: report.runId,
          mode: 'scan',
          target: report.startUrl,
          startUrl: report.startUrl,
          startedAt: report.startedAt,
          endedAt: report.endedAt,
          issuesFound: report.summary.issuesFound,
          actionsDiscovered: report.summary.actionsDiscovered,
          actionsExecuted: report.summary.actionsExecuted,
          networkEventsCaptured: report.summary.networkEventsCaptured,
          artifactPaths: {
            reportJsonPath: report.artifacts.reportJsonPath,
            reportMarkdownPath: report.artifacts.reportMarkdownPath,
            reportHtmlPath: report.artifacts.reportHtmlPath,
            reproSpecPath: report.artifacts.reproSpecPath
          },
          reportJsonPath: report.artifacts.reportJsonPath,
          reportMarkdownPath: report.artifacts.reportMarkdownPath,
          reportHtmlPath: report.artifacts.reportHtmlPath,
          reproSpecPath: report.artifacts.reproSpecPath
        }
      ]
    });
  });

  test('replaces an existing runId instead of appending duplicates', async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), 'bug-hunter-index-replace-'));
    temporaryDirectories.push(outputRoot);
    const first = reportFixture({ config: { ...baseConfig(outputRoot), output: outputRoot } });
    const second = reportFixture({
      config: { ...baseConfig(outputRoot), output: outputRoot },
      summary: {
        actionsDiscovered: 4,
        actionsExecuted: 3,
        issuesFound: 2,
        networkEventsCaptured: 8
      },
      artifacts: {
        ...first.artifacts,
        reportJsonPath: join(outputRoot, first.runId, 'replacement-report.json'),
        tracePath: join(outputRoot, first.runId, 'traces', 'trace.zip')
      }
    });

    await updateRunIndex(first, 'scan', { updatedAt: '2026-07-05T00:00:02.000Z' });
    const replaced = await updateRunIndex(second, 'smoke', {
      updatedAt: '2026-07-05T00:00:03.000Z'
    });

    expect(replaced.runs).toHaveLength(1);
    expect(replaced.runs[0]).toMatchObject({
      runId: first.runId,
      mode: 'smoke',
      target: second.startUrl,
      issuesFound: 2,
      actionsDiscovered: 4,
      actionsExecuted: 3,
      networkEventsCaptured: 8,
      artifactPaths: {
        reportJsonPath: join(outputRoot, first.runId, 'replacement-report.json'),
        reportMarkdownPath: second.artifacts.reportMarkdownPath,
        reportHtmlPath: second.artifacts.reportHtmlPath,
        reproSpecPath: second.artifacts.reproSpecPath,
        tracePath: join(outputRoot, first.runId, 'traces', 'trace.zip')
      },
      reportJsonPath: join(outputRoot, first.runId, 'replacement-report.json'),
      tracePath: join(outputRoot, first.runId, 'traces', 'trace.zip')
    });
  });
});

function reportFixture(overrides: Partial<BugHunterReport> = {}): BugHunterReport {
  const output = overrides.config?.output ?? './reports';

  return {
    schemaVersion: 1,
    mode: 'scan',
    runId: '2026-07-05_000000_example-com',
    startUrl: 'https://example.com',
    startedAt: '2026-07-05T00:00:00.000Z',
    endedAt: '2026-07-05T00:00:01.000Z',
    config: baseConfig(output),
    summary: {
      actionsDiscovered: 1,
      actionsExecuted: 1,
      issuesFound: 1,
      networkEventsCaptured: 2
    },
    visitedPages: ['https://example.com'],
    actions: [],
    issues: [],
    events: [],
    networkEvents: [],
    artifacts: {
      reportJsonPath: join(output, '2026-07-05_000000_example-com', 'report.json'),
      reportMarkdownPath: join(output, '2026-07-05_000000_example-com', 'report.md'),
      reportHtmlPath: join(output, '2026-07-05_000000_example-com', 'report.html'),
      reproSpecPath: join(output, '2026-07-05_000000_example-com', 'repro.spec.ts'),
      screenshots: []
    },
    ...overrides
  };
}

function baseConfig(output: string): BugHunterReport['config'] {
  return {
    maxDepth: 1,
    maxActions: 1,
    timeout: 1000,
    slowThreshold: 3000,
    output,
    headful: false,
    sameOriginOnly: true,
    trace: false
  };
}
