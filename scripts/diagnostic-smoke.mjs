import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const mode = process.env.SAFARIO_TEST_MODE || 'auth';
const port = mode === 'dashboard' ? 4174 : 4173;
const baseUrl = 'http://127.0.0.1:' + port;
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: process.env
});
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });

const errors = [];
let browser;

async function waitForServer(url, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    if (server.exitCode !== null) throw new Error('Vite preview server exited early.\\n' + serverOutput);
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
  await waitForServer(baseUrl + '/');
  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
  page.on('pageerror', error => errors.push('PAGEERROR: ' + (error.stack || error.message || String(error))));

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2500);

  const errorHeading = page.getByRole('heading', { name: 'SAFARIO se nepodařilo spustit' });
  if (await errorHeading.count()) {
    const visibleMessage = await page.locator('main pre').first().textContent().catch(() => '');
    const details = await page.locator('details pre').textContent().catch(() => '');
    errors.push('ERROR_BOUNDARY: ' + visibleMessage + '\\n' + details);
  }

  if (mode === 'auth') {
    // With valid Supabase settings SAFARIO shows sign-in. Without them the
    // app intentionally enters local-only mode and asks the user to create a PIN.
    const emailField = page.locator('input[type="email"]');
    const pinSetup = page.locator('.pin-lock input[type="password"]');
    await Promise.race([
      emailField.waitFor({ state: 'visible', timeout: 15000 }),
      pinSetup.first().waitFor({ state: 'visible', timeout: 15000 })
    ]).catch(async error => {
      await page.screenshot({ path: 'diagnostic-auth-failure.png', fullPage: true }).catch(() => {});
      console.error('SAFARIO_VISIBLE_TEXT=' + (await page.locator('body').innerText().catch(() => '<body unavailable>')));
      console.error('SAFARIO_CURRENT_URL=' + page.url());
      console.error('SAFARIO_ROOT_HTML=' + (await page.locator('#root').innerHTML().catch(() => '<root unavailable>')).slice(0, 12000));
      throw error;
    });
    if (await emailField.isVisible().catch(() => false)) {
      await assertVisible('input[type="password"]', 'password field on the sign-in screen');
      console.log('SAFARIO_AUTH_STARTUP=PASS mode=cloud-sign-in');
    } else {
      if (await pinSetup.count() !== 2) throw new Error('Local-only mode did not show both PIN setup fields.');
      console.log('SAFARIO_AUTH_STARTUP=PASS mode=local-only-pin-setup');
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
      await page.getByRole('heading', { name: check.heading, exact: true }).first().waitFor({ state: 'visible', timeout: 10000 });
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
  if (server.exitCode === null) {
    server.kill('SIGTERM');
    await Promise.race([
      new Promise(resolve => server.once('close', resolve)),
      delay(3000)
    ]);
  }
}
