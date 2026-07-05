import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { CapturedIssue, CapturedIssueSeverity, CapturedIssueType, BugHunterReport, SmokeRouteResult } from '../types/report.js';
import { readBugHunterReport } from '../report/schema.js';

export { parseReportJson, readBugHunterReport } from '../report/schema.js';

export interface DiffCommandOptions {
  output?: string;
}

export interface DiffReportRef {
  path?: string;
  runId: string;
  startUrl: string;
  startedAt: string;
  endedAt: string;
  issuesFound: number;
  visitedPages: number;
  actionsExecuted: number;
  smokeRoutes?: {
    passed: number;
    failed: number;
    skipped: number;
  };
}

export interface DiffIssue {
  key: string;
  type: CapturedIssueType;
  severity: CapturedIssueSeverity;
  title: string;
  message: string;
  url: string;
  count: number;
  examples: CapturedIssue[];
}

export interface PersistentDiffIssue {
  key: string;
  type: CapturedIssueType;
  severityBefore: CapturedIssueSeverity;
  severityAfter: CapturedIssueSeverity;
  title: string;
  messageBefore: string;
  messageAfter: string;
  url: string;
  baselineCount: number;
  currentCount: number;
  countDelta: number;
  baselineExamples: CapturedIssue[];
  currentExamples: CapturedIssue[];
}

export interface SmokeRouteDiff {
  route: string;
  url: string;
  beforeStatus?: string;
  afterStatus?: string;
  beforeIssues?: number;
  afterIssues?: number;
}

export interface ReportSummaryDiff {
  baselineIssues: number;
  currentIssues: number;
  issueDelta: number;
  newIssues: number;
  resolvedIssues: number;
  persistentIssues: number;
  visitedPageDelta: number;
  actionsExecutedDelta: number;
  smokeRouteChanges: number;
  warnings: string[];
}

export interface RunDiffReport {
  generatedAt: string;
  baseline: DiffReportRef;
  current: DiffReportRef;
  summary: ReportSummaryDiff;
  newIssues: DiffIssue[];
  resolvedIssues: DiffIssue[];
  persistentIssues: PersistentDiffIssue[];
  smokeRouteChanges: SmokeRouteDiff[];
}

interface GroupedIssues {
  byKey: Map<string, CapturedIssue[]>;
  order: string[];
}

export async function runDiff(
  baselineReportPath: string,
  currentReportPath: string,
  options: DiffCommandOptions = {}
): Promise<RunDiffReport> {
  const baseline = await readBugHunterReport(baselineReportPath);
  const current = await readBugHunterReport(currentReportPath);
  const diff = diffReports(baseline, current, {
    baselinePath: baselineReportPath,
    currentPath: currentReportPath,
    generatedAt: new Date().toISOString()
  });

  if (options.output) {
    await writeDiffArtifacts(diff, options.output);
  }

  return diff;
}

export function diffReports(
  baseline: BugHunterReport,
  current: BugHunterReport,
  options: { baselinePath?: string; currentPath?: string; generatedAt?: string } = {}
): RunDiffReport {
  const baselineGroups = groupIssues(baseline.issues);
  const currentGroups = groupIssues(current.issues);
  const newIssues = currentGroups.order
    .filter((key) => !baselineGroups.byKey.has(key))
    .map((key) => diffIssue(key, currentGroups.byKey.get(key) ?? []));
  const resolvedIssues = baselineGroups.order
    .filter((key) => !currentGroups.byKey.has(key))
    .map((key) => diffIssue(key, baselineGroups.byKey.get(key) ?? []));
  const persistentIssues = currentGroups.order
    .filter((key) => baselineGroups.byKey.has(key))
    .map((key) => persistentDiffIssue(key, baselineGroups.byKey.get(key) ?? [], currentGroups.byKey.get(key) ?? []));
  const smokeRouteChanges = diffSmokeRoutes(baseline.smoke?.routes, current.smoke?.routes);
  const warnings = diffWarnings(baseline, current);

  return {
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    baseline: reportRef(baseline, options.baselinePath),
    current: reportRef(current, options.currentPath),
    summary: {
      baselineIssues: baseline.issues.length,
      currentIssues: current.issues.length,
      issueDelta: current.issues.length - baseline.issues.length,
      newIssues: newIssues.reduce((sum, issue) => sum + issue.count, 0),
      resolvedIssues: resolvedIssues.reduce((sum, issue) => sum + issue.count, 0),
      persistentIssues: persistentIssues.reduce((sum, issue) => sum + Math.min(issue.baselineCount, issue.currentCount), 0),
      visitedPageDelta: current.visitedPages.length - baseline.visitedPages.length,
      actionsExecutedDelta: current.summary.actionsExecuted - baseline.summary.actionsExecuted,
      smokeRouteChanges: smokeRouteChanges.length,
      warnings
    },
    newIssues,
    resolvedIssues,
    persistentIssues,
    smokeRouteChanges
  };
}

