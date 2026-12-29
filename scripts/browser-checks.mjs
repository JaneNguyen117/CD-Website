import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'astro';
import { chromium, errors as playwrightErrors, firefox, webkit } from 'playwright';

const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]).pathname);
assert.ok(paths.includes('/') && paths.includes('/contact/'), 'Missing homepage or contact route');

async function measureLayout(page) {
  return page.evaluate(() => {
    const widest = Array.from(document.body.querySelectorAll('*'), element => {
      const { width, right } = element.getBoundingClientRect();
      const label = element.id ? '#' + element.id : [...element.classList].map(name => '.' + name).join('');
      return { element: element.localName + label, width, right };
    }).sort((a, b) => b.width - a.width);
    return {
      innerWidth, scrollWidth: document.documentElement.scrollWidth,
      widest: widest.slice(0, 5),
      beyondViewport: widest.filter(item => item.right > innerWidth).slice(0, 5),
    };
  });
}

// A frozen renderer can stall both evaluate() and viewport changes.
// Keep the deadline in Node. On failure checkSite closes the browser in finally.
async function withDeadline(operation, ms, message) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(reject, ms, new playwrightErrors.TimeoutError(message));
  });
  try {
    return await Promise.race([operation, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

async function waitForLayout(page, width, details) {
  // Schedule samples in Node, independent of WebKit's page timers and frames.
  const end = performance.now() + 3000;
  while (true) {
    const remaining = end - performance.now();
    if (remaining <= 0) throw new playwrightErrors.TimeoutError('Layout did not fit within 3s');
    const sample = page.evaluate(() => ({ innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    details.lastSample = await withDeadline(sample, remaining, 'Layout measurement stalled');
    if (details.lastSample.innerWidth === width && details.lastSample.scrollWidth <= width) return;
    await delay(Math.min(50, Math.max(0, end - performance.now())));
  }
}

async function checkWidth(page, path, width) {
  const viewport = { width, height: 800 };
  const details = {};
  try {
    await withDeadline(page.setViewportSize(viewport), 3000, 'Viewport resize timed out');
    await waitForLayout(page, width, details);
  } catch (error) {
    if (!(error instanceof playwrightErrors.TimeoutError)) throw error;
    // A fresh load is diagnostic only. Never replace a failed resize with a pass.
    const collect = async () => {
      details.resized = await measureLayout(page);
      const fresh = await page.context().newPage();
      try {
        await fresh.setViewportSize(viewport);
        await fresh.goto(path);
        details.fresh = await measureLayout(fresh);
      } finally {
        await fresh.close();
      }
    };
    try {
      await withDeadline(collect(), 10_000, 'Diagnostics timed out');
    } catch (diagnosticError) {
      details.diagnosticError = diagnosticError.message;
    }
    const engine = page.context().browser().browserType().name();
    throw new Error(`${engine} layout timeout at ${width}px on ${path}: ${JSON.stringify(details)}`, { cause: error });
  }
}

async function checkSite(engine, origin) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ baseURL: origin, reducedMotion: 'reduce' });
    context.setDefaultTimeout(8000);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Avoid third-party requests and dependence on external fonts.
    await context.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());

    for (const path of [...paths, '/missing-browser-check/']) {
      const response = await page.goto(path);
      const missing = !paths.includes(path);
      assert.equal(response.status(), missing ? 404 : 200, path);
      if (missing) assert.match(await page.title(), /Page not found/);
      for (const width of [1280, 900, 390, 320]) {
        await checkWidth(page, path, width);
        if (width <= 900) {
          const menu = await page.locator('.mobile-menu summary').boundingBox();
          assert.ok(menu && menu.width > 0 && menu.x >= 0 && menu.x + menu.width <= width,
            `${engine.name()} menu outside ${width}px on ${path}: ${JSON.stringify(menu)}`);
        }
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
