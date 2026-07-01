import type { ActionStep } from '../types/action.js';
import type { NetworkEvent } from '../types/event.js';
import type { BugHunterReport, CapturedIssue } from '../types/report.js';
import { collectVisitedPages } from '../report/visited_pages.js';

export function renderMarkdownReport(report: BugHunterReport): string {
  return [
    '# Bug Hunter Replay Report',
    '',
    `Run ID: ${report.runId}`,
    `Mode: ${report.mode ?? (report.smoke ? 'smoke' : 'scan')}`,
    `Start URL: ${report.startUrl}`,
    `Started: ${report.startedAt}`,
    `Ended: ${report.endedAt}`,
    '',
    '## Summary',
    '',
    ...renderModeSummary(report),
    `- Issues found: ${report.summary.issuesFound}`,
    `- Network events captured: ${report.summary.networkEventsCaptured}`,
    `- Visited pages: ${visitedPages(report).length}`,
    `- Screenshots: ${report.artifacts.screenshots.length}`,
    ...(report.smoke
      ? [
          `- Smoke routes checked: ${report.smoke.routesChecked ?? report.smoke.routes.length}`,
          `- Smoke routes passed: ${report.smoke.routesPassed ?? report.smoke.passed}`,
          `- Smoke routes failed: ${report.smoke.routesFailed ?? report.smoke.failed}`,
          `- Smoke routes skipped: ${report.smoke.routesSkipped ?? report.smoke.skipped}`
        ]
      : []),
    ...(report.smoke ? ['', '## Smoke Routes', '', renderSmokeRoutes(report)] : []),
    '',
    '## Visited Pages',
    '',
    renderVisitedPages(report),
    '',
    '## Issues',
    '',
    renderIssues(report.issues),
    '',
    '## Action Timeline',
    '',
    renderActionTimeline(report.actions),
    '',
    '## Network Problems',
    '',
    renderNetworkProblems(report.networkEvents, report.config.slowThreshold),
    '',
    '## Screenshots',
    '',
    renderScreenshots(report.artifacts.screenshots),
    '',
    '## Report Artifacts',
    '',
    renderArtifactPaths(report),
    '',
    '## Reproduction',
    '',
    'Editable Playwright repro spec for supported captured signals. Unstable issue types are documented with `test.step` notes instead of false passing assertions.',
    '',
    '```bash',
    `npx playwright test ${displayPath(report.artifacts.reproSpecPath)}`,
    '```',
    '',
    '## Config',
    '',
    ...Object.entries(report.config).map(([key, value]) => `- ${key}: ${String(value)}`),
    ''
  ].join('\n');
}

function renderModeSummary(report: BugHunterReport): string[] {
  if (report.mode === 'smoke' || report.smoke) {
    return [
      '- Browser actions discovered: 0 (smoke mode opens explicit routes only)',
      '- Browser actions executed: 0 (smoke mode does not click discovered page actions)'
    ];
  }

  return [
    `- Actions discovered: ${report.summary.actionsDiscovered}`,
    `- Actions executed: ${report.summary.actionsExecuted}`
  ];
}

function renderSmokeRoutes(report: BugHunterReport): string {
  if (!report.smoke || report.smoke.routes.length === 0) {
    return 'No smoke routes recorded.';
  }

  return [
    '| Route | URL | Status | HTTP | Issues |',
    '| --- | --- | --- | --- | --- |',
    ...report.smoke.routes.map((route) =>
      [
        route.route,
        route.url,
        route.skipReason ? `${route.status}: ${route.skipReason}` : route.status,
        route.httpStatus?.toString() ?? route.errorMessage ?? '',
        route.issueCount.toString()
      ]
        .map(escapeTableCell)
        .join(' | ')
    )
  ]
    .map((line) => (line.startsWith('|') ? line : `| ${line} |`))
    .join('\n');
}

function renderVisitedPages(report: BugHunterReport): string {
  return visitedPages(report)
    .map((page) => `- ${page}`)
    .join('\n');
}

function renderIssues(issues: CapturedIssue[]): string {
  if (issues.length === 0) {
    return 'No issues found.';
  }

  return issues
    .map((issue) => {
      const lines = [
        `### ${issue.id}: ${issue.title}`,
        '',
        `- Type: ${issue.type}`,
        `- Severity: ${issue.severity}`,
        `- URL: ${issue.url}`,
        `- Message: ${issue.message}`,
        `- Timestamp: ${issue.timestamp}`
      ];

      if (issue.stepId) {
        lines.push(`- Step: ${issue.stepId}`);
      }

      if (issue.actionPath.length > 0) {
        lines.push(`- Action path: ${issue.actionPath.join(' > ')}`);
      }

      if (issue.screenshot) {
        lines.push('', `![Issue screenshot](${issue.screenshot})`);
      }

      return lines.join('\n');
    })
    .join('\n\n');
}

function renderScreenshots(screenshots: string[]): string {
  if (screenshots.length === 0) {
    return 'No screenshots captured.';
  }

  return screenshots.map((screenshot) => `- ${displayPath(screenshot)}`).join('\n');
}

function renderArtifactPaths(report: BugHunterReport): string {
  const paths = [
    `- JSON: ${displayPath(report.artifacts.reportJsonPath)}`,
    `- Markdown: ${displayPath(report.artifacts.reportMarkdownPath)}`,
    `- HTML: ${displayPath(report.artifacts.reportHtmlPath)}`,
    `- Repro spec: ${displayPath(report.artifacts.reproSpecPath)}`
  ];

  if (report.artifacts.tracePath) {
    paths.push(`- Trace: ${displayPath(report.artifacts.tracePath)}`);
  }

  return paths.join('\n');
}

function visitedPages(report: BugHunterReport): string[] {
  return report.visitedPages.length > 0
    ? report.visitedPages
    : collectVisitedPages(report.startUrl, report.actions);
}

function renderActionTimeline(actions: ActionStep[]): string {
  if (actions.length === 0) {
    return 'No actions discovered.';
  }

  return [
    '| ID | Type | Label | Status | URL Before |',
    '| --- | --- | --- | --- | --- |',
    ...actions.map((action) =>
      [action.id, action.type, action.label, action.status, action.urlBefore]
        .map(escapeTableCell)
        .join(' | ')
    )
  ]
    .map((line) => (line.startsWith('|') ? line : `| ${line} |`))
    .join('\n');
}

function renderNetworkProblems(networkEvents: NetworkEvent[], slowThreshold: number): string {
  const problemEvents = networkEvents.filter(
    (event) =>
      event.failedText ||
      (event.status !== undefined && event.status >= 400) ||
      (event.durationMs !== undefined && event.durationMs > slowThreshold)
  );

  if (problemEvents.length === 0) {
    return 'No network problems found.';
  }

  return [
    '| URL | Method | Type | Status | Duration (ms) |',
    '| --- | --- | --- | --- | --- |',
    ...problemEvents.map((event) =>
      [
        event.requestUrl,
        event.method,
        event.resourceType,
        event.status?.toString() ?? event.failedText ?? '',
        event.durationMs?.toString() ?? ''
      ]
        .map(escapeTableCell)
        .join(' | ')
    )
  ]
    .map((line) => (line.startsWith('|') ? line : `| ${line} |`))
    .join('\n');
}

function escapeTableCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function displayPath(path: string): string {
  return path.replace(/\\/g, '/');
}
