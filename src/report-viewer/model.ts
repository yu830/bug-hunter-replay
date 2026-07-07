import { parseRunIndexJson, type RunIndex, type RunIndexEntry } from '../report/run_index_core.js';
import { parseReportJson } from '../report/schema_core.js';
import type { ActionStep } from '../types/action.js';
import type { NetworkEvent } from '../types/event.js';
import type {
  BugHunterReport,
  CapturedIssue,
  CapturedIssueSeverity,
  CapturedIssueType
} from '../types/report.js';

export const ISSUE_TYPE_ORDER: CapturedIssueType[] = [
  'console_error',
  'page_error',
  'request_failed',
  'http_4xx',
  'http_5xx',
  'slow_request',
  'blank_page',
  'action_failed'
];

export const SEVERITY_ORDER: CapturedIssueSeverity[] = ['critical', 'error', 'warning', 'info'];

export interface ViewerRun {
  runId: string;
  mode: string;
  startUrl: string;
  startedAt: string;
  endedAt: string;
  issuesFound: number;
  actionsExecuted: number;
  reportJsonPath?: string;
  sourceLabel: string;
}

export interface IssueView {
  id: string;
  type: CapturedIssueType;
  severity: CapturedIssueSeverity;
  title: string;
  message: string;
  url: string;
  stepId?: string;
  actionPath: string[];
  screenshot?: string;
  screenshotUrl?: string;
  timestamp?: string;
  metadata: Array<{ key: string; value: string }>;
}

export interface IssueGroup {
  type: CapturedIssueType;
  count: number;
  highestSeverity: CapturedIssueSeverity;
  issues: IssueView[];
}

export interface SeveritySummary {
  severity: CapturedIssueSeverity;
  count: number;
}

export interface ActionTimelineItem {
  id: string;
  index: number;
  type: string;
  label: string;
  selector: string;
  depth: number;
  status: string;
  skipReason?: string;
  urlBefore: string;
  urlAfter?: string;
  screenshotBefore?: string;
  screenshotBeforeUrl?: string;
  screenshotAfter?: string;
  screenshotAfterUrl?: string;
  actionPath: string[];
  errorMessage?: string;
}

export interface NetworkProblemRow {
  id: string;
  method: string;
  url: string;
  status?: number;
  durationMs?: number;
  failedText?: string;
  resourceType: string;
  reason: 'failed' | 'http_error' | 'slow_request';
  startedAt: string;
}

