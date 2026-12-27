#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for capture evidence}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"
mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node - "$CAPTURE_URL" "$CAPTURE_DIR" "$HOME/.local/share/omgithub-playwright" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const [url, output, runtime] = process.argv.slice(2);
const runtimeRequire = createRequire(path.join(runtime, 'package.json'));
let chromium;
try {
  ({ chromium } = runtimeRequire('playwright'));
} catch (error) {
  console.error(`Browser automation package unavailable: ${error.message}`);
  process.exit(75);
}

(async () => {
  let browser;
  try {
    const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (process.platform === 'linux' && !process.env.DISPLAY) {
      const displayFile = path.join(runtime, 'display');
      if (fs.existsSync(displayFile)) process.env.DISPLAY = ':' + fs.readFileSync(displayFile, 'utf8').trim();
    }
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => {
      error.exitCode = 75;
      throw error;
    });
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      let response;
      try {
        response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        if (!response) throw Object.assign(new Error('Navigation returned no response.'), { transient: true });
        if (response.status() >= 500 || response.status() === 408 || response.status() === 429) {
          throw Object.assign(new Error(`Preview temporarily returned HTTP ${response.status()}.`), { transient: true });
        }
        if (!response.ok()) throw new Error(`Preview returned HTTP ${response.status()}.`);
        await page.locator('main .table').waitFor({ state: 'visible', timeout: 30000 });
        await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 });
        await page.waitForTimeout(700);
        const rendered = await page.evaluate(() => ({
          title: document.title,
          text: document.body.innerText,
          cards: document.querySelectorAll('.card').length,
          table: getComputedStyle(document.querySelector('.table')).display,
        }));
        if (!rendered.text.includes('CAOS!') || rendered.cards < 4 || rendered.table === 'none') {
          throw new Error(`Rendered game check failed (${JSON.stringify(rendered)}).`);
        }
        if (pageErrors.length) throw new Error(`Browser rendering error: ${pageErrors.join('; ')}`);
        await page.screenshot({ path: path.join(output, `final-${name}.png`), fullPage: false, timeout: 30000 });
        console.log(`Captured ${name} ${width}x${height}: ${rendered.title}`);
      } catch (error) {
        if (error.transient || error.name === 'TimeoutError' || /net::|Navigation|Target closed|browser has been closed/i.test(error.message)) {
          error.exitCode = 75;
        }
        throw error;
      } finally {
        await page.close().catch(() => {});
      }
    }
  } catch (error) {
    console.error(error);
    process.exitCode = error.exitCode || (error.message?.includes('Executable doesn’t exist') || error.message?.includes('Executable doesn\'t exist') ? 75 : 1);
  } finally {
    if (browser) await browser.close().catch(error => { console.error(error); process.exitCode ||= 75; });
  }
})();
NODE
