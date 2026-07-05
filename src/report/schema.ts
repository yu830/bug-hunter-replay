import { readFile } from 'node:fs/promises';

import type {
  BugHunterReport,
  BugHunterReportMode,
  CapturedIssueSeverity,
  CapturedIssueType
} from '../types/report.js';

export const REPORT_SCHEMA_VERSION = 1;

const ISSUE_TYPES = new Set<CapturedIssueType>([
  'console_error',
  'page_error',
  'request_failed',
  'http_4xx',
  'http_5xx',
  'action_failed',
  'slow_request',
  'blank_page'
]);

const ISSUE_SEVERITIES = new Set<CapturedIssueSeverity>(['info', 'warning', 'error', 'critical']);
const REPORT_MODES = new Set<BugHunterReportMode>(['scan', 'smoke']);

export async function readBugHunterReport(path: string): Promise<BugHunterReport> {
  let raw: string;

  try {
    raw = await readFile(path, 'utf8');
  } catch (error) {
    throw new Error(`Unable to read report JSON at ${path}: ${errorMessage(error)}`);
  }

  return parseReportJson(raw, path);
}

export function parseReportJson(raw: string, label = 'report JSON'): BugHunterReport {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${errorMessage(error)}`);
  }

  return validateReport(parsed, label);
}

export function reportSchemaVersion(report: Pick<BugHunterReport, 'schemaVersion'>): number {
  return report.schemaVersion ?? REPORT_SCHEMA_VERSION;
}

export function validateReport(value: unknown, label: string): BugHunterReport {
  if (!isRecord(value)) {
    throw new Error(`${label} must be a JSON object`);
  }

  if ('schemaVersion' in value) {
    const schemaVersion = requireNumber(value, 'schemaVersion', label);
    if (schemaVersion !== REPORT_SCHEMA_VERSION) {
      throw new Error(`${label}.schemaVersion ${schemaVersion} is not supported`);
    }
  }

  if ('mode' in value) {
    const mode = requireString(value, 'mode', label);
    if (!REPORT_MODES.has(mode as BugHunterReportMode)) {
      throw new Error(`${label}.mode has unsupported mode '${mode}'`);
    }
  }

  requireString(value, 'runId', label);
  requireString(value, 'startUrl', label);
  requireString(value, 'startedAt', label);
  requireString(value, 'endedAt', label);
  const summary = requireRecord(value, 'summary', label);
  requireNumber(summary, 'actionsDiscovered', `${label}.summary`);
  requireNumber(summary, 'actionsExecuted', `${label}.summary`);
  requireNumber(summary, 'issuesFound', `${label}.summary`);
  requireNumber(summary, 'networkEventsCaptured', `${label}.summary`);
  requireArray(value, 'visitedPages', label).forEach((page, index) =>
    requireArrayString(page, `${label}.visitedPages[${index}]`)
  );
  requireArray(value, 'actions', label);
  const issues = requireArray(value, 'issues', label);

  issues.forEach((issue, index) => validateIssue(issue, `${label}.issues[${index}]`));
  validateOptionalArtifacts(value, label);
  validateOptionalSmoke(value, label);

  return value as unknown as BugHunterReport;
}

function validateIssue(value: unknown, label: string): void {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }

  const type = requireString(value, 'type', label);
  if (!ISSUE_TYPES.has(type as CapturedIssueType)) {
    throw new Error(`${label}.type has unsupported issue type '${type}'`);
  }

  const severity = requireString(value, 'severity', label);
  if (!ISSUE_SEVERITIES.has(severity as CapturedIssueSeverity)) {
    throw new Error(`${label}.severity has unsupported severity '${severity}'`);
  }

  requireString(value, 'title', label);
  requireString(value, 'message', label);
  requireString(value, 'url', label);
}

function validateOptionalArtifacts(value: Record<string, unknown>, label: string): void {
  if (!('artifacts' in value)) {
    return;
  }

  const artifacts = requireRecord(value, 'artifacts', label);
  if ('reportJsonPath' in artifacts) {
    requireString(artifacts, 'reportJsonPath', `${label}.artifacts`);
  }
  if ('reportMarkdownPath' in artifacts) {
    requireString(artifacts, 'reportMarkdownPath', `${label}.artifacts`);
  }
  if ('reportHtmlPath' in artifacts) {
    requireString(artifacts, 'reportHtmlPath', `${label}.artifacts`);
  }
  if ('reproSpecPath' in artifacts) {
    requireString(artifacts, 'reproSpecPath', `${label}.artifacts`);
  }
  if ('screenshots' in artifacts) {
    requireArray(artifacts, 'screenshots', `${label}.artifacts`).forEach((screenshot, index) =>
      requireArrayString(screenshot, `${label}.artifacts.screenshots[${index}]`)
    );
  }
  if ('tracePath' in artifacts) {
    requireString(artifacts, 'tracePath', `${label}.artifacts`);
  }
}

function validateOptionalSmoke(value: Record<string, unknown>, label: string): void {
  if (!('smoke' in value)) {
    return;
  }

  const smoke = requireRecord(value, 'smoke', label);
  if ('routes' in smoke) {
    requireArray(smoke, 'routes', `${label}.smoke`);
  }
  if ('routesChecked' in smoke) {
    requireNumber(smoke, 'routesChecked', `${label}.smoke`);
  }
  if ('routesPassed' in smoke) {
    requireNumber(smoke, 'routesPassed', `${label}.smoke`);
  }
  if ('routesFailed' in smoke) {
    requireNumber(smoke, 'routesFailed', `${label}.smoke`);
  }
  if ('routesSkipped' in smoke) {
    requireNumber(smoke, 'routesSkipped', `${label}.smoke`);
  }
  if ('issueCount' in smoke) {
    requireNumber(smoke, 'issueCount', `${label}.smoke`);
  }
}

function requireRecord(source: Record<string, unknown>, key: string, label: string): Record<string, unknown> {
  const value = source[key];
  if (!isRecord(value)) {
    throw new Error(`${label}.${key} must be an object`);
  }

  return value;
}

function requireArray(source: Record<string, unknown>, key: string, label: string): unknown[] {
  const value = source[key];
  if (!Array.isArray(value)) {
    throw new Error(`${label}.${key} must be an array`);
  }

  return value;
}

function requireString(source: Record<string, unknown>, key: string, label: string): string {
  const value = source[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label}.${key} must be a non-empty string`);
  }

  return value;
}

function requireNumber(source: Record<string, unknown>, key: string, label: string): number {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${label}.${key} must be a finite number`);
  }

  return value;
}

function requireArrayString(value: unknown, label: string): void {
  if (typeof value !== 'string') {
    throw new Error(`${label} must be a string`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
