import { describe, expect, test } from 'vitest';

import {
  parseReportJson,
  readBugHunterReport,
  REPORT_SCHEMA_VERSION,
  reportSchemaVersion
} from '../../src/report/schema.js';
import type { BugHunterReport, CapturedIssue } from '../../src/types/report.js';

describe('report reader and schema validation', () => {
  test('reads committed sample report JSON with the current schema reader', async () => {
    const report = await readBugHunterReport('examples/reports/sample-report.json');

    expect(report.runId).toEqual(expect.stringMatching(/^20\d{2}-\d{2}-\d{2}_\d{6}_127-0-0-1$/));
    expect(report.startUrl).toBe('http://127.0.0.1:4176/');
    expect(reportSchemaVersion(report)).toBe(REPORT_SCHEMA_VERSION);
    expect(report.summary.issuesFound).toBe(report.issues.length);
    expect(report.visitedPages.length).toBeGreaterThan(0);
    expect(report.artifacts.reportJsonPath).toEqual(expect.any(String));
    expect(report.issueGroups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'console_error',
          count: 5,
          highestSeverity: 'warning',
          issueIds: expect.arrayContaining(['issue-1'])
        })
      ])
    );
    expect(report.actionTimeline).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'action-1',
          index: 0,
          status: 'skipped',
          urlBefore: 'http://127.0.0.1:4176/'
        })
      ])
    );
  });

  test('keeps reports without schemaVersion readable as legacy v1 reports', () => {
    const legacy = reportFixture();

    const report = parseReportJson(JSON.stringify(legacy), 'legacy-report.json');

    expect(report.schemaVersion).toBeUndefined();
    expect(reportSchemaVersion(report)).toBe(REPORT_SCHEMA_VERSION);
    expect(report.runId).toBe(legacy.runId);
    expect(report.summary.issuesFound).toBe(report.issues.length);
  });

  test('keeps minimal diff-compatible legacy reports readable', () => {
    const minimalLegacy = {
      runId: 'legacy-minimal',
      startUrl: 'https://example.com',
      startedAt: '2026-07-05T00:00:00.000Z',
      endedAt: '2026-07-05T00:00:01.000Z',
      summary: {
        actionsDiscovered: 0,
        actionsExecuted: 0,
        issuesFound: 0,
        networkEventsCaptured: 0
      },
      visitedPages: ['https://example.com'],
      actions: [],
      issues: []
    };

    const report = parseReportJson(JSON.stringify(minimalLegacy), 'minimal-legacy-report.json');

    expect(report.runId).toBe('legacy-minimal');
    expect(reportSchemaVersion(report)).toBe(REPORT_SCHEMA_VERSION);
    expect(report.issues).toEqual([]);
  });

  test('rejects unsupported explicit schema versions with a clear error', () => {
    expect(() =>
      parseReportJson(JSON.stringify({ ...reportFixture(), schemaVersion: 99 }), 'future-report.json')
    ).toThrow('future-report.json.schemaVersion 99 is not supported');
  });
});

function reportFixture(overrides: Partial<BugHunterReport> = {}): BugHunterReport {
  const issues = overrides.issues ?? [issueFixture()];

  return {
    runId: '2026-07-05_000000_example-com',
    startUrl: 'https://example.com',
    startedAt: '2026-07-05T00:00:00.000Z',
    endedAt: '2026-07-05T00:00:01.000Z',
    config: {
      maxDepth: 1,
      maxActions: 1,
      timeout: 1000,
      slowThreshold: 3000,
      output: './reports',
      headful: false,
      sameOriginOnly: true,
      trace: false
    },
    summary: {
      actionsDiscovered: 0,
      actionsExecuted: 0,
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
    timestamp: '2026-07-05T00:00:00.000Z',
    ...overrides
  };
}
