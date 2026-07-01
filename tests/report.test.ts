import { describe, expect, test } from 'vitest';

import { renderHtmlReport } from '../src/report/html_report.js';
import { renderJsonReport } from '../src/report/json_report.js';
import { renderMarkdownReport } from '../src/report/markdown_report.js';
import type { BugHunterReport } from '../src/types/report.js';

describe('Phase 3 report generators', () => {
  test('renders machine-readable JSON with summary, pages, actions, issues, screenshots, and artifacts', () => {
    const parsed = JSON.parse(renderJsonReport(reportFixture())) as BugHunterReport;

    expect(parsed.runId).toBe('2026-07-01_000000_example-com');
    expect(parsed.startUrl).toBe('https://example.com');
    expect(parsed.visitedPages).toEqual(['https://example.com', 'https://example.com/dashboard']);
    expect(parsed.summary).toMatchObject({
      actionsDiscovered: 2,
      actionsExecuted: 1,
      issuesFound: 2,
      networkEventsCaptured: 2
    });
    expect(parsed.actions[0]).toMatchObject({
      id: 'action-1',
      label: 'Open dashboard',
      status: 'passed'
    });
    expect(parsed.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'console_error',
          severity: 'error',
          url: 'https://example.com/dashboard',
          message: 'Cannot read properties of undefined',
          screenshot: 'screenshots/step-001-after.png'
        }),
        expect.objectContaining({
          type: 'slow_request',
          severity: 'warning',
          url: 'https://example.com/api/slow',
          message: 'Slow request: 4200ms'
        })
      ])
    );
    expect(parsed.artifacts.screenshots).toEqual(
      expect.arrayContaining(['screenshots/initial.png', 'screenshots/step-001-after.png'])
    );
    expect(parsed.artifacts).toMatchObject({
      reportJsonPath: 'reports/2026-07-01_000000_example-com/report.json',
      reportMarkdownPath: 'reports/2026-07-01_000000_example-com/report.md',
      reportHtmlPath: 'reports/2026-07-01_000000_example-com/report.html'
    });
  });

  test('renders GitHub-readable Markdown with Phase 3 evidence sections', () => {
    const markdown = renderMarkdownReport(reportFixture());

    expect(markdown).toContain('## Summary');
    expect(markdown).toContain('- Visited pages: 2');
    expect(markdown).toContain('## Visited Pages');
    expect(markdown).toContain('- https://example.com/dashboard');
    expect(markdown).toContain('## Issues');
    expect(markdown).toContain('- Type: console_error');
    expect(markdown).toContain('- Severity: error');
    expect(markdown).toContain('- Message: Cannot read properties of undefined');
    expect(markdown).toContain('![Issue screenshot](screenshots/step-001-after.png)');
    expect(markdown).toContain('| action-1 | click | Open dashboard | passed | https://example.com |');
    expect(markdown).toContain('| https://example.com/api/slow | GET | fetch | 200 | 4200 |');
    expect(markdown).toContain('## Screenshots');
    expect(markdown).toContain('- screenshots/initial.png');
    expect(markdown).toContain('## Report Artifacts');
    expect(markdown).toContain('- HTML: reports/2026-07-01_000000_example-com/report.html');
  });

  test('renders directly openable HTML with escaped issue data and evidence sections', () => {
    const html = renderHtmlReport({
      ...reportFixture(),
      issues: [
        {
          ...reportFixture().issues[0],
          title: '<script>alert(1)</script>',
          message: '<img src=x onerror=alert(1)>'
        }
      ]
    });

    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Visited Pages');
    expect(html).toContain('Screenshots');
    expect(html).toContain('Report Artifacts');
    expect(html).toContain('https://example.com/dashboard');
    expect(html).toContain('screenshots/step-001-after.png');
    expect(html).toContain('issue-card severity-error');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
  });
});

function reportFixture(): BugHunterReport {
  return {
    runId: '2026-07-01_000000_example-com',
    startUrl: 'https://example.com',
    startedAt: '2026-07-01T00:00:00.000Z',
    endedAt: '2026-07-01T00:00:03.000Z',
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
      actionsDiscovered: 2,
      actionsExecuted: 1,
      issuesFound: 2,
      networkEventsCaptured: 2
    },
    visitedPages: ['https://example.com', 'https://example.com/dashboard'],
    actions: [
      {
        id: 'action-1',
        index: 0,
        type: 'click',
        label: 'Open dashboard',
        selector: 'text="Open dashboard"',
        urlBefore: 'https://example.com',
        urlAfter: 'https://example.com/dashboard',
        depth: 1,
        status: 'passed',
        screenshotBefore: 'screenshots/step-001-before.png',
        screenshotAfter: 'screenshots/step-001-after.png',
        actionPath: ['Open dashboard'],
        startedAt: '2026-07-01T00:00:01.000Z',
        endedAt: '2026-07-01T00:00:02.000Z'
      }
    ],
    issues: [
      {
        id: 'issue-1',
        dedupeKey: 'console_error:https://example.com/dashboard:cannot read properties of undefined',
        type: 'console_error',
        severity: 'error',
        title: 'Console error',
        message: 'Cannot read properties of undefined',
        url: 'https://example.com/dashboard',
        stepId: 'action-1',
        actionPath: ['Open dashboard'],
        screenshot: 'screenshots/step-001-after.png',
        timestamp: '2026-07-01T00:00:02.000Z'
      },
      {
        id: 'issue-2',
        dedupeKey: 'slow_request:https://example.com/api/slow:slow request',
        type: 'slow_request',
        severity: 'warning',
        title: 'Slow request',
        message: 'Slow request: 4200ms',
        url: 'https://example.com/api/slow',
        actionPath: [],
        timestamp: '2026-07-01T00:00:02.500Z',
        metadata: {
          durationMs: 4200,
          thresholdMs: 3000
        }
      }
    ],
    events: [
      {
        id: 'event-1',
        type: 'console_error',
        message: 'Cannot read properties of undefined',
        url: 'https://example.com/dashboard',
        timestamp: '2026-07-01T00:00:02.000Z',
        metadata: {
          stepId: 'action-1',
          actionPath: ['Open dashboard']
        }
      }
    ],
    networkEvents: [
      {
        id: 'network-1',
        requestUrl: 'https://example.com/api/slow',
        method: 'GET',
        resourceType: 'fetch',
        status: 200,
        statusText: 'OK',
        startedAt: '2026-07-01T00:00:00.000Z',
        endedAt: '2026-07-01T00:00:04.200Z',
        durationMs: 4200
      },
      {
        id: 'network-2',
        requestUrl: 'https://example.com/api/fail',
        method: 'GET',
        resourceType: 'fetch',
        failedText: 'net::ERR_FAILED',
        startedAt: '2026-07-01T00:00:00.000Z',
        endedAt: '2026-07-01T00:00:00.020Z',
        durationMs: 20
      }
    ],
    artifacts: {
      reportJsonPath: 'reports/2026-07-01_000000_example-com/report.json',
      reportMarkdownPath: 'reports/2026-07-01_000000_example-com/report.md',
      reportHtmlPath: 'reports/2026-07-01_000000_example-com/report.html',
      reproSpecPath: 'reports/2026-07-01_000000_example-com/repro.spec.ts',
      screenshots: ['screenshots/initial.png', 'screenshots/step-001-before.png', 'screenshots/step-001-after.png']
    }
  };
}
