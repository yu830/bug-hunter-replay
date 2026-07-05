import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import {
  diffReports,
  issueDiffKey,
  parseReportJson,
  renderDiffMarkdown,
  runDiff
} from '../src/commands/diff.js';
import type { BugHunterReport, CapturedIssue } from '../src/types/report.js';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })));
  temporaryDirectories.length = 0;
});

describe('run diff', () => {
  test('classifies new, resolved, and persistent issues with a stable key', () => {
    const baseline = reportFixture({
      runId: 'baseline',
      issues: [
        issueFixture({
          id: 'issue-1',
          type: 'slow_request',
          severity: 'warning',
          title: 'Slow request',
          message: 'Slow request: 4200ms',
          url: 'https://example.com/api/slow',
          metadata: { method: 'GET', resourceType: 'fetch', durationMs: 4200 }
        }),
        issueFixture({
          id: 'issue-2',
          type: 'http_5xx',
          severity: 'error',
          title: 'HTTP 500',
          message: 'Internal Server Error',
          url: 'https://example.com/api/fail',
          metadata: { status: 500 }
        }),
        issueFixture({
          id: 'issue-3',
          type: 'console_error',
          severity: 'error',
          title: 'Console error',
          message: 'Cannot read properties of undefined',
          url: 'https://example.com/dashboard'
        })
      ]
    });
    const current = reportFixture({
      runId: 'current',
      issues: [
        issueFixture({
          id: 'issue-99',
          type: 'console_error',
          severity: 'error',
          title: 'Console error',
          message: 'Cannot read properties of undefined',
          url: 'https://example.com/dashboard',
          screenshot: 'screenshots/current.png',
          timestamp: '2026-07-01T00:01:00.000Z'
        }),
        issueFixture({
          id: 'issue-100',
          type: 'slow_request',
          severity: 'warning',
          title: 'Slow request',
          message: 'Slow request: 5300ms',
          url: 'https://example.com/api/slow',
          metadata: { method: 'GET', resourceType: 'fetch', durationMs: 5300 }
        }),
        issueFixture({
          id: 'issue-101',
          type: 'page_error',
          severity: 'critical',
          title: 'Page error',
          message: 'ReferenceError: missingWidget is not defined',
          url: 'https://example.com/settings'
        })
      ]
    });

    const diff = diffReports(baseline, current);

    expect(diff.summary).toMatchObject({
      newIssues: 1,
      resolvedIssues: 1,
      persistentIssues: 2,
      issueDelta: 0
    });
    expect(diff.newIssues.map((issue) => issue.type)).toEqual(['page_error']);
    expect(diff.resolvedIssues.map((issue) => issue.type)).toEqual(['http_5xx']);
    expect(diff.persistentIssues.map((issue) => issue.type)).toEqual(['console_error', 'slow_request']);
    expect(issueDiffKey(baseline.issues[0] ?? issueFixture())).toBe(issueDiffKey(current.issues[1] ?? issueFixture()));
  });

  test('handles empty issue arrays', () => {
    expect(diffReports(reportFixture({ issues: [] }), reportFixture({ issues: [] })).summary).toMatchObject({
      newIssues: 0,
      resolvedIssues: 0,
      persistentIssues: 0
    });
    expect(diffReports(reportFixture({ issues: [] }), reportFixture({ issues: [issueFixture()] })).summary).toMatchObject({
      newIssues: 1,
      resolvedIssues: 0,
      persistentIssues: 0
    });
    expect(diffReports(reportFixture({ issues: [issueFixture()] }), reportFixture({ issues: [] })).summary).toMatchObject({
      newIssues: 0,
      resolvedIssues: 1,
      persistentIssues: 0
    });
  });

  test('preserves duplicate issue counts instead of overwriting groups', () => {
    const duplicate = issueFixture({
      id: 'issue-duplicate',
      type: 'console_error',
      message: 'boom',
      url: 'https://example.com'
    });
    const diff = diffReports(
      reportFixture({ issues: [issueFixture({ id: 'issue-a', message: 'boom' }), duplicate] }),
      reportFixture({ issues: [issueFixture({ id: 'issue-c', message: 'boom' })] })
    );

    expect(diff.summary.persistentIssues).toBe(1);
    expect(diff.persistentIssues[0]).toMatchObject({
      baselineCount: 2,
      currentCount: 1,
      countDelta: -1
    });
  });

  test('rejects invalid or missing report fields with actionable errors', () => {
    expect(() => parseReportJson('{', 'broken.json')).toThrow('Invalid JSON in broken.json');
    expect(() => parseReportJson(JSON.stringify({ runId: 'missing' }), 'missing-fields.json')).toThrow(
      'missing-fields.json.startUrl must be a non-empty string'
    );
    expect(() =>
      parseReportJson(JSON.stringify({ ...reportFixture(), issues: [{ message: 'missing type' }] }), 'bad-issue.json')
    ).toThrow('bad-issue.json.issues[0].type must be a non-empty string');
    expect(() =>
      parseReportJson(
        JSON.stringify({ ...reportFixture(), issues: [issueFixture({ type: 'unknown' as CapturedIssue['type'] })] }),
        'unknown-issue.json'
      )
    ).toThrow("unknown-issue.json.issues[0].type has unsupported issue type 'unknown'");
  });

  test('writes JSON and Markdown diff artifacts from local files', async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), 'bug-hunter-diff-'));
    temporaryDirectories.push(outputRoot);
    const baselinePath = join(outputRoot, 'baseline.json');
    const currentPath = join(outputRoot, 'current.json');
    const diffOutput = join(outputRoot, 'diff');
    const indexPath = join(outputRoot, 'index.json');
    const existingIndex = JSON.stringify(
      {
        schemaVersion: 1,
        updatedAt: '2026-07-05T00:00:00.000Z',
        runs: []
      },
      null,
      2
    );
    await writeFile(baselinePath, JSON.stringify(reportFixture({ issues: [issueFixture({ message: 'old issue' })] })), 'utf8');
    await writeFile(currentPath, JSON.stringify(reportFixture({ issues: [issueFixture({ message: 'new issue' })] })), 'utf8');
    await writeFile(indexPath, existingIndex, 'utf8');

    const diff = await runDiff(baselinePath, currentPath, { output: diffOutput });
    const diffJson = JSON.parse(await readFile(join(diffOutput, 'diff-report.json'), 'utf8')) as typeof diff;
    const diffMarkdown = await readFile(join(diffOutput, 'diff-report.md'), 'utf8');

    expect(diffJson.summary).toMatchObject({ newIssues: 1, resolvedIssues: 1, persistentIssues: 0 });
    expect(diffMarkdown).toContain('## New Issues');
    expect(diffMarkdown).toContain('new issue');
    expect(renderDiffMarkdown(diff)).toContain('## Resolved Issues');
    expect(await readFile(indexPath, 'utf8')).toBe(existingIndex);
    await expect(stat(join(diffOutput, 'index.json'))).rejects.toThrow();
  });
});

