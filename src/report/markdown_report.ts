import { writeFile } from 'node:fs/promises';

import { renderMarkdownReport } from '../reporters/markdown.js';
import type { BugHunterReport } from '../types/report.js';

export { renderMarkdownReport };

export async function writeMarkdownReport(report: BugHunterReport, path: string): Promise<void> {
  await writeFile(path, renderMarkdownReport(report), 'utf8');
}
