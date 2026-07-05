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

export function parseRunIndexJson(raw: string, label = 'run index JSON'): RunIndex {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${errorMessage(error)}`);
  }

  return validateRunIndex(parsed, label);
}

export function validateRunIndex(value: unknown, label: string): RunIndex {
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

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
