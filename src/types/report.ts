import type { ActionStep } from './action.js';
import type { BugHunterRunConfig } from './config.js';
import type { NetworkEvent, RawCapturedEvent } from './event.js';

export type CapturedIssueType =
  | 'console_error'
  | 'page_error'
  | 'request_failed'
  | 'http_4xx'
  | 'http_5xx'
  | 'action_failed'
  | 'slow_request'
  | 'blank_page';

export type CapturedIssueSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface CapturedIssue {
  id: string;
  dedupeKey: string;
  type: CapturedIssueType;
  severity: CapturedIssueSeverity;
  title: string;
  message: string;
  url: string;
  stepId?: string;
  actionPath: string[];
  screenshot?: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface BugHunterReportSummary {
  actionsDiscovered: number;
  actionsExecuted: number;
  issuesFound: number;
  networkEventsCaptured: number;
}

export interface BugHunterReportArtifacts {
  reportJsonPath: string;
  reportMarkdownPath: string;
  reportHtmlPath: string;
  reproSpecPath: string;
  tracePath?: string;
  screenshots: string[];
}

export interface BugHunterIssueGroup {
  type: CapturedIssueType;
  count: number;
  highestSeverity: CapturedIssueSeverity;
  issueIds: string[];
  severityCounts: Partial<Record<CapturedIssueSeverity, number>>;
}

export interface BugHunterActionTimelineItem {
  id: string;
  index: number;
  type: string;
  label: string;
  status: string;
  urlBefore: string;
  urlAfter?: string;
  screenshotBefore?: string;
  screenshotAfter?: string;
  skipReason?: string;
  errorMessage?: string;
}

export type SmokeRouteStatus = 'passed' | 'failed' | 'skipped';

export interface SmokeRouteResult {
  route: string;
  url: string;
  status: SmokeRouteStatus;
  httpStatus?: number;
  errorMessage?: string;
  screenshot?: string;
  skipReason?: string;
  issueCount: number;
}

export interface SmokeReportSummary {
  routes: SmokeRouteResult[];
  routesChecked: number;
  routesPassed: number;
  routesFailed: number;
  routesSkipped: number;
  passed: number;
  failed: number;
  skipped: number;
  issueCount: number;
}

export type BugHunterReportMode = 'scan' | 'smoke';

export interface BugHunterReport {
  schemaVersion?: number;
  mode?: BugHunterReportMode;
  runId: string;
  startUrl: string;
  startedAt: string;
  endedAt: string;
  config: BugHunterRunConfig;
  summary: BugHunterReportSummary;
  issueGroups?: BugHunterIssueGroup[];
  actionTimeline?: BugHunterActionTimelineItem[];
  visitedPages: string[];
  actions: ActionStep[];
  issues: CapturedIssue[];
  events: RawCapturedEvent[];
  networkEvents: NetworkEvent[];
  smoke?: SmokeReportSummary;
  artifacts: BugHunterReportArtifacts;
}
