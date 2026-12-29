import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preview } from 'astro';
import { chromium, firefox, webkit } from 'playwright';

const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]).pathname);
assert.ok(paths.includes('/') && paths.includes('/contact/'), 'Missing homepage or contact route');

async function checkSite(engine, origin) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ baseURL: origin, reducedMotion: 'reduce' });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Avoid third-party requests and dependence on external fonts.
    await page.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());

    for (const path of [...paths, '/missing-browser-check/']) {
      const response = await page.goto(path);
      const missing = !paths.includes(path);
      assert.equal(response.status(), missing ? 404 : 200, path);
      if (missing) assert.match(await page.title(), /Page not found/);
      for (const width of [1280, 900, 390, 320]) {
        await page.setViewportSize({ width, height: 800 });
        // Resizing may take another frame to apply the mobile breakpoint.
        await page.waitForFunction(expected =>
          innerWidth === expected && document.documentElement.scrollWidth <= expected,
          width, { timeout: 3000 }).catch(error => {
          throw new Error(engine.name() + ' overflow at ' + width + 'px on ' + path, { cause: error });
        });
        if (path === '/' && width === 1280) {
          for (const selector of ['.site-header', '.terminal']) {
            const filter = await page.locator(selector).evaluate(el => getComputedStyle(el).backdropFilter);
            assert.match(filter, /blur\(14px\)/, selector);
            if (selector === '.site-header') assert.match(filter, /saturate\(1\.2\)/);
          }
        }
      }

      if (path === '/') {
        const menu = page.locator('.mobile-menu summary');
        await menu.click();
        assert.ok(await menu.evaluate(el => el.parentElement.open));
        await page.keyboard.press('Escape');
        assert.ok(await menu.evaluate(el => !el.parentElement.open && document.activeElement === el));
      }
      if (path === '/contact/') {
        const issue = page.locator('#issue');
        await issue.fill('ệ'.repeat(500));
        assert.match(await page.locator('#long-draft').textContent(), /Copy draft/);
        const message = 'Test call & routing + 1';
        await issue.fill(message);
        assert.equal(await page.locator('#long-draft').textContent(), '');
        const draft = new URL(await page.locator('#compose').getAttribute('href'));
        assert.equal(draft.protocol, 'mailto:');
        assert.ok(draft.searchParams.get('body').includes(message));
      }
      if (path.startsWith('/services/') && path !== '/services/') {
        const choices = page.getByRole('radio');
        const count = await choices.count();
        assert.ok(count >= 2, path);
        await choices.first().focus();
        for (let i = 0; i < count; i++) {
          if (i) await page.keyboard.press('ArrowRight');
          assert.ok(await choices.nth(i).isChecked(), path);
          assert.ok(await page.locator('#path-' + i).isVisible(), path);
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'passed', paths.length + 1, 'pages at four widths');
  } finally {
    await browser.close();
  }
}

const server = await preview({ server: { host: '127.0.0.1', port: 4397 } });
try {
  for (const engine of [chromium, firefox, webkit]) {
    await checkSite(engine, 'http://127.0.0.1:' + server.port);
  }
} finally {
  await server.stop();
}
