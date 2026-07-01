import { writeFile } from 'node:fs/promises';

import { renderHtmlReport } from '../reporters/html.js';
import type { BugHunterReport } from '../types/report.js';

export { renderHtmlReport };

export async function writeHtmlReport(report: BugHunterReport, path: string): Promise<void> {
  await writeFile(path, renderHtmlReport(report), 'utf8');
}
