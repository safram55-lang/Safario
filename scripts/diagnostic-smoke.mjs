import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const mode = process.env.SAFARIO_TEST_MODE || 'auth';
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

async function assertVisible(selector, description) {
  const locator = typeof selector === 'string' ? page.locator(selector) : selector;
  if (!(await locator.first().isVisible().catch(() => false))) {
    throw new Error('Expected visible UI element: ' + description);
  }
}

let page;
try {
  await waitForServer('http://127.0.0.1:4173/');
  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
  page.on('pageerror', error => errors.push('PAGEERROR: ' + (error.stack || error.message || String(error))));
  page.on('console', message => {
    if (message.type() === 'error') errors.push('CONSOLE_ERROR: ' + message.text());
  });
  page.on('requestfailed', request => errors.push('REQUEST_FAILED: ' + request.url() + ' :: ' + request.failure()?.errorText));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2500);

  const errorHeading = page.getByRole('heading', { name: 'SAFARIO se nepodařilo spustit' });
  if (await errorHeading.count()) {
    const visibleMessage = await page.locator('main pre').first().textContent().catch(() => '');
    const details = await page.locator('details pre').textContent().catch(() => '');
    errors.push('ERROR_BOUNDARY: ' + visibleMessage + '\\n' + details);
  }

  if (mode === 'auth') {
    // The app intentionally waits for both the 1.8-second intro and the
    // Supabase session lookup (with a 5-second timeout) before showing auth.
    try {
      await page.locator('input[type="email"]').waitFor({ state: 'visible', timeout: 12000 });
      await assertVisible('input[type="password"]', 'password field on the sign-in screen');
      console.log('SAFARIO_AUTH_STARTUP=PASS');
    } catch (error) {
      await page.screenshot({ path: 'diagnostic-auth-failure.png', fullPage: true }).catch(() => {});
      console.error('SAFARIO_VISIBLE_TEXT=' + (await page.locator('body').innerText().catch(() => '<body unavailable>')));
      console.error('SAFARIO_CURRENT_URL=' + page.url());
      console.error('SAFARIO_ROOT_HTML=' + (await page.locator('#root').innerHTML().catch(() => '<root unavailable>')).slice(0, 12000));
      console.error('SAFARIO_BROWSER_ERRORS=' + errors.join('\\n'));
      throw error;
    }
  } else if (mode === 'dashboard') {
    const pinInputs = page.locator('.pin-lock input[type="password"]');
    if (await pinInputs.count() !== 2) throw new Error('Expected first-run PIN creation screen with two password fields.');
    await pinInputs.nth(0).fill('1234');
    await pinInputs.nth(1).fill('1234');
    await page.getByRole('button', { name: 'Uložit PIN' }).click();
    await page.locator('.app-shell').waitFor({ state: 'visible', timeout: 10000 });

    const checks = [
      { nav: 'Přehled', heading: 'Finance pod kontrolou' },
      { nav: 'Pohyby', heading: 'Pohyby' },
      { nav: 'Nemovitosti', heading: 'Nemovitosti' },
      { nav: 'Úvěry', heading: 'Úvěry' },
      { nav: 'Investice', heading: 'Investice a úspory' },
      { nav: 'Vozový park', heading: 'Vozový park' },
      { nav: 'Nastavení', heading: 'Nastavení SAFARIO' }
    ];

    for (const check of checks) {
      await page.getByRole('button', { name: check.nav, exact: true }).click();
      await page.getByText(check.heading, { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
      console.log('SAFARIO_SECTION=PASS ' + check.nav);
    }
    console.log('SAFARIO_LOCAL_DASHBOARD=PASS');
  } else {
    throw new Error('Unknown SAFARIO_TEST_MODE: ' + mode);
  }

  if (errors.length) {
    console.error('SAFARIO_DIAGNOSTIC_FAILURE');
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log('SAFARIO_DIAGNOSTIC_SMOKE_TEST=PASS mode=' + mode);
  }
} catch (error) {
  console.error('SAFARIO_DIAGNOSTIC_TEST_ERROR mode=' + mode);
  console.error(error.stack || error.message || String(error));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
