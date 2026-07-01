#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

import { createCliProgram, normalizeCliArgv, parsePositiveInteger } from './cli/index.js';

export { createCliProgram, normalizeCliArgv, parsePositiveInteger };

const entrypoint = process.argv[1] ? pathToFileURL(process.argv[1]).href : undefined;

if (entrypoint === import.meta.url) {
  createCliProgram().parse(normalizeCliArgv(process.argv));
}