export function renderDiffJson(diff: RunDiffReport): string {
  return `${JSON.stringify(diff, null, 2)}\n`;
}

export function renderDiffMarkdown(diff: RunDiffReport): string {
  return [
    '# Bug Hunter Replay Diff',
    '',
    '## Summary',
    '',
    `- Baseline run: ${diff.baseline.runId}`,
    `- Current run: ${diff.current.runId}`,
    `- New issues: ${diff.summary.newIssues}`,
    `- Resolved issues: ${diff.summary.resolvedIssues}`,
    `- Persistent issues: ${diff.summary.persistentIssues}`,
    `- Issue delta: ${formatDelta(diff.summary.issueDelta)}`,
    `- Visited page delta: ${formatDelta(diff.summary.visitedPageDelta)}`,
    `- Actions executed delta: ${formatDelta(diff.summary.actionsExecutedDelta)}`,
    `- Smoke route changes: ${diff.summary.smokeRouteChanges}`,
    ...(diff.summary.warnings.length > 0 ? ['', '## Warnings', '', ...diff.summary.warnings.map((warning) => `- ${warning}`)] : []),
    '',
    '## New Issues',
    '',
    renderIssueTable(diff.newIssues, 'No new issues found.'),
    '',
    '## Resolved Issues',
    '',
    renderIssueTable(diff.resolvedIssues, 'No resolved issues found.'),
    '',
    '## Persistent Issues',
    '',
    renderPersistentIssueTable(diff.persistentIssues),
    '',
    '## Smoke Route Changes',
    '',
    renderSmokeRouteChanges(diff.smokeRouteChanges)
  ].join('\n');
}

export function renderDiffConsoleSummary(diff: RunDiffReport): string {
  return [
    'Bug Hunter Replay diff',
    `Baseline: ${diff.baseline.runId} (${diff.baseline.path ?? diff.baseline.startUrl})`,
    `Current: ${diff.current.runId} (${diff.current.path ?? diff.current.startUrl})`,
    `New issues: ${diff.summary.newIssues}`,
    `Resolved issues: ${diff.summary.resolvedIssues}`,
    `Persistent issues: ${diff.summary.persistentIssues}`,
    `Issue delta: ${formatDelta(diff.summary.issueDelta)}`,
    `Visited page delta: ${formatDelta(diff.summary.visitedPageDelta)}`,
    `Actions executed delta: ${formatDelta(diff.summary.actionsExecutedDelta)}`,
    `Smoke route changes: ${diff.summary.smokeRouteChanges}`,
    ...(diff.summary.warnings.length > 0 ? ['Warnings:', ...diff.summary.warnings.map((warning) => `- ${warning}`)] : [])
  ].join('\n');
}

export async function writeDiffArtifacts(diff: RunDiffReport, outputDirectory: string): Promise<void> {
  await mkdir(outputDirectory, { recursive: true });
  await Promise.all([
    writeFile(join(outputDirectory, 'diff-report.json'), renderDiffJson(diff), 'utf8'),
    writeFile(join(outputDirectory, 'diff-report.md'), renderDiffMarkdown(diff), 'utf8')
  ]);
}

export function issueDiffKey(issue: Pick<CapturedIssue, 'type' | 'url' | 'message' | 'metadata' | 'title'>): string {
  return [issue.type, canonicalUrl(issue.url), stableIssueSignature(issue)].join(':');
}

