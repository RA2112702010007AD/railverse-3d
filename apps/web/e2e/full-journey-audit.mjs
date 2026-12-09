import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/ASUS/Desktop/railverse-3d/node_modules/playwright/index.mjs';

const SCRATCH_DIR =
  'C:/Users/ASUS/.gemini/antigravity/brain/f17be0ef-30e6-4639-a425-4d713538684f/scratch';
const ROOT_DIR = 'C:/Users/ASUS/Desktop/railverse-3d';

async function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // ignore
  }
}

async function run() {
  await fs.mkdir(SCRATCH_DIR, { recursive: true });

  const apiProc = spawn('npm', ['--workspace=@railverse/api', 'run', 'start'], {
    cwd: ROOT_DIR,
    shell: true,
    env: { ...process.env, PORT: '4000', ALLOW_DEMO_DB_FALLBACK: 'true' },
    stdio: 'pipe',
  });

  const webProc = spawn(
    'npm',
    ['--workspace=@railverse/web', 'run', 'preview', '--', '--port', '5173', '--strictPort'],
    {
      cwd: ROOT_DIR,
      shell: true,
      env: { ...process.env },
      stdio: 'pipe',
    }
  );

  let browser;
  try {
    await waitForUrl('http://localhost:4000/api/v1/health/ready');
    await waitForUrl('http://localhost:5173/');

    browser = await chromium.launch({
      executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-gl=angle',
        '--use-angle=swiftshader',
      ],
    });

    const pageErrors = [];
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Open landing page
    console.log('Step 1: Open landing page...');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'RAILVERSE 3D', exact: true }).waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForSelector('canvas', { timeout: 15000 });
    await page.waitForTimeout(800);
    const landingMetrics = await page.evaluate(() => window.__RAILVERSE_3D_METRICS__);
    console.log('Landing 3D metrics:', JSON.stringify(landingMetrics));

    // 2. Search for a journey (JU -> JSM)
    console.log('Step 2: Search for journey...');
    await page.locator('form button[type="submit"]').first().click();
    await page.waitForURL('**/trains*', { timeout: 10000 });

    // 3. Select a demo train (#12490 or #14810)
    console.log('Step 3: Select demo train...');
    await page.getByRole('button', { name: /Explore/i }).first().click();
    await page.waitForURL('**/experience/*', { timeout: 15000 });
    await page.waitForSelector('canvas', { timeout: 20000 });

    // 4-5. View 3D train & select travel class
    console.log('Steps 4-5: View 3D train & select travel class...');
    const classBtn = page.getByRole('button', { name: /AC Chair Car|Executive|AC Three Tier/i }).first();
    await classBtn.waitFor({ state: 'visible', timeout: 25000 });
    await classBtn.click();

    // 6-7. Select coach & open cutaway view
    console.log('Steps 6-7: Select coach & open cutaway view...');
    await page.getByRole('button', { name: /Choose (AC Chair Car|Executive|AC Three Tier)/i }).first().click();
    const berthQuickPick = page.locator('button').filter({ hasText: /\d+[A-E]$|-\w{1,3}$/ }).first();
    await berthQuickPick.waitFor({ state: 'visible', timeout: 20000 });

    // 8. Select berth preference
    console.log('Step 8: Select berth preference...');
    await berthQuickPick.click();
    await page.getByRole('button', { name: /Explore inside/i }).waitFor({ state: 'visible', timeout: 20000 });

    // 9. Enter coach interior & test drag look-around
    console.log('Step 9: Enter coach interior & verify 3D metrics...');
    await page.getByRole('button', { name: /Explore inside/i }).click();
    await page.getByText(/Inside Coach/i).waitFor({ state: 'visible', timeout: 25000 });
    await page.waitForTimeout(700);
    const interiorMetrics = await page.evaluate(() => window.__RAILVERSE_3D_METRICS__);
    console.log('Interior 3D metrics:', JSON.stringify(interiorMetrics));
    if (!interiorMetrics || interiorMetrics.drawCalls <= 0) {
      throw new Error('Expected active WebGL draw calls in interior view!');
    }

    await page.mouse.move(720, 380);
    await page.mouse.down();
    await page.mouse.move(880, 340, { steps: 10 });
    await page.mouse.up();

    // 10. Return to booking flow
    console.log('Step 10: Continue booking...');
    await page.getByRole('button', { name: /Continue booking/i }).click();
    await page.waitForURL('**/booking/passengers', { timeout: 10000 });

    // 11. Enter passenger details
    console.log('Step 11: Enter passenger details...');
    await page.getByRole('button', { name: /Save & Continue to Summary/i }).click();
    await page.waitForURL('**/booking/review', { timeout: 10000 });

    // 12. Review fare
    console.log('Step 12: Review fare...');
    await page.getByText(/Fare Breakdown/i).first().waitFor({ state: 'visible', timeout: 8000 });
    await page.getByRole('button', { name: /Proceed to Payment/i }).click();
    await page.waitForURL('**/booking/payment', { timeout: 10000 });

    // 13-14. Complete simulated payment & generate demo ticket
    console.log('Steps 13-14: Complete simulated payment & inspect demo ticket...');
    await page.getByRole('button', { name: /Simulate Successful Payment/i }).click();
    await page.waitForURL('**/ticket/RV-DEMO-*', { timeout: 15000 });
    await page.getByTestId('demo-ticket-qr').waitFor({ state: 'visible', timeout: 10000 });
    await page.getByText(/DEMO TICKET — NOT VALID FOR TRAVEL/i).first().waitFor({ state: 'visible' });
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'audit_final_ticket.png') });

    // 15-16. Open user dashboard & cancel demo booking
    console.log('Steps 15-16: Open User Dashboard & cancel demo booking...');
    await page.goto('http://localhost:5173/dashboard', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /^Cancel$/i }).first().waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('button', { name: /^Cancel$/i }).first().click();
    await page.getByText(/REFUNDED|CANCELLED/i).first().waitFor({ state: 'visible', timeout: 10000 });
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'audit_user_cancelled.png') });

    // Mobile adaptive 3D & touch verification (390x844)
    console.log('Mobile Audit (390x844): Adaptive quality & touch...');
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const mPage = await mobileCtx.newPage();
    mPage.on('pageerror', (err) => pageErrors.push(err.message));
    await mPage.goto('http://localhost:5173/experience/14810', { waitUntil: 'networkidle' });
    await mPage.waitForSelector('canvas', { timeout: 20000 });
    await mPage.waitForTimeout(900);
    const mobileMetrics = await mPage.evaluate(() => window.__RAILVERSE_3D_METRICS__);
    console.log('Mobile 3D metrics:', JSON.stringify(mobileMetrics));
    if (!mobileMetrics || mobileMetrics.qualityTier !== 'balanced') {
      throw new Error(`Expected balanced mobile qualityTier, got ${JSON.stringify(mobileMetrics)}`);
    }

    if (pageErrors.length > 0) {
      throw new Error(`Page errors recorded: ${pageErrors.join(' | ')}`);
    }

    console.log('COMPLETE 16-STEP PRODUCTION AUDIT PASSED!');
  } finally {
    if (browser) await browser.close();
    killTree(apiProc);
    killTree(webProc);
  }
}

run().catch((err) => {
  console.error('AUDIT FAILED:', err);
  process.exit(1);
});