function reportFixture(overrides: Partial<BugHunterReport> = {}): BugHunterReport {
  const issues = overrides.issues ?? [issueFixture()];

  return {
    runId: '2026-07-01_000000_example-com',
    startUrl: 'https://example.com',
    startedAt: '2026-07-01T00:00:00.000Z',
    endedAt: '2026-07-01T00:00:01.000Z',
    config: {
      maxDepth: 2,
      maxActions: 5,
      timeout: 10000,
      slowThreshold: 3000,
      output: './reports',
      headful: false,
      sameOriginOnly: true,
      trace: false
    },
    summary: {
      actionsDiscovered: 1,
      actionsExecuted: 1,
      issuesFound: issues.length,
      networkEventsCaptured: 0
    },
    visitedPages: ['https://example.com'],
    actions: [],
    issues,
    events: [],
    networkEvents: [],
    artifacts: {
      reportJsonPath: 'reports/example/report.json',
      reportMarkdownPath: 'reports/example/report.md',
      reportHtmlPath: 'reports/example/report.html',
      reproSpecPath: 'reports/example/repro.spec.ts',
      screenshots: []
    },
    ...overrides
  };
}

function issueFixture(overrides: Partial<CapturedIssue> = {}): CapturedIssue {
  return {
    id: 'issue-1',
    dedupeKey: 'console_error:https://example.com:boom',
    type: 'console_error',
    severity: 'error',
    title: 'Console error',
    message: 'boom',
    url: 'https://example.com',
    actionPath: [],
    timestamp: '2026-07-01T00:00:00.000Z',
    ...overrides
  };
}