function groupIssues(issues: CapturedIssue[]): GroupedIssues {
  const byKey = new Map<string, CapturedIssue[]>();
  const order: string[] = [];

  for (const issue of issues) {
    const key = issueDiffKey(issue);
    const existing = byKey.get(key);

    if (existing) {
      existing.push(issue);
    } else {
      byKey.set(key, [issue]);
      order.push(key);
    }
  }

  return { byKey, order };
}

function diffIssue(key: string, issues: CapturedIssue[]): DiffIssue {
  const example = issues[0];
  if (!example) {
    throw new Error(`Cannot render diff issue for empty group ${key}`);
  }

  return {
    key,
    type: example.type,
    severity: highestSeverity(issues.map((issue) => issue.severity)),
    title: example.title,
    message: example.message,
    url: example.url,
    count: issues.length,
    examples: issues
  };
}

function persistentDiffIssue(key: string, baselineIssues: CapturedIssue[], currentIssues: CapturedIssue[]): PersistentDiffIssue {
  const baselineExample = baselineIssues[0];
  const currentExample = currentIssues[0];
  if (!baselineExample || !currentExample) {
    throw new Error(`Cannot render persistent diff issue for empty group ${key}`);
  }

  return {
    key,
    type: currentExample.type,
    severityBefore: highestSeverity(baselineIssues.map((issue) => issue.severity)),
    severityAfter: highestSeverity(currentIssues.map((issue) => issue.severity)),
    title: currentExample.title,
    messageBefore: baselineExample.message,
    messageAfter: currentExample.message,
    url: currentExample.url,
    baselineCount: baselineIssues.length,
    currentCount: currentIssues.length,
    countDelta: currentIssues.length - baselineIssues.length,
    baselineExamples: baselineIssues,
    currentExamples: currentIssues
  };
}

function diffSmokeRoutes(baselineRoutes: SmokeRouteResult[] | undefined, currentRoutes: SmokeRouteResult[] | undefined): SmokeRouteDiff[] {
  if (!baselineRoutes || !currentRoutes) {
    return [];
  }

  const baselineByKey = new Map(baselineRoutes.map((route) => [smokeRouteKey(route), route]));
  const currentByKey = new Map(currentRoutes.map((route) => [smokeRouteKey(route), route]));
  const keys = [...new Set([...baselineByKey.keys(), ...currentByKey.keys()])].sort();
  const changes: SmokeRouteDiff[] = [];

  for (const key of keys) {
    const baseline = baselineByKey.get(key);
    const current = currentByKey.get(key);

    if (baseline?.status === current?.status && baseline?.issueCount === current?.issueCount) {
      continue;
    }

    changes.push({
      route: current?.route ?? baseline?.route ?? key,
      url: current?.url ?? baseline?.url ?? key,
      beforeStatus: baseline?.status,
      afterStatus: current?.status,
      beforeIssues: baseline?.issueCount,
      afterIssues: current?.issueCount
    });
  }

  return changes;
}

function diffWarnings(baseline: BugHunterReport, current: BugHunterReport): string[] {
  const warnings: string[] = [];

  if (Boolean(baseline.smoke) !== Boolean(current.smoke)) {
    warnings.push('One report contains smoke summary data and the other does not; issue diff still compares shared issue fields only.');
  }

  if (baseline.startUrl !== current.startUrl) {
    warnings.push(`Start URLs differ: baseline ${baseline.startUrl}, current ${current.startUrl}.`);
  }

  return warnings;
}

function reportRef(report: BugHunterReport, path?: string): DiffReportRef {
  return {
    ...(path ? { path } : {}),
    runId: report.runId,
    startUrl: report.startUrl,
    startedAt: report.startedAt,
    endedAt: report.endedAt,
    issuesFound: report.issues.length,
    visitedPages: report.visitedPages.length,
    actionsExecuted: report.summary.actionsExecuted,
    ...(report.smoke
      ? {
          smokeRoutes: {
            passed: report.smoke.passed,
            failed: report.smoke.failed,
            skipped: report.smoke.skipped
          }
        }
      : {})
  };
}