export interface DiffSummaryView {
  baselineRunId: string;
  currentRunId: string;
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

export interface DiffIssueList {
  newIssues: IssueView[];
  resolvedIssues: IssueView[];
  persistentIssues: IssueView[];
}

export interface DiffIssue {
  type: CapturedIssueType;
  severity: CapturedIssueSeverity;
  title: string;
  message: string;
  url: string;
  examples?: CapturedIssue[];
  baselineExamples?: CapturedIssue[];
  currentExamples?: CapturedIssue[];
}

export interface RunDiffReport {
  baseline: { runId: string };
  current: { runId: string };
  summary: DiffSummaryView;
  newIssues: DiffIssue[];
  resolvedIssues: DiffIssue[];
  persistentIssues: DiffIssue[];
}

export const REPRO_SPEC_UNAVAILABLE_MESSAGE =
  'Repro spec text unavailable for this run. Use the command/path shown in the report artifacts.';

export function parseViewerReport(raw: string, label: string): BugHunterReport {
  return parseReportJson(raw, label);
}

export function parseViewerRunIndex(raw: string, label: string): RunIndex {
  return parseRunIndexJson(raw, label);
}

export function parseViewerDiff(raw: string, label: string): RunDiffReport {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${errorMessage(error)}`);
  }

  if (!isRecord(parsed) || !isRecord(parsed.baseline) || !isRecord(parsed.current) || !isRecord(parsed.summary)) {
    throw new Error(`${label} must be a Bug Hunter Replay diff report`);
  }

  return parsed as unknown as RunDiffReport;
}

export function runFromReport(report: BugHunterReport, sourceLabel: string): ViewerRun {
  return {
    runId: report.runId,
    mode: report.mode ?? 'scan',
    startUrl: report.startUrl,
    startedAt: report.startedAt,
    endedAt: report.endedAt,
    issuesFound: report.summary.issuesFound,
    actionsExecuted: report.summary.actionsExecuted,
    reportJsonPath: report.artifacts?.reportJsonPath,
    sourceLabel
  };
}

export function runsFromIndex(index: RunIndex): ViewerRun[] {
  return index.runs.map((run) => runFromIndexEntry(run));
}

export function runFromIndexEntry(entry: RunIndexEntry): ViewerRun {
  return {
    runId: entry.runId,
    mode: entry.mode,
    startUrl: entry.target || entry.startUrl,
    startedAt: entry.startedAt,
    endedAt: entry.endedAt,
    issuesFound: entry.issuesFound,
    actionsExecuted: entry.actionsExecuted,
    reportJsonPath: entry.artifactPaths?.reportJsonPath ?? entry.reportJsonPath,
    sourceLabel: 'reports/index.json'
  };
}

export function buildReproSpecCommand(report: BugHunterReport): string {
  return `corepack pnpm exec playwright test ${report.artifacts.reproSpecPath}`;
}

export function resolveReproSpecFetchPath(
  report: BugHunterReport,
  reportPath: string | undefined
): string | undefined {
  if (!reportPath) {
    return undefined;
  }

  return resolveArtifactUrl(reportPath, report.artifacts.reproSpecPath);
}

export function groupIssuesByType(report: BugHunterReport, reportPath?: string): IssueGroup[] {
  const views = report.issues.map((issue) => issueToView(issue, reportPath));

  return ISSUE_TYPE_ORDER.map((type) => {
    const issues = views.filter((issue) => issue.type === type);
    return {
      type,
      count: issues.length,
      highestSeverity: highestSeverity(issues.map((issue) => issue.severity)),
      issues
    };
  });
}

export function issueSeveritySummary(report: BugHunterReport): SeveritySummary[] {
  return SEVERITY_ORDER.map((severity) => ({
    severity,
    count: report.issues.filter((issue) => deriveIssueSeverity(issue) === severity).length
  }));
}

export function issueToView(issue: CapturedIssue, reportPath?: string): IssueView {
  return {
    id: issue.id,
    type: issue.type,
    severity: deriveIssueSeverity(issue),
    title: issue.title,
    message: issue.message,
    url: issue.url,
    stepId: issue.stepId,
    actionPath: issue.actionPath ?? [],
    screenshot: issue.screenshot,
    screenshotUrl: issue.screenshot ? resolveArtifactUrl(reportPath, issue.screenshot) : undefined,
    timestamp: issue.timestamp,
    metadata: metadataEntries(issue.metadata)
  };
}

export function deriveIssueSeverity(issue: Pick<CapturedIssue, 'severity' | 'type'>): CapturedIssueSeverity {
  if (issue.severity) {
    return issue.severity;
  }

  if (issue.type === 'page_error' || issue.type === 'http_5xx') {
    return 'critical';
  }

  if (issue.type === 'request_failed' || issue.type === 'blank_page' || issue.type === 'action_failed') {
    return 'error';
  }

  return 'warning';
}

export function buildActionTimeline(report: BugHunterReport, reportPath?: string): ActionTimelineItem[] {
  return [...report.actions]
    .sort((a, b) => a.index - b.index)
    .map((action) => actionToTimelineItem(action, reportPath));
}

export function actionToTimelineItem(action: ActionStep, reportPath?: string): ActionTimelineItem {
  return {
    id: action.id,
    index: action.index,
    type: action.type,
    label: action.label,
    selector: action.selector,
    depth: action.depth,
    status: action.status,
    skipReason: action.skipReason,
    urlBefore: action.urlBefore,
    urlAfter: action.urlAfter,
    screenshotBefore: action.screenshotBefore,
    screenshotBeforeUrl: action.screenshotBefore
      ? resolveArtifactUrl(reportPath, action.screenshotBefore)
      : undefined,
    screenshotAfter: action.screenshotAfter,
    screenshotAfterUrl: action.screenshotAfter ? resolveArtifactUrl(reportPath, action.screenshotAfter) : undefined,
    actionPath: action.actionPath ?? [],
    errorMessage: action.errorMessage
  };
}

export function buildNetworkProblemRows(report: BugHunterReport): NetworkProblemRow[] {
  const threshold = report.config?.slowThreshold ?? 3000;

  return report.networkEvents
    .filter((event) => isNetworkProblem(event, threshold))
    .map((event) => ({
      id: event.id,
      method: event.method,
      url: event.requestUrl,
      status: event.status,
      durationMs: event.durationMs,
      failedText: event.failedText,
      resourceType: event.resourceType,
      reason: networkProblemReason(event, threshold),
      startedAt: event.startedAt
    }));
}

export function isNetworkProblem(event: NetworkEvent, slowThreshold: number): boolean {
  return Boolean(event.failedText) || Boolean(event.status && event.status >= 400) || Boolean(event.durationMs && event.durationMs > slowThreshold);
}

export function buildDiffSummary(diff: RunDiffReport): DiffSummaryView {
  return {
    baselineRunId: diff.baseline.runId,
    currentRunId: diff.current.runId,
    baselineIssues: diff.summary.baselineIssues,
    currentIssues: diff.summary.currentIssues,
    issueDelta: diff.summary.issueDelta,
    newIssues: diff.summary.newIssues,
    resolvedIssues: diff.summary.resolvedIssues,
    persistentIssues: diff.summary.persistentIssues,
    visitedPageDelta: diff.summary.visitedPageDelta,
    actionsExecutedDelta: diff.summary.actionsExecutedDelta,
    smokeRouteChanges: diff.summary.smokeRouteChanges,
    warnings: diff.summary.warnings ?? []
  };
}

export function buildDiffIssueLists(diff: RunDiffReport): DiffIssueList {
  return {
    newIssues: diff.newIssues.flatMap((issue) => diffIssueExamples(issue, 'current')),
    resolvedIssues: diff.resolvedIssues.flatMap((issue) => diffIssueExamples(issue, 'baseline')),
    persistentIssues: diff.persistentIssues.flatMap((issue) => diffIssueExamples(issue, 'current'))
  };
}

export function toLocalFetchPath(path: string | undefined): string | undefined {
  if (!path) {
    return undefined;
  }

  const trimmed = path.trim();
  if (/^[a-zA-Z]:[\\/]/.test(trimmed) || trimmed.startsWith('\\\\') || trimmed.startsWith('//')) {
    return undefined;
  }

  const normalized = normalizePath(trimmed);

  if (/^[a-zA-Z]:\//.test(normalized)) {
    return undefined;
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(normalized)) {
    return undefined;
  }

  if (normalized.startsWith('/')) {
    return normalized;
  }

  if (normalized.startsWith('./')) {
    return `/${normalized.slice(2)}`;
  }

  if (normalized.startsWith('reports/') || normalized.startsWith('examples/') || normalized.startsWith('viewer/')) {
    return `/${normalized}`;
  }

  return undefined;
}

export function resolveArtifactUrl(reportPath: string | undefined, artifactPath: string): string | undefined {
  const direct = toLocalFetchPath(artifactPath);
  if (direct) {
    return direct;
  }

  const basePath = toLocalFetchPath(reportPath);
  if (!basePath) {
    return undefined;
  }

  const normalizedArtifact = normalizePath(artifactPath);
  const baseDirectory = basePath.slice(0, basePath.lastIndexOf('/'));

  return normalizePath(`${baseDirectory}/${normalizedArtifact}`);
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

function diffIssueExamples(issue: DiffIssue, side: 'baseline' | 'current'): IssueView[] {
  const examples = issue.examples ?? (side === 'baseline' ? issue.baselineExamples : issue.currentExamples) ?? [];

  if (examples.length > 0) {
    return examples.map((example) => issueToView(example));
  }

  return [
    {
      id: `${issue.type}:${issue.url}:${issue.message}`,
      type: issue.type,
      severity: deriveIssueSeverity(issue),
      title: issue.title,
      message: issue.message,
      url: issue.url,
      actionPath: [],
      metadata: []
    }
  ];
}

function highestSeverity(severities: CapturedIssueSeverity[]): CapturedIssueSeverity {
  if (severities.length === 0) {
    return 'info';
  }

  return severities.reduce((highest, severity) =>
    severityRank(severity) < severityRank(highest) ? severity : highest
  );
}

function severityRank(severity: CapturedIssueSeverity): number {
  return SEVERITY_ORDER.indexOf(severity);
}

function networkProblemReason(event: NetworkEvent, slowThreshold: number): NetworkProblemRow['reason'] {
  if (event.failedText) {
    return 'failed';
  }

  if (event.status && event.status >= 400) {
    return 'http_error';
  }

  if (event.durationMs && event.durationMs > slowThreshold) {
    return 'slow_request';
  }

  return 'failed';
}

function metadataEntries(metadata: Record<string, unknown> | undefined): Array<{ key: string; value: string }> {
  if (!metadata) {
    return [];
  }

  return Object.entries(metadata).map(([key, value]) => ({
    key,
    value: typeof value === 'string' ? value : JSON.stringify(value)
  }));
}

function normalizePath(path: string): string {
  return path.trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
