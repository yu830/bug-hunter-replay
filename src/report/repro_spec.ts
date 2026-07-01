import { writeFile } from 'node:fs/promises';

import { renderReproSpec } from '../reporters/repro-spec.js';
import type { BugHunterReport } from '../types/report.js';

export { renderReproSpec };

export async function writeReproSpec(report: BugHunterReport, path: string): Promise<void> {
  await writeFile(path, renderReproSpec(report), 'utf8');
}
