import {
  buildActionTimeline,
  buildDiffIssueLists,
  buildDiffSummary,
  buildNetworkProblemRows,
  buildReproSpecCommand,
  formatCount,
  groupIssuesByType,
  issueSeveritySummary,
  issueToView,
  parseViewerDiff,
  parseViewerReport,
  parseViewerRunIndex,
  REPRO_SPEC_UNAVAILABLE_MESSAGE,
  resolveReproSpecFetchPath,
  runFromReport,
  runsFromIndex,
  toLocalFetchPath,
  type ActionTimelineItem,
  type DiffIssueList,
  type DiffSummaryView,
  type IssueGroup,
  type IssueView,
  type ViewerRun
} from './model.js';
import type { BugHunterReport, CapturedIssueSeverity, CapturedIssueType } from '../types/report.js';

import './styles.css';

type ActiveTab = 'issues' | 'actions' | 'network' | 'diff' | 'repro';

interface ViewerState {
  report?: BugHunterReport;
  reportPath?: string;
  runs: ViewerRun[];
  activeTab: ActiveTab;
  selectedIssueId?: string;
  selectedType: CapturedIssueType | 'all';
  selectedSeverity: CapturedIssueSeverity | 'all';
  diffSummary?: DiffSummaryView;
  diffIssues?: DiffIssueList;
  reproText: string;
  sourceStatus: string;
  runSearch: string;
}

const SAMPLE_REPORT_PATH = '/examples/reports/sample-report.json';
const SAMPLE_DIFF_PATH = '/examples/reports/diff-report.json';
const LOCAL_INDEX_PATH = '/reports/index.json';

const tabs: Array<{ id: ActiveTab; label: string }> = [
  { id: 'issues', label: 'Issues' },
  { id: 'actions', label: 'Actions' },
  { id: 'network', label: 'Network' },
  { id: 'diff', label: 'Diff' },
  { id: 'repro', label: 'Repro' }
];

const state: ViewerState = {
  runs: [],
  activeTab: 'issues',
  selectedType: 'all',
  selectedSeverity: 'all',
  reproText: '',
  sourceStatus: 'Loading local artifacts...',
  runSearch: ''
};

const refs = {
  sourceStatus: byId('source-status'),
  loadSampleButton: byId('load-sample-button') as HTMLButtonElement,
  reloadIndexButton: byId('reload-index-button') as HTMLButtonElement,
  reportFileInput: byId('report-file-input') as HTMLInputElement,
  diffFileInput: byId('diff-file-input') as HTMLInputElement,
  runSearch: byId('run-search') as HTMLInputElement,
  runsCount: byId('runs-count'),
  runsList: byId('runs-list'),
  currentRunTitle: byId('current-run-title'),
  currentRunMeta: byId('current-run-meta'),
  metricStrip: byId('metric-strip'),
  tabList: byId('tab-list'),
  issuesPanel: byId('issues-panel'),
  actionsPanel: byId('actions-panel'),
  networkPanel: byId('network-panel'),
  diffPanel: byId('diff-panel'),
  reproPanel: byId('repro-panel'),
  detailPanel: byId('detail-panel')
};

refs.loadSampleButton.addEventListener('click', () => {
  void loadSampleReport();
});
refs.reloadIndexButton.addEventListener('click', () => {
  void loadLocalIndex({ preferIndexReport: true });
});
refs.reportFileInput.addEventListener('change', () => {
  void loadReportFile(refs.reportFileInput);
});
refs.diffFileInput.addEventListener('change', () => {
  void loadDiffFile(refs.diffFileInput);
});
refs.runSearch.addEventListener('input', () => {
  state.runSearch = refs.runSearch.value;
  renderRuns();
});

void boot();

async function boot(): Promise<void> {
  renderShell();
  await loadSampleDiff();
  await loadLocalIndex({ preferIndexReport: true });

  if (!state.report) {
    await loadSampleReport();
  }
}

