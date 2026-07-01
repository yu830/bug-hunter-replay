import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import { buildSmokeTargets, parseSmokeRoutes, runSmoke } from '../src/commands/smoke.js';
import { startDemoSiteServer } from './fixtures/demo-site/server.js';
import type { Server } from 'node:http';
import type { BugHunterReport } from '../src/types/report.js';

const temporaryDirectories: string[] = [];
const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(servers.map((server) => closeServer(server)));
  servers.length = 0;
  await Promise.all(temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })));
  temporaryDirectories.length = 0;
});

describe('smoke mode route parsing', () => {
  test('deduplicates and drops empty routes while preserving order', () => {
    expect(parseSmokeRoutes('/,/dashboard,, /settings ,/dashboard')).toEqual(['/', '/dashboard', '/settings']);
    expect(parseSmokeRoutes('')).toEqual(['/']);
    expect(parseSmokeRoutes(undefined)).toEqual(['/']);
  });

  test('builds same-origin smoke targets and skips cross-origin routes', () => {
    const targets = buildSmokeTargets('http://127.0.0.1:4173/app/', ['/', '/dashboard', 'http://127.0.0.1:4173/settings', 'https://example.org/'], {
      sameOriginOnly: true
    });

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
      routes: '/,/console-error,/page-error,https://example.org/offsite,,/console-error',
      output: outputRoot,
      timeout: 5000,
      slowThreshold: 100,
      trace: false
    });
    const persistedReport = JSON.parse(await readFile(report.artifacts.reportJsonPath, 'utf8')) as BugHunterReport;

    expect(persistedReport.smoke).toMatchObject({
      passed: 3,
      failed: 0,
      skipped: 1
    });
    expect(persistedReport.smoke?.routes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ route: '/', status: 'passed', httpStatus: 200 }),
        expect.objectContaining({ route: '/console-error', status: 'passed', httpStatus: 200 }),
        expect.objectContaining({ route: '/page-error', status: 'passed', httpStatus: 200 }),
        expect.objectContaining({
          route: 'https://example.org/offsite',
          status: 'skipped',
          skipReason: 'Cross-origin route skipped'
        })
      ])
    );
    expect(persistedReport.summary.actionsDiscovered).toBe(4);
    expect(persistedReport.summary.actionsExecuted).toBe(3);
    expect(persistedReport.actions.map((action) => action.status)).toEqual(['passed', 'passed', 'passed', 'skipped']);
    expect(persistedReport.visitedPages).toEqual(
      expect.arrayContaining([startUrl, `${startUrl}console-error`, `${startUrl}page-error`])
    );
    expect(persistedReport.artifacts.screenshots).toHaveLength(3);
    await expect(stat(persistedReport.artifacts.reportMarkdownPath)).resolves.toMatchObject({ size: expect.any(Number) });
    await expect(stat(persistedReport.artifacts.reportHtmlPath)).resolves.toMatchObject({ size: expect.any(Number) });
    await expect(stat(persistedReport.artifacts.reproSpecPath)).resolves.toMatchObject({ size: expect.any(Number) });
    expect(await readFile(persistedReport.artifacts.reportMarkdownPath, 'utf8')).toContain('## Smoke Routes');
    expect(await readFile(persistedReport.artifacts.reportHtmlPath, 'utf8')).toContain('Smoke Routes');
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
