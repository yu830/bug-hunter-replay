import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { BugHunterReport } from '../types/report.js';
import {
  parseRunIndexJson,
  RUN_INDEX_SCHEMA_VERSION,
  type RunIndex,
  type RunIndexEntry,
  type RunIndexMode
} from './run_index_core.js';

export {
  parseRunIndexJson,
  RUN_INDEX_SCHEMA_VERSION,
  validateRunIndex,
  type RunIndex,
  type RunIndexEntry,
  type RunIndexMode
} from './run_index_core.js';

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

export function runIndexEntryFromReport(report: BugHunterReport, mode: RunIndexMode): RunIndexEntry {
  const artifactPaths = {
    reportJsonPath: report.artifacts.reportJsonPath,
    reportMarkdownPath: report.artifacts.reportMarkdownPath,
    reportHtmlPath: report.artifacts.reportHtmlPath,
    reproSpecPath: report.artifacts.reproSpecPath,
    ...(report.artifacts.tracePath ? { tracePath: report.artifacts.tracePath } : {})
  };

  return {
    runId: report.runId,
    mode,
    target: report.startUrl,
    startUrl: report.startUrl,
    startedAt: report.startedAt,
    endedAt: report.endedAt,
    issuesFound: report.summary.issuesFound,
    actionsDiscovered: report.summary.actionsDiscovered,
    actionsExecuted: report.summary.actionsExecuted,
    networkEventsCaptured: report.summary.networkEventsCaptured,
    artifactPaths,
    reportJsonPath: artifactPaths.reportJsonPath,
    reportMarkdownPath: artifactPaths.reportMarkdownPath,
    reportHtmlPath: artifactPaths.reportHtmlPath,
    reproSpecPath: artifactPaths.reproSpecPath,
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

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
