import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { BugHunterReport } from '../types/report.js';

export const RUN_INDEX_SCHEMA_VERSION = 1;

export type RunIndexMode = 'run' | 'scan' | 'smoke';

export interface RunIndexEntry {
  runId: string;
  mode: RunIndexMode;
  startUrl: string;
  startedAt: string;
  endedAt: string;
  issuesFound: number;
  actionsDiscovered: number;
  actionsExecuted: number;
  networkEventsCaptured: number;
  reportJsonPath: string;
  reportMarkdownPath: string;
  reportHtmlPath: string;
  reproSpecPath: string;
  tracePath?: string;
}

export interface RunIndex {
  schemaVersion: number;
  updatedAt: string;
  runs: RunIndexEntry[];
}

export interface UpdateRunIndexOptions {
  indexPath?: string;
  updatedAt?: string;
}

export async function updateRunIndex(
  report: BugHunterReport,
  mode: RunIndexMode,
  options: UpdateRunIndexOptions = {}
): Promise<RunIndex> {
  const indexPath = options.indexPath ?? runIndexPathForReport(report);
  const existing = await readRunIndexIfExists(indexPath);
  const entry = runIndexEntryFromReport(report, mode);
  const runs = [entry, ...existing.runs.filter((run) => run.runId !== entry.runId)];
  const index: RunIndex = {
    schemaVersion: RUN_INDEX_SCHEMA_VERSION,
    updatedAt: options.updatedAt ?? new Date().toISOString(),
    runs
  };

  await writeRunIndex(indexPath, index);

  return index;
}

export async function readRunIndex(indexPath: string): Promise<RunIndex> {
  let raw: string;

  try {
    raw = await readFile(indexPath, 'utf8');
  } catch (error) {
    throw new Error(`Unable to read run index at ${indexPath}: ${errorMessage(error)}`);
  }

  return parseRunIndexJson(raw, indexPath);
}

export function parseRunIndexJson(raw: string, label = 'run index JSON'): RunIndex {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${errorMessage(error)}`);
  }

  return validateRunIndex(parsed, label);
}

export function runIndexEntryFromReport(report: BugHunterReport, mode: RunIndexMode): RunIndexEntry {
  return {
    runId: report.runId,
    mode,
    startUrl: report.startUrl,
    startedAt: report.startedAt,
    endedAt: report.endedAt,
    issuesFound: report.summary.issuesFound,
    actionsDiscovered: report.summary.actionsDiscovered,
    actionsExecuted: report.summary.actionsExecuted,
    networkEventsCaptured: report.summary.networkEventsCaptured,
    reportJsonPath: report.artifacts.reportJsonPath,
    reportMarkdownPath: report.artifacts.reportMarkdownPath,
    reportHtmlPath: report.artifacts.reportHtmlPath,
    reproSpecPath: report.artifacts.reproSpecPath,
    ...(report.artifacts.tracePath ? { tracePath: report.artifacts.tracePath } : {})
  };
}

export function runIndexPathForReport(report: BugHunterReport): string {
  return join(report.config.output, 'index.json');
}

async function readRunIndexIfExists(indexPath: string): Promise<RunIndex> {
  let raw: string;

  try {
    raw = await readFile(indexPath, 'utf8');
  } catch (error) {
    if (isNodeError(error) && error.code === 'ENOENT') {
      return {
        schemaVersion: RUN_INDEX_SCHEMA_VERSION,
        updatedAt: new Date(0).toISOString(),
        runs: []
      };
    }

    throw new Error(`Unable to read run index at ${indexPath}: ${errorMessage(error)}`);
  }

  return parseRunIndexJson(raw, indexPath);
}

async function writeRunIndex(indexPath: string, index: RunIndex): Promise<void> {
  await mkdir(dirname(indexPath), { recursive: true });
  const tempPath = `${indexPath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  await rename(tempPath, indexPath);
}

function validateRunIndex(value: unknown, label: string): RunIndex {
  if (!isRecord(value)) {
    throw new Error(`${label} must be a JSON object`);
  }

  const schemaVersion = requireNumber(value, 'schemaVersion', label);
  if (schemaVersion !== RUN_INDEX_SCHEMA_VERSION) {
    throw new Error(`${label}.schemaVersion ${schemaVersion} is not supported`);
  }

  requireString(value, 'updatedAt', label);
  const runs = requireArray(value, 'runs', label);
  runs.forEach((run, index) => validateRunIndexEntry(run, `${label}.runs[${index}]`));

  return value as unknown as RunIndex;
}

function validateRunIndexEntry(value: unknown, label: string): void {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }

  requireString(value, 'runId', label);
  const mode = requireString(value, 'mode', label);
  if (mode !== 'run' && mode !== 'scan' && mode !== 'smoke') {
    throw new Error(`${label}.mode has unsupported mode '${mode}'`);
  }

  requireString(value, 'startUrl', label);
  requireString(value, 'startedAt', label);
  requireString(value, 'endedAt', label);
  requireNumber(value, 'issuesFound', label);
  requireNumber(value, 'actionsDiscovered', label);
  requireNumber(value, 'actionsExecuted', label);
  requireNumber(value, 'networkEventsCaptured', label);
  requireString(value, 'reportJsonPath', label);
  requireString(value, 'reportMarkdownPath', label);
  requireString(value, 'reportHtmlPath', label);
  requireString(value, 'reproSpecPath', label);
  if ('tracePath' in value) {
    requireString(value, 'tracePath', label);
  }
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
