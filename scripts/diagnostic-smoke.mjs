import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'inherit',
  env: process.env
});

const errors = [];
let browser;

async function waitForServer(url, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await delay(400);
  }
  throw new Error('Vite preview server did not start within 30 seconds.');
}

try {
  await waitForServer('http://127.0.0.1:4173/');
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.stack || error.message || String(error)));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(8000);

  const errorHeading = page.getByRole('heading', { name: 'SAFARIO se nepodařilo spustit' });
  if (await errorHeading.count()) {
    const visibleMessage = await page.locator('main pre').first().textContent().catch(() => '');
    const details = await page.locator('details pre').textContent().catch(() => '');
    errors.push('ERROR_BOUNDARY: ' + visibleMessage + '\\n' + details);
  }

  if (errors.length) {
    console.error('SAFARIO_DIAGNOSTIC_FAILURE');
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    const rootHasContent = await page.locator('#root').evaluate(element => element.childElementCount > 0);
    if (!rootHasContent) throw new Error('React root remained empty after startup.');
    console.log('SAFARIO_DIAGNOSTIC_SMOKE_TEST=PASS');
    console.log('The web app rendered without a captured page error or startup error boundary.');
  }
} catch (error) {
  console.error('SAFARIO_DIAGNOSTIC_TEST_ERROR');
  console.error(error.stack || error.message || String(error));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