async function loadLocalIndex(options: { preferIndexReport: boolean }): Promise<void> {
  try {
    const raw = await fetchText(LOCAL_INDEX_PATH);
    const index = parseViewerRunIndex(raw, LOCAL_INDEX_PATH);
    const indexRuns = runsFromIndex(index);
    state.runs = mergeRuns(indexRuns, state.report ? [runFromReport(state.report, state.reportPath ?? 'current report')] : []);
    state.sourceStatus = `Loaded local run index: ${index.runs.length} run${index.runs.length === 1 ? '' : 's'}`;

    if (options.preferIndexReport) {
      const firstLoadable = indexRuns.find((run) => toLocalFetchPath(run.reportJsonPath));
      if (firstLoadable?.reportJsonPath) {
        await loadReportFromPath(firstLoadable.reportJsonPath, 'reports/index.json');
        return;
      }
    }

    renderAll();
  } catch {
    state.sourceStatus = 'No local reports/index.json found; showing committed sample artifacts.';
    if (!state.report) {
      await loadSampleReport();
    } else {
      renderAll();
    }
  }
}

async function loadSampleReport(): Promise<void> {
  await loadReportFromPath(SAMPLE_REPORT_PATH, 'committed sample');
}

async function loadReportFromPath(path: string, sourceLabel: string): Promise<void> {
  const fetchPath = toLocalFetchPath(path);
  if (!fetchPath) {
    state.sourceStatus = `Cannot fetch report path from browser: ${path}`;
    renderAll();
    return;
  }

  const raw = await fetchText(fetchPath);
  const report = parseViewerReport(raw, fetchPath);
  await setCurrentReport(report, fetchPath, sourceLabel);
}

async function loadReportFile(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  if (!file) {
    return;
  }

  try {
    const raw = await file.text();
    const report = parseViewerReport(raw, file.name);
    await setCurrentReport(report, undefined, `local file: ${file.name}`);
  } catch (error) {
    state.sourceStatus = errorMessage(error);
    renderAll();
  } finally {
    input.value = '';
  }
}

async function loadDiffFile(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  if (!file) {
    return;
  }

  try {
    const raw = await file.text();
    setCurrentDiff(raw, file.name);
    state.sourceStatus = `Loaded local diff file: ${file.name}`;
  } catch (error) {
    state.sourceStatus = errorMessage(error);
  } finally {
    input.value = '';
    renderAll();
  }
}

async function loadSampleDiff(): Promise<void> {
  try {
    setCurrentDiff(await fetchText(SAMPLE_DIFF_PATH), SAMPLE_DIFF_PATH);
  } catch (error) {
    state.sourceStatus = `Sample diff unavailable: ${errorMessage(error)}`;
  }
}

async function setCurrentReport(report: BugHunterReport, reportPath: string | undefined, sourceLabel: string): Promise<void> {
  state.report = report;
  state.reportPath = reportPath;
  state.selectedIssueId = report.issues[0]?.id;
  state.selectedType = 'all';
  state.selectedSeverity = 'all';
  state.sourceStatus = `Loaded ${sourceLabel}: ${report.runId}`;
  state.runs = mergeRuns([runFromReport(report, sourceLabel)], state.runs);
  state.reproText = await loadReproTextForReport(report, reportPath);
  renderAll();
}

async function loadReproTextForReport(report: BugHunterReport, reportPath: string | undefined): Promise<string> {
  const fetchPath = resolveReproSpecFetchPath(report, reportPath);
  if (!fetchPath) {
    return '';
  }

  try {
    return await fetchText(fetchPath);
  } catch {
    return '';
  }
}

function setCurrentDiff(raw: string, label: string): void {
  const diff = parseViewerDiff(raw, label);
  state.diffSummary = buildDiffSummary(diff);
  state.diffIssues = buildDiffIssueLists(diff);
}

