import { test, expect } from 'playwright/test';

test('reproduces issue-1 console_error', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger console error').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(consoleErrors.some(message => message.includes('demo console error'))).toBe(true);
});

test('reproduces issue-2 page_error', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger page error').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(pageErrors.some(message => message.includes('demo page error'))).toBe(true);
});

test('reproduces issue-3 console_error', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger network error').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(consoleErrors.some(message => message.includes('Failed to load resource: net::ERR_EMPTY_RESPONSE'))).toBe(true);
});

test('reproduces issue-4 console_error', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger server error').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(consoleErrors.some(message => message.includes('Failed to load resource: the server responded with a status of 500 (Internal Server Error)'))).toBe(true);
});

test('reproduces issue-5 console_error', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByLabel('Email').fill('bug-hunter-test');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(consoleErrors.some(message => message.includes('demo email filled'))).toBe(true);
});

test('reproduces issue-6 console_error', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  const action16Option = await page.getByLabel('Plan').locator('option').evaluateAll((options) => {
    const option = options.find((element) => (element as HTMLOptionElement).value !== '');
    return option ? (option as HTMLOptionElement).value : undefined;
  });
  if (action16Option) {
    await page.getByLabel('Plan').selectOption(action16Option);
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(consoleErrors.some(message => message.includes('demo plan selected'))).toBe(true);
});

test('reproduces issue-7 slow_request', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(slowRequests.some(request => request.durationMs > 100)).toBe(true);
});

test('reproduces issue-8 request_failed', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger network error').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(failedRequests.length).toBeGreaterThan(0);
});

test('reproduces issue-9 http_5xx', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger server error').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(responseStatuses.some(response => response.status === 500)).toBe(true);
});

test('reproduces issue-10 slow_request', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByText('Trigger slow API').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  expect(slowRequests.some(request => request.durationMs > 100)).toBe(true);
});

test('reproduces issue-11 blank_page', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const responseStatuses: Array<{ url: string; status: number }> = [];
  const requestStarts = new Map<string, number>();
  const slowRequests: Array<{ url: string; durationMs: number }> = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requestStarts.set(request.url(), Date.now()));
  page.on('requestfailed', request => failedRequests.push(request.url()));
  page.on('response', response => {
    responseStatuses.push({ url: response.url(), status: response.status() });
    const startedAt = requestStarts.get(response.url());
    if (startedAt !== undefined) slowRequests.push({ url: response.url(), durationMs: Date.now() - startedAt });
  });

  await page.goto('http://127.0.0.1:4176/');
  await page.getByLabel('Trigger blank page').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'repro-screenshot.png', fullPage: true });
  const blankPage = await page.evaluate(() => {
    const textLength = document.body.innerText.trim().length;
    const visibleElementCount = Array.from(document.body.querySelectorAll('*')).filter((element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    }).length;
    return { textLength, visibleElementCount };
  });
  expect(blankPage.textLength).toBeLessThan(20);
  expect(blankPage.visibleElementCount).toBeLessThanOrEqual(2);
});

