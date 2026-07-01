import { writeFile } from 'node:fs/promises';

import type { BugHunterReport } from '../types/report.js';

export function renderJsonReport(report: BugHunterReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export async function writeJsonReport(report: BugHunterReport, path: string): Promise<void> {
  await writeFile(path, renderJsonReport(report), 'utf8');
}
