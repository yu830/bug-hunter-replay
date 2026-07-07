import { readFile } from 'node:fs/promises';

import { describe, expect, test } from 'vitest';

import {
  buildActionTimeline,
  buildDiffSummary,
  buildNetworkProblemRows,
  buildReproSpecCommand,
  groupIssuesByType,
  issueSeveritySummary,
  parseViewerDiff,
  parseViewerRunIndex,
  parseViewerReport,
  REPRO_SPEC_UNAVAILABLE_MESSAGE,
  resolveArtifactUrl,
  resolveReproSpecFetchPath,
  runsFromIndex,
  toLocalFetchPath
} from '../../src/report-viewer/model.js';

describe('report viewer model', () => {
  test('groups sample issues by type and severity', async () => {
    const report = parseViewerReport(
      await readFile('examples/reports/sample-report.json', 'utf8'),
      'sample-report.json'
    );
    const groups = Object.fromEntries(groupIssuesByType(report).map((group) => [group.type, group.count]));
    const severities = Object.fromEntries(
      issueSeveritySummary(report).map((item) => [item.severity, item.count])
    );

    expect(groups).toMatchObject({
      console_error: 5,
      page_error: 1,
      request_failed: 1,
      http_5xx: 1,
      slow_request: 1,
      blank_page: 1,
      action_failed: 0
    });
    expect(severities).toMatchObject({
      critical: 1,
      error: 3,
      warning: 6,
      info: 0
    });
  });

  test('builds action timeline rows without losing skip reasons or screenshots', async () => {
    const report = parseViewerReport(
      await readFile('examples/reports/sample-report.json', 'utf8'),
      'sample-report.json'
    );
    const timeline = buildActionTimeline(report, '/examples/reports/sample-report.json');

    expect(timeline).toHaveLength(21);
    expect(timeline.map((action) => action.index)).toEqual([...timeline.map((action) => action.index)].sort((a, b) => a - b));
    expect(timeline[0]).toMatchObject({
      id: 'action-1',
      status: 'skipped',
      skipReason: 'Hash-only URL skipped'
    });
    expect(timeline.find((action) => action.status === 'passed')).toMatchObject({
      urlBefore: expect.stringContaining('http://127.0.0.1:4176/'),
      screenshotAfter: expect.stringMatching(/^screenshots\/step-\d{3}-after\.png$/),
      screenshotAfterUrl: expect.stringContaining('/examples/reports/screenshots/')
    });
  });

  test('filters network problems for failed, HTTP error, and slow requests', async () => {
    const report = parseViewerReport(
      await readFile('examples/reports/sample-report.json', 'utf8'),
      'sample-report.json'
    );
    const rows = buildNetworkProblemRows(report);
    const ids = rows.map((row) => row.id);

    expect(ids).toEqual(expect.arrayContaining(['network-20', 'network-22', 'network-24']));
    expect(rows.map((row) => row.reason)).toEqual(
      expect.arrayContaining(['failed', 'http_error', 'slow_request'])
    );
    expect(rows.every((row) => row.failedText || (row.status ?? 0) >= 400 || (row.durationMs ?? 0) > 100)).toBe(true);
  });

  test('builds sample diff summary for viewer display', async () => {
    const diff = parseViewerDiff(await readFile('examples/reports/diff-report.json', 'utf8'), 'diff-report.json');
    const summary = buildDiffSummary(diff);

    expect(summary).toMatchObject({
      baselineIssues: 6,
      currentIssues: 10,
      issueDelta: 4,
      newIssues: 5,
      resolvedIssues: 1,
      persistentIssues: 5,
      visitedPageDelta: 5,
      actionsExecutedDelta: 11,
      smokeRouteChanges: 0
    });
  });

  test('loads the committed run index into viewer run rows', async () => {
    const index = parseViewerRunIndex(await readFile('reports/index.json', 'utf8'), 'reports/index.json');
    const runs = runsFromIndex(index);

    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({
      runId: index.runs[0]?.runId,
      mode: 'scan',
      startUrl: 'http://127.0.0.1:4176/',
      issuesFound: 10,
      actionsExecuted: 16,
      reportJsonPath: 'examples/reports/sample-report.json',
      sourceLabel: 'reports/index.json'
    });
  });

  test('keeps viewer sample paths local and rejects external or absolute paths', () => {
    const windowsAbsolutePath = ['C:', 'reports', 'run', 'report.json'].join('\\');

    expect(toLocalFetchPath('examples/reports/sample-report.json')).toBe('/examples/reports/sample-report.json');
    expect(toLocalFetchPath('/reports/index.json')).toBe('/reports/index.json');
    expect(toLocalFetchPath('https://example.org/report.json')).toBeUndefined();
    expect(toLocalFetchPath(windowsAbsolutePath)).toBeUndefined();
    expect(resolveArtifactUrl('/examples/reports/sample-report.json', 'screenshots/initial.png')).toBe(
      '/examples/reports/screenshots/initial.png'
    );
  });

  test('resolves sample report repro spec text from the sample artifact', async () => {
    const report = parseViewerReport(
      await readFile('examples/reports/sample-report.json', 'utf8'),
      'sample-report.json'
    );
    const fetchPath = resolveReproSpecFetchPath(report, '/examples/reports/sample-report.json');

    expect(fetchPath).toBe('/examples/reports/repro.spec.ts');
    await expect(readFile('examples/reports/repro.spec.ts', 'utf8')).resolves.toContain('test(');
    expect(buildReproSpecCommand(report)).toBe(
      'corepack pnpm exec playwright test examples/reports/repro.spec.ts'
    );
  });

  test('does not reuse sample repro text for a selected non-sample report', async () => {
    const sample = parseViewerReport(
      await readFile('examples/reports/sample-report.json', 'utf8'),
      'sample-report.json'
    );
    const report = {
      ...sample,
      runId: 'custom-run',
      artifacts: {
        ...sample.artifacts,
        reportJsonPath: 'reports/custom-run/report.json',
        reproSpecPath: 'repro.spec.ts'
      }
    };

    expect(resolveReproSpecFetchPath(report, '/reports/custom-run/report.json')).toBe(
      '/reports/custom-run/repro.spec.ts'
    );
    expect(resolveReproSpecFetchPath(report, '/reports/custom-run/report.json')).not.toBe(
      '/examples/reports/repro.spec.ts'
    );
    expect(buildReproSpecCommand(report)).toBe('corepack pnpm exec playwright test repro.spec.ts');
  });

  test('does not reuse sample repro text for an uploaded local report', async () => {
    const report = parseViewerReport(
      await readFile('examples/reports/sample-report.json', 'utf8'),
      'uploaded-report.json'
    );

    expect(resolveReproSpecFetchPath(report, undefined)).toBeUndefined();
    expect(REPRO_SPEC_UNAVAILABLE_MESSAGE).toContain('Repro spec text unavailable for this run');
    expect(buildReproSpecCommand(report)).toBe(
      'corepack pnpm exec playwright test examples/reports/repro.spec.ts'
    );
  });
});
