import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import { buildSmokeTargets, parseSmokeRoutes, runSmoke } from '../src/commands/smoke.js';
import { readRunIndex } from '../src/report/run_index.js';
import { startDemoSiteServer } from './fixtures/demo-site/server.js';
import type { Server } from 'node:http';
import type { BugHunterReport } from '../src/types/report.js';

const temporaryDirectories: string[] = [];
const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(servers.map((server) => closeServer(server)));
  servers.length = 0;
  await Promise.all(
    temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true }))
  );
  temporaryDirectories.length = 0;
});

describe('smoke mode route parsing', () => {
  test('deduplicates and drops empty routes while preserving order', () => {
    expect(parseSmokeRoutes('/,/dashboard,, /settings ,/dashboard')).toEqual([
      '/',
      '/dashboard',
      '/settings'
    ]);
    expect(parseSmokeRoutes('')).toEqual(['/']);
    expect(parseSmokeRoutes(undefined)).toEqual(['/']);
  });

  test('builds same-origin smoke targets and skips cross-origin routes', () => {
    const targets = buildSmokeTargets(
      'http://127.0.0.1:4173/app/',
      ['/', '/dashboard', 'http://127.0.0.1:4173/settings', 'https://example.org/'],
      {
        sameOriginOnly: true
      }
    );

    expect(targets).toEqual([
      {
        route: '/',
        url: 'http://127.0.0.1:4173/',
        allowed: true
      },
      {
        route: '/dashboard',
        url: 'http://127.0.0.1:4173/dashboard',
        allowed: true
      },
      {
        route: 'http://127.0.0.1:4173/settings',
        url: 'http://127.0.0.1:4173/settings',
        allowed: true
      },
      {
        route: 'https://example.org/',
        url: 'https://example.org/',
        allowed: false,
        skipReason: 'Cross-origin route skipped'
      }
    ]);
  });
});

describe('smoke mode report generation', () => {
  test('checks local demo routes and writes report artifacts with smoke summary', async () => {
    const server = await startDemoSiteServer();
    servers.push(server);
    const address = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('Expected local HTTP server to listen on a port');
    }

    const outputRoot = await mkdtemp(join(tmpdir(), 'bug-hunter-smoke-'));
    temporaryDirectories.push(outputRoot);
    const startUrl = `http://127.0.0.1:${address.port}/`;

    const report = await runSmoke(startUrl, {
      routes: '/,/server-error,https://example.org/offsite,,/server-error',
      output: outputRoot,
      timeout: 5000,
      slowThreshold: 100,
      trace: false
    });
    const persistedReport = JSON.parse(
      await readFile(report.artifacts.reportJsonPath, 'utf8')
    ) as BugHunterReport;

    expect(persistedReport.mode).toBe('smoke');
    expect(persistedReport.smoke).toMatchObject({
      routesChecked: 3,
      routesPassed: 1,
      routesFailed: 1,
      routesSkipped: 1,
      passed: 1,
      failed: 1,
      skipped: 1
    });
    expect(persistedReport.smoke?.routes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ route: '/', status: 'passed', httpStatus: 200 }),
        expect.objectContaining({ route: '/server-error', status: 'failed', httpStatus: 500 }),
        expect.objectContaining({
          route: 'https://example.org/offsite',
          status: 'skipped',
          skipReason: 'Cross-origin route skipped'
        })
      ])
    );
    expect(persistedReport.summary.actionsDiscovered).toBe(0);
    expect(persistedReport.summary.actionsExecuted).toBe(0);
    expect(persistedReport.actions.map((action) => action.status)).toEqual(['passed', 'failed', 'skipped']);
    expect(persistedReport.visitedPages).toEqual(
      expect.arrayContaining([startUrl, `${startUrl}server-error`])
    );
    expect(persistedReport.artifacts.screenshots).toHaveLength(2);
    await expect(stat(persistedReport.artifacts.reportMarkdownPath)).resolves.toMatchObject({
      size: expect.any(Number)
    });
    await expect(stat(persistedReport.artifacts.reportHtmlPath)).resolves.toMatchObject({
      size: expect.any(Number)
    });
    await expect(stat(persistedReport.artifacts.reproSpecPath)).resolves.toMatchObject({
      size: expect.any(Number)
    });
    const markdownReport = await readFile(persistedReport.artifacts.reportMarkdownPath, 'utf8');
    const htmlReport = await readFile(persistedReport.artifacts.reportHtmlPath, 'utf8');
    expect(markdownReport).toContain('Mode: smoke');
    expect(markdownReport).toContain(
      '- Browser actions executed: 0 (smoke mode does not click discovered page actions)'
    );
    expect(markdownReport).toContain('- Smoke routes checked: 3');
    expect(markdownReport).toContain('## Smoke Routes');
    expect(htmlReport).toContain('Run ');
    expect(htmlReport).toContain('smoke');
    expect(htmlReport).toContain('Smoke routes checked');
    expect(htmlReport).toContain('Smoke Routes');

    const index = await readRunIndex(join(outputRoot, 'index.json'));
    expect(index.runs).toHaveLength(1);
    expect(index.runs[0]).toMatchObject({
      runId: persistedReport.runId,
      mode: 'smoke',
      startUrl,
      issuesFound: persistedReport.summary.issuesFound,
      actionsDiscovered: 0,
      actionsExecuted: 0,
      networkEventsCaptured: persistedReport.summary.networkEventsCaptured,
      reportJsonPath: persistedReport.artifacts.reportJsonPath,
      reportMarkdownPath: persistedReport.artifacts.reportMarkdownPath,
      reportHtmlPath: persistedReport.artifacts.reportHtmlPath,
      reproSpecPath: persistedReport.artifacts.reproSpecPath
    });
  });
});

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}