function renderAll(): void {
  renderShell();
  renderRuns();
  renderSummary();
  renderTabs();
  renderActivePanel();
  renderDetails();
}

function renderShell(): void {
  refs.sourceStatus.textContent = state.sourceStatus;
}

function renderRuns(): void {
  const query = state.runSearch.trim().toLowerCase();
  const runs = state.runs.filter((run) =>
    [run.runId, run.mode, run.startUrl, run.sourceLabel].some((field) => field.toLowerCase().includes(query))
  );

  refs.runsCount.textContent = formatCount(runs.length);
  replaceChildren(refs.runsList);

  if (runs.length === 0) {
    refs.runsList.append(emptyState('No matching runs.'));
    return;
  }

  for (const run of runs) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `run-row${state.report?.runId === run.runId ? ' selected' : ''}`;
    button.addEventListener('click', () => {
      if (run.reportJsonPath) {
        void loadReportFromPath(run.reportJsonPath, run.sourceLabel);
      }
    });

    const title = div('run-title', run.runId);
    const meta = div('run-meta', `${run.mode} | ${shortDate(run.startedAt)} | ${run.issuesFound} issues`);
    const url = div('run-url', run.startUrl);
    button.append(title, meta, url);
    refs.runsList.append(button);
  }
}

function renderSummary(): void {
  const report = state.report;
  refs.currentRunTitle.textContent = report ? `Run: ${report.runId}` : 'No report loaded';
  refs.currentRunMeta.textContent = report
    ? `${report.mode ?? 'scan'} | ${report.startUrl} | ${shortDate(report.startedAt)} -> ${shortDate(report.endedAt)}`
    : 'Select a sample, index run, or local report JSON.';
  replaceChildren(refs.metricStrip);

  if (!report) {
    return;
  }

  refs.metricStrip.append(
    metric('Issues', report.summary.issuesFound, 'error'),
    metric('Actions', report.summary.actionsExecuted, 'neutral'),
    metric('Pages', report.visitedPages.length, 'neutral'),
    metric('Network', report.summary.networkEventsCaptured, 'neutral')
  );
}