function renderIssueTable(issues: DiffIssue[], emptyMessage: string): string {
  if (issues.length === 0) {
    return emptyMessage;
  }

  return [
    '| Type | Severity | Count | URL | Message |',
    '| --- | --- | ---: | --- | --- |',
    ...issues.map((issue) =>
      [issue.type, issue.severity, issue.count.toString(), issue.url, issue.message].map(escapeTableCell).join(' | ')
    )
  ]
    .map((line) => (line.startsWith('|') ? line : `| ${line} |`))
    .join('\n');
}

function renderPersistentIssueTable(issues: PersistentDiffIssue[]): string {
  if (issues.length === 0) {
    return 'No persistent issues found.';
  }

  return [
    '| Type | Severity | Count delta | URL | Before | After |',
    '| --- | --- | ---: | --- | --- | --- |',
    ...issues.map((issue) =>
      [
        issue.type,
        `${issue.severityBefore} -> ${issue.severityAfter}`,
        formatDelta(issue.countDelta),
        issue.url,
        issue.messageBefore,
        issue.messageAfter
      ]
        .map(escapeTableCell)
        .join(' | ')
    )
  ]
    .map((line) => (line.startsWith('|') ? line : `| ${line} |`))
    .join('\n');
}

function renderSmokeRouteChanges(changes: SmokeRouteDiff[]): string {
  if (changes.length === 0) {
    return 'No smoke route status changes found.';
  }

  return [
    '| Route | URL | Before | After | Issues before | Issues after |',
    '| --- | --- | --- | --- | ---: | ---: |',
    ...changes.map((change) =>
      [
        change.route,
        change.url,
        change.beforeStatus ?? 'missing',
        change.afterStatus ?? 'missing',
        change.beforeIssues?.toString() ?? '',
        change.afterIssues?.toString() ?? ''
      ]
        .map(escapeTableCell)
        .join(' | ')
    )
  ]
    .map((line) => (line.startsWith('|') ? line : `| ${line} |`))
    .join('\n');
}

function stableIssueSignature(issue: Pick<CapturedIssue, 'type' | 'message' | 'metadata' | 'title'>): string {
  if (issue.type === 'slow_request') {
    const method = stringMetadata(issue, 'method');
    const resourceType = stringMetadata(issue, 'resourceType');
    return ['slow_request', method, resourceType].filter(Boolean).join(':');
  }

  if (issue.type === 'http_4xx' || issue.type === 'http_5xx') {
    return ['http_status', numberMetadata(issue, 'status') ?? statusFromTitle(issue.title) ?? normalizedMessage(issue.message)].join(':');
  }

  if (issue.type === 'blank_page') {
    return 'blank_page';
  }

  return normalizedMessage(issue.message);
}

function canonicalUrl(value: string): string {
  try {
    const url = new URL(value);
    url.hash = '';
    url.protocol = url.protocol.toLowerCase();
    url.hostname = url.hostname.toLowerCase();
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1);
    }

    return url.toString();
  } catch {
    return value.trim().replace(/\s+/g, ' ').toLowerCase();
  }
}

function normalizedMessage(value: string): string {
  return value
    .replace(/\b\d+(?:\.\d+)?ms\b/gi, '<duration>ms')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function highestSeverity(severities: CapturedIssueSeverity[]): CapturedIssueSeverity {
  const rank: Record<CapturedIssueSeverity, number> = {
    info: 0,
    warning: 1,
    error: 2,
    critical: 3
  };

  return severities.reduce<CapturedIssueSeverity>((highest, severity) => (rank[severity] > rank[highest] ? severity : highest), 'info');
}

function smokeRouteKey(route: SmokeRouteResult): string {
  return `${route.route}:${canonicalUrl(route.url)}`;
}

function stringMetadata(issue: Pick<CapturedIssue, 'metadata'>, key: string): string | undefined {
  const value = issue.metadata?.[key];
  return typeof value === 'string' ? value.toLowerCase() : undefined;
}

function numberMetadata(issue: Pick<CapturedIssue, 'metadata'>, key: string): number | undefined {
  const value = issue.metadata?.[key];
  return typeof value === 'number' ? value : undefined;
}

function statusFromTitle(title: string): number | undefined {
  const match = /HTTP\s+(\d{3})/i.exec(title);
  return match ? Number(match[1]) : undefined;
}

function escapeTableCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function formatDelta(value: number): string {
  return value > 0 ? `+${value}` : value.toString();
}
