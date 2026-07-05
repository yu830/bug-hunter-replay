import { readFile } from 'node:fs/promises';

import type { BugHunterReport } from '../types/report.js';
import { parseReportJson } from './schema_core.js';

export {
  parseReportJson,
  REPORT_SCHEMA_VERSION,
  reportSchemaVersion,
  validateReport
} from './schema_core.js';

export async function readBugHunterReport(path: string): Promise<BugHunterReport> {
  let raw: string;

  try {
    raw = await readFile(path, 'utf8');
  } catch (error) {
    throw new Error(`Unable to read report JSON at ${path}: ${errorMessage(error)}`);
  }

  return parseReportJson(raw, path);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
