import type { ActionStep } from '../types/action.js';
import type {
  BugHunterActionTimelineItem,
  BugHunterIssueGroup,
  BugHunterReport,
  CapturedIssue,
  CapturedIssueSeverity,
  CapturedIssueType
} from '../types/report.js';

const ISSUE_TYPES: CapturedIssueType[] = [
  'console_error',
  'page_error',
  'request_failed',
  'http_4xx',
  'http_5xx',
  'action_failed',
  'slow_request',
  'blank_page'
];

const SEVERITIES: CapturedIssueSeverity[] = ['critical', 'error', 'warning', 'info'];

export function buildReportIssueGroups(issues: CapturedIssue[]): BugHunterIssueGroup[] {
  return ISSUE_TYPES.map((type) => {
    const matching = issues.filter((issue) => issue.type === type);
    return {
      type,
      count: matching.length,
      highestSeverity: highestSeverity(matching.map((issue) => issue.severity)),
      issueIds: matching.map((issue) => issue.id),
      severityCounts: severityCounts(matching)
    };
  });
}

export function buildReportActionTimeline(actions: ActionStep[]): BugHunterActionTimelineItem[] {
  return [...actions]
    .sort((a, b) => a.index - b.index)
    .map((action) => ({
      id: action.id,
      index: action.index,
      type: action.type,
      label: action.label,
      status: action.status,
      urlBefore: action.urlBefore,
      ...(action.urlAfter ? { urlAfter: action.urlAfter } : {}),
      ...(action.screenshotBefore ? { screenshotBefore: action.screenshotBefore } : {}),
      ...(action.screenshotAfter ? { screenshotAfter: action.screenshotAfter } : {}),
      ...(action.skipReason ? { skipReason: action.skipReason } : {}),
      ...(action.errorMessage ? { errorMessage: action.errorMessage } : {})
    }));
}

export function withReportContractViews(report: BugHunterReport): BugHunterReport {
  return {
    ...report,
    issueGroups: buildReportIssueGroups(report.issues),
    actionTimeline: buildReportActionTimeline(report.actions)
  };
}

function severityCounts(issues: CapturedIssue[]): Partial<Record<CapturedIssueSeverity, number>> {
  const counts: Partial<Record<CapturedIssueSeverity, number>> = {};

  for (const issue of issues) {
    counts[issue.severity] = (counts[issue.severity] ?? 0) + 1;
  }

  return counts;
}

function highestSeverity(severities: CapturedIssueSeverity[]): CapturedIssueSeverity {
  if (severities.length === 0) {
    return 'info';
  }

  return severities.reduce((highest, severity) =>
    SEVERITIES.indexOf(severity) < SEVERITIES.indexOf(highest) ? severity : highest
  );
}