function renderTabs(): void {
  replaceChildren(refs.tabList);
  for (const tab of tabs) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = state.activeTab === tab.id ? 'active' : '';
    button.id = `${tab.id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `${tab.id}-panel`);
    button.setAttribute('aria-selected', String(state.activeTab === tab.id));
    button.textContent = tab.label;
    button.addEventListener('click', () => {
      state.activeTab = tab.id;
      renderTabs();
      renderActivePanel();
    });
    refs.tabList.append(button);
  }
}

function renderActivePanel(): void {
  const panels: Record<ActiveTab, HTMLElement> = {
    issues: refs.issuesPanel,
    actions: refs.actionsPanel,
    network: refs.networkPanel,
    diff: refs.diffPanel,
    repro: refs.reproPanel
  };

  for (const [tab, panel] of Object.entries(panels) as Array<[ActiveTab, HTMLElement]>) {
    panel.hidden = tab !== state.activeTab;
    if (tab === state.activeTab) {
      replaceChildren(panel);
    }
  }

  if (state.activeTab === 'issues') {
    renderIssues(refs.issuesPanel);
  } else if (state.activeTab === 'actions') {
    renderActions(refs.actionsPanel);
  } else if (state.activeTab === 'network') {
    renderNetwork(refs.networkPanel);
  } else if (state.activeTab === 'diff') {
    renderDiff(refs.diffPanel);
  } else {
    renderRepro(refs.reproPanel);
  }
}

function renderIssues(container: HTMLElement): void {
  const report = state.report;
  if (!report) {
    container.append(emptyState('No report loaded.'));
    return;
  }

  const groups = groupIssuesByType(report, state.reportPath);
  const severity = issueSeveritySummary(report);
  const controls = div('control-strip');
  controls.append(filterButton('all', 'All', totalIssueCount(groups), state.selectedType === 'all', () => {
    state.selectedType = 'all';
    renderActivePanel();
  }));
  for (const group of groups) {
    controls.append(filterButton(group.type, group.type, group.count, state.selectedType === group.type, () => {
      state.selectedType = group.type;
      renderActivePanel();
    }));
  }

  const severityControls = div('severity-strip');
  severityControls.append(filterButton('all', 'All severity', totalIssueCount(groups), state.selectedSeverity === 'all', () => {
    state.selectedSeverity = 'all';
    renderActivePanel();
  }));
  for (const item of severity) {
    severityControls.append(
      filterButton(item.severity, item.severity, item.count, state.selectedSeverity === item.severity, () => {
        state.selectedSeverity = item.severity;
        renderActivePanel();
      })
    );
  }

  const visibleIssues = groups
    .flatMap((group) => group.issues)
    .filter((issue) => state.selectedType === 'all' || issue.type === state.selectedType)
    .filter((issue) => state.selectedSeverity === 'all' || issue.severity === state.selectedSeverity);

  const table = dataTable(
    ['Severity', 'Type', 'URL', 'Message', 'Evidence'],
    visibleIssues.map((issue) => ({
      key: issue.id,
      cells: [
        badge(issue.severity, `severity-${issue.severity}`),
        textNode(issue.type),
        codeText(issue.url),
        textNode(issue.message),
        textNode(issue.screenshot ? issue.screenshot : issue.actionPath.join(' > ') || '-')
      ],
      onClick: () => {
        state.selectedIssueId = issue.id;
        renderDetails();
      }
    }))
  );

  container.append(controls, severityControls, table);
}

function renderActions(container: HTMLElement): void {
  const report = state.report;
  if (!report) {
    container.append(emptyState('No report loaded.'));
    return;
  }

  const rows = buildActionTimeline(report, state.reportPath);
  container.append(
    dataTable(
      ['ID', 'Type', 'Label / selector', 'Depth', 'Status', 'URL before -> after', 'Screenshots'],
      rows.map((action) => ({
        key: action.id,
        cells: [
          codeText(action.id),
          textNode(action.type),
          stacked(action.label, action.selector),
          textNode(String(action.depth)),
          stacked(action.status, action.skipReason ?? action.errorMessage ?? ''),
          stacked(action.urlBefore, action.urlAfter ?? ''),
          textNode([action.screenshotBefore, action.screenshotAfter].filter(Boolean).join(' / ') || '-')
        ],
        onClick: () => {
          selectIssueForAction(action);
        }
      }))
    )
  );
}

function renderNetwork(container: HTMLElement): void {
  const report = state.report;
  if (!report) {
    container.append(emptyState('No report loaded.'));
    return;
  }

  const rows = buildNetworkProblemRows(report);
  container.append(
    div('panel-note', `${rows.length} problem request${rows.length === 1 ? '' : 's'} from ${report.networkEvents.length} captured network events.`),
    dataTable(
      ['Reason', 'Method', 'URL', 'Status', 'Duration', 'Failure', 'Resource'],
      rows.map((row) => ({
        key: row.id,
        cells: [
          badge(row.reason, 'severity-warning'),
          textNode(row.method),
          codeText(row.url),
          textNode(row.status?.toString() ?? '-'),
          textNode(row.durationMs !== undefined ? `${Math.round(row.durationMs)}ms` : '-'),
          textNode(row.failedText ?? '-'),
          textNode(row.resourceType)
        ]
      }))
    )
  );
}

function renderDiff(container: HTMLElement): void {
  if (!state.diffSummary || !state.diffIssues) {
    container.append(emptyState('No diff report loaded.'));
    return;
  }

  const summary = state.diffSummary;
  const metrics = div('metric-strip diff-metrics');
  metrics.append(
    metric('New', summary.newIssues, 'error'),
    metric('Resolved', summary.resolvedIssues, 'success'),
    metric('Persistent', summary.persistentIssues, 'warning'),
    metric('Issue delta', summary.issueDelta, 'neutral')
  );

  const lists = div('diff-lists');
  lists.append(
    diffList('New issues', state.diffIssues.newIssues),
    diffList('Resolved issues', state.diffIssues.resolvedIssues),
    diffList('Persistent issues', state.diffIssues.persistentIssues)
  );

  container.append(
    stacked(`Baseline: ${summary.baselineRunId}`, `Current: ${summary.currentRunId}`),
    metrics,
    lists
  );
}

function renderRepro(container: HTMLElement): void {
  const report = state.report;
  if (!report) {
    container.append(emptyState('No report loaded.'));
    return;
  }

  const command = buildReproSpecCommand(report);
  const tracePath = report.artifacts.tracePath;

  container.append(commandBlock('Run repro spec', command));
  if (tracePath) {
    container.append(commandBlock('Open trace', `corepack pnpm exec playwright show-trace ${tracePath}`));
  } else {
    container.append(div('panel-note', 'No trace path recorded for the current report.'));
  }

  const pre = document.createElement('pre');
  pre.className = 'code-block repro-code';
  pre.textContent = state.reproText || REPRO_SPEC_UNAVAILABLE_MESSAGE;
  container.append(pre);
}

function renderDetails(): void {
  replaceChildren(refs.detailPanel);
  const report = state.report;
  if (!report) {
    refs.detailPanel.append(emptyState('No issue selected.'));
    return;
  }

  const selected = report.issues.find((issue) => issue.id === state.selectedIssueId) ?? report.issues[0];
  if (!selected) {
    refs.detailPanel.append(emptyState('No issues in this report.'));
    return;
  }

  const view = issueToView(selected, state.reportPath);
  const action = selected.stepId ? report.actions.find((item) => item.id === selected.stepId) : undefined;
  refs.detailPanel.append(
    div('pane-header compact', 'Issue Details'),
    badge(view.severity, `severity-${view.severity}`),
    heading(3, view.title),
    detailRow('Type', view.type),
    detailRow('Message', view.message),
    detailRow('URL', view.url),
    detailRow('Action path', view.actionPath.join(' > ') || '-'),
    detailRow('Screenshot', view.screenshot ?? '-')
  );

  if (view.screenshotUrl) {
    const image = document.createElement('img');
    image.className = 'evidence-image';
    image.src = view.screenshotUrl;
    image.alt = `Screenshot evidence for ${view.id}`;
    refs.detailPanel.append(image);
  }

  if (action) {
    refs.detailPanel.append(
      heading(3, 'Related Action'),
      detailRow('Action', `${action.id} | ${action.type} | ${action.status}`),
      detailRow('Selector', action.selector),
      detailRow('URL after', action.urlAfter ?? '-'),
      detailRow('Skip reason', action.skipReason ?? '-')
    );
  }

  if (view.metadata.length > 0) {
    refs.detailPanel.append(heading(3, 'Metadata'));
    for (const item of view.metadata) {
      refs.detailPanel.append(detailRow(item.key, item.value));
    }
  }

  refs.detailPanel.append(
    heading(3, 'Local Commands'),
    commandBlock('Repro', `corepack pnpm exec playwright test ${report.artifacts.reproSpecPath}`),
    report.artifacts.tracePath
      ? commandBlock('Trace', `corepack pnpm exec playwright show-trace ${report.artifacts.tracePath}`)
      : div('panel-note', 'No trace path recorded.')
  );
}

function filterButton(
  value: string,
  label: string,
  count: number,
  active: boolean,
  onClick: () => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = active ? 'filter-chip active' : 'filter-chip';
  button.addEventListener('click', onClick);
  button.append(textNode(label), span('chip-count', formatCount(count)));
  button.disabled = count === 0 && value !== 'all';
  return button;
}

function dataTable(
  headers: string[],
  rows: Array<{ key: string; cells: Node[]; onClick?: () => void }>
): HTMLElement {
  const wrap = div('table-wrap');
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const header of headers) {
    const th = document.createElement('th');
    th.textContent = header;
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement('tbody');
  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.tabIndex = row.onClick ? 0 : -1;
    if (row.onClick) {
      tr.className = 'clickable-row';
      tr.addEventListener('click', row.onClick);
      tr.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          row.onClick?.();
        }
      });
    }
    for (const cell of row.cells) {
      const td = document.createElement('td');
      td.append(cell);
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(tbody);
  wrap.append(table);

  if (rows.length === 0) {
    wrap.append(emptyState('No rows for the current filter.'));
  }

  return wrap;
}

function diffList(title: string, issues: IssueView[]): HTMLElement {
  const section = div('diff-list');
  section.append(heading(3, `${title} (${issues.length})`));
  for (const issue of issues.slice(0, 8)) {
    const item = div('diff-item');
    item.append(badge(issue.severity, `severity-${issue.severity}`), stacked(issue.type, issue.message), codeText(issue.url));
    section.append(item);
  }
  if (issues.length === 0) {
    section.append(emptyState('None'));
  }
  return section;
}

function commandBlock(label: string, command: string): HTMLElement {
  const wrap = div('command-block');
  wrap.append(div('command-label', label), codeText(command));
  return wrap;
}

function metric(label: string, value: number, tone: 'neutral' | 'error' | 'warning' | 'success'): HTMLElement {
  const item = div(`metric metric-${tone}`);
  item.append(div('metric-label', label), div('metric-value', formatCount(value)));
  return item;
}

function selectIssueForAction(action: ActionTimelineItem): void {
  const report = state.report;
  const issue = report?.issues.find((item) => item.stepId === action.id);
  if (issue) {
    state.selectedIssueId = issue.id;
    renderDetails();
  }
}

async function fetchText(path: string): Promise<string> {
  const response = await fetch(path, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`${path} returned HTTP ${response.status}`);
  }

  return response.text();
}

function mergeRuns(preferred: ViewerRun[], existing: ViewerRun[]): ViewerRun[] {
  const byId = new Map<string, ViewerRun>();
  for (const run of [...preferred, ...existing]) {
    if (!byId.has(run.runId)) {
      byId.set(run.runId, run);
    }
  }

  return [...byId.values()];
}

function totalIssueCount(groups: IssueGroup[]): number {
  return groups.reduce((sum, group) => sum + group.count, 0);
}

function detailRow(label: string, value: string): HTMLElement {
  const row = div('detail-row');
  row.append(span('detail-label', label), span('detail-value', value));
  return row;
}

function badge(text: string, className = ''): HTMLElement {
  return span(`badge ${className}`, text);
}

function codeText(text: string): HTMLElement {
  return span('code-text', text);
}

function stacked(primary: string, secondary: string): HTMLElement {
  const wrap = div('stacked');
  wrap.append(span('stacked-primary', primary));
  if (secondary) {
    wrap.append(span('stacked-secondary', secondary));
  }
  return wrap;
}

function emptyState(message: string): HTMLElement {
  return div('empty-state', message);
}

function heading(level: 2 | 3, text: string): HTMLHeadingElement {
  const item = document.createElement(`h${level}`);
  item.textContent = text;
  return item;
}

function div(className: string, text?: string): HTMLDivElement {
  const item = document.createElement('div');
  item.className = className;
  if (text !== undefined) {
    item.textContent = text;
  }
  return item;
}

function span(className: string, text: string): HTMLSpanElement {
  const item = document.createElement('span');
  item.className = className;
  item.textContent = text;
  return item;
}

function textNode(text: string): Text {
  return document.createTextNode(text);
}

function replaceChildren(element: HTMLElement, ...children: Node[]): void {
  element.replaceChildren(...children);
}

function shortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) {
    return value;
  }

  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element #${id}`);
  }

  return element;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
