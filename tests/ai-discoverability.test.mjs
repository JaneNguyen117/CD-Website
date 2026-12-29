import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

const distDir = join(process.cwd(), 'dist');
const siteOrigin = 'https://commsdock.com';

const primaryRoutes = ['/', '/services', '/work', '/notes', '/about', '/contact'];
const serviceRoutes = [
  '/services/voice-telecommunications-engineering',
  '/services/voice-network-cloud-infrastructure',
  '/services/software-for-voice-operations',
  '/services/voice-ai-systems',
];
const htmlRoutes = [...primaryRoutes, ...serviceRoutes, '/notes/field-to-api-telecom-software'];
const knownStaticPaths = new Set([
  '/favicon.svg',
  '/og-default.png',
  '/robots.txt',
  '/llms.txt',
  '/rss.xml',
  '/sitemap-index.xml',
  '/sitemap-0.xml',
]);

function fileForRoute(route) {
  return route === '/'
    ? join(distDir, 'index.html')
    : join(distDir, route.slice(1), 'index.html');
}

function readDistFile(...segments) {
  return readFileSync(join(distDir, ...segments), 'utf8');
}

function normalisePath(pathname) {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(['"])(.*?)\\1`, 'i'));
  return match?.[2];
}

function getInternalHrefs(html) {
  const hrefs = [];
  const linkPattern = /<a\b[^>]*\shref\s*=\s*(['"])(.*?)\1/gi;
  let match;

  while ((match = linkPattern.exec(html)) !== null) {
    hrefs.push(match[2]);
  }

  return hrefs;
}

function getJsonLdBlocks(html) {
  const blocks = [];
  const scriptPattern =
    /<script\b(?=[^>]*\btype\s*=\s*(['"])application\/ld\+json\1)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;

  while ((match = scriptPattern.exec(html)) !== null) {
    blocks.push(match[2].trim());
  }

  return blocks;
}

function getJsonLdTypes(html) {
  return getJsonLdBlocks(html).map((block) => JSON.parse(block)['@type']);
}

function getMetaContent(html, attributeName, attributeValue) {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];

  for (const tag of metaTags) {
    if (getAttribute(tag, attributeName) === attributeValue) {
      return getAttribute(tag, 'content');
    }
  }

  return undefined;
}

function assertKnownInternalHref(href, sourceRoute) {
  if (
    href === '' ||
    href.startsWith('#') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:')
  ) {
    return;
  }

  let url;
  try {
    url = new URL(href, siteOrigin);
  } catch {
    assert.fail(`${sourceRoute} has an unparsable href: ${href}`);
  }

  if (url.origin !== siteOrigin) {
    return;
  }

  const pathname = normalisePath(url.pathname);
  const isKnownRoute = htmlRoutes.includes(pathname);
  if (isKnownRoute) assert.ok(url.pathname.endsWith('/'), `${sourceRoute} links to a redirect: ${href}`);
  const isKnownAsset =
    knownStaticPaths.has(pathname) ||
    pathname.startsWith('/_astro/');

  assert.ok(
    isKnownRoute || isKnownAsset,
    `${sourceRoute} links to unknown internal target: ${href}`,
  );
}

describe('AI discoverability output', () => {
  test('HTML routes exist in dist', () => {
    for (const route of htmlRoutes) {
      assert.ok(existsSync(fileForRoute(route)), `${route} should emit an index.html file`);
    }
  });

  test('HTML route internal links resolve to shipped routes or assets', () => {
    for (const route of htmlRoutes) {
      const html = readFileSync(fileForRoute(route), 'utf8');
      const hrefs = getInternalHrefs(html);

      assert.ok(hrefs.length > 0, `${route} should include links`);

      for (const href of hrefs) {
        assertKnownInternalHref(href, route);
      }
    }
  });

  test('HTML routes include parseable JSON-LD with context and type', () => {
    for (const route of htmlRoutes) {
      const html = readFileSync(fileForRoute(route), 'utf8');
      const jsonLdBlocks = getJsonLdBlocks(html);

      assert.ok(jsonLdBlocks.length > 0, `${route} should include JSON-LD`);

      for (const block of jsonLdBlocks) {
        const data = JSON.parse(block);

        assert.ok(data['@context'], `${route} JSON-LD should include @context`);
        assert.ok(data['@type'], `${route} JSON-LD should include @type`);
      }
    }
  });

  test('key routes expose specific JSON-LD schema types', () => {
    const expectedTypesByRoute = new Map([
      ['/about', 'AboutPage'],
      ['/contact', 'ContactPage'],
      ['/notes/field-to-api-telecom-software', 'Article'],
      ['/services', 'Service'],
    ]);

    for (const [route, expectedType] of expectedTypesByRoute) {
      const html = readFileSync(fileForRoute(route), 'utf8');
      const schemaTypes = getJsonLdTypes(html);

      assert.ok(
        schemaTypes.includes(expectedType),
        `${route} should include ${expectedType} JSON-LD`,
      );
    }
  });

  test('the practice is the organization behind service pages and notes', () => {
    for (const route of htmlRoutes) {
      const blocks = getJsonLdBlocks(readFileSync(fileForRoute(route), 'utf8')).map(block => JSON.parse(block));
      const practice = blocks.find(item => item['@type'] === 'Organization');
      assert.equal(practice?.name, 'CommsDock');
      assert.equal(practice['@id'], siteOrigin + '/#practice');
      for (const item of blocks) {
        assert.notEqual(item['@type'], 'Person');
        if (item.provider) assert.equal(item.provider['@id'], practice['@id']);
        if (item['@type'] === 'Article') assert.equal(item.author['@id'], practice['@id']);
      }
    }
  });

  test('HTML routes expose OG and Twitter images for the default social image', () => {
    const expectedImage = `${siteOrigin}/og-default.png`;

    for (const route of htmlRoutes) {
      const html = readFileSync(fileForRoute(route), 'utf8');

      assert.equal(getMetaContent(html, 'property', 'og:image'), expectedImage, `${route} should include og:image`);
      assert.equal(
        getMetaContent(html, 'name', 'twitter:image'),
        expectedImage,
        `${route} should include twitter:image`,
      );
    }

    assert.ok(existsSync(join(distDir, 'og-default.png')), 'og-default.png should exist in dist');
  });

  test('robots.txt permits major AI crawlers and advertises the sitemap', () => {
    const robots = readDistFile('robots.txt');

    assert.match(robots, /User-agent:\s*GPTBot/i);
    assert.match(robots, /User-agent:\s*ClaudeBot/i);
    assert.match(robots, /Sitemap:\s*https:\/\/commsdock\.com\/sitemap-index\.xml/i);
  });

  test('llms.txt includes primary machine-readable site links', () => {
    const llms = readDistFile('llms.txt');

    for (const route of [...primaryRoutes, ...serviceRoutes].filter((route) => route !== '/')) {
      assert.ok(llms.includes(`(${route}/)`), `llms.txt should include ${route}/`);
    }
  });

  test('site positioning stays focused on voice telecom and voice AI', () => {
    const combined = [
      ...htmlRoutes.map((route) => readFileSync(fileForRoute(route), 'utf8')),
      readDistFile('llms.txt'),
    ].join('\n');

    for (const expected of [
      'PBX',
      'Avaya IP Office',
      'Avaya Contact Center',
      'Webex',
      'BroadWorks',
      '3CX',
      'Yeastar Cloud PBX',
      'Voice AI',
      'AWS',
      'Amazon SES',
      'static egress IP',
      'VLAN',
      'Ubiquiti',
      'DrayTek',
      'TP-Link',
      'remote contractor',
      'telco vendors',
      'MSPs',
      'integrators',
    ]) {
      assert.match(combined, new RegExp(expected.replaceAll(' ', '\\s+'), 'i'), `site output should mention ${expected}`);
    }

    for (const obsolete of ['RF planning', 'microwave backhaul', 'antenna', 'last-mile', 'carrier-grade network']) {
      assert.doesNotMatch(combined, new RegExp(obsolete, 'i'), `site output should not mention ${obsolete}`);
    }

    assert.match(combined, /2026/, 'site output should include the company establishment year');
    assert.doesNotMatch(combined, /\b2014\b/, 'site output should not claim the company was established in 2014');
  });

  test('sitemap includes primary pages and the note detail page', () => {
    const sitemapIndex = readDistFile('sitemap-index.xml');
    const sitemap = readDistFile('sitemap-0.xml');

    assert.match(sitemapIndex, /https:\/\/commsdock\.com\/sitemap-0\.xml/);

    for (const route of htmlRoutes) {
      const url = siteOrigin + (route === '/' ? '/' : route + '/');
      assert.ok(sitemap.includes(`<loc>${url}</loc>`), `Missing sitemap URL ${url}`);
      const html = readFileSync(fileForRoute(route), 'utf8');
      assert.ok(html.includes(`rel="canonical" href="${url}"`), `Wrong canonical for ${route}`);
    }
  });

  test('homepage and service directory link to each dedicated page and preserve previous anchors', () => {
    const home = readDistFile('index.html');
    const services = readDistFile('services', 'index.html');
    const links = getInternalHrefs(home);
    assert.ok(links.includes('#selected-work'));
    assert.match(home, /id="selected-work"/);
    for (const route of serviceRoutes) {
      const slug = route.split('/').pop();
      assert.ok(links.includes(route + '/'));
      assert.ok(getInternalHrefs(services).includes(route + '/'));
      assert.ok(services.includes(`id="${slug}"`));
      const html = readFileSync(fileForRoute(route), 'utf8');
      const schema = getJsonLdBlocks(html).map(block => JSON.parse(block)).find(data => data['@type'] === 'Service');
      assert.equal(schema?.url, siteOrigin + route + '/');
      assert.equal((html.match(/type="radio"/g) ?? []).length, 3);
      assert.ok(getInternalHrefs(html).includes('/contact/'));
      for (const href of getInternalHrefs(html).filter(href => href.includes('/#'))) {
        const [path, fragment] = href.split('#');
        assert.ok(readFileSync(fileForRoute(path), 'utf8').includes(`id="${fragment}"`), href);
      }
    }
  });

  test('project links jump to real projects and related service pages', () => {
    const work = readDistFile('work', 'index.html');
    const links = getInternalHrefs(work);
    const projects = links.filter(href => href.startsWith('#') && href !== '#main');
    const related = links.filter(href => serviceRoutes.includes(normalisePath(href)));
    assert.equal(new Set(projects).size, 3);
    assert.equal(new Set(related).size, 3);
    for (const href of projects) assert.ok(work.includes(`id="${href.slice(1)}"`));
  });

  test('contact offers direct email even without the draft builder', () => {
    const contact = readDistFile('contact', 'index.html');
    assert.match(contact, /href="mailto:info@commsdock.com"[^>]*>info@commsdock.com<\/a>/);
    for (const id of ['platform', 'issue', 'timing']) {
      assert.ok(contact.includes(`for="${id}"`));
      assert.ok(contact.includes(`id="${id}"`));
    }
  });

  test('missing pages have a standalone noindex error page outside the sitemap', () => {
    const html = readDistFile('404.html');
    assert.match(html, /name="robots" content="noindex/);
    assert.match(html, /Page not found/);
    assert.doesNotMatch(readDistFile('sitemap-0.xml'), /\/404/);
    for (const href of getInternalHrefs(html)) assertKnownInternalHref(href, '/404.html');
  });

  test('the practice is based in Vietnam and serves Australia remotely', () => {
    for (const route of htmlRoutes) {
      const html = readFileSync(fileForRoute(route), 'utf8');
      assert.match(html, /Based in Vietnam/);
      assert.doesNotMatch(html, /based in Australia|Australian-based|independent Australian/i);
    }
    assert.match(readDistFile('llms.txt'), /Base:\*\* Vietnam/);
    assert.match(readDistFile('index.html'), /Australia and the wider APAC region/);
  });

  test('public pages and crawler summary omit the one-business-day reply promise', () => {
    for (const file of [...htmlRoutes.map(fileForRoute), join(distDir, '404.html'), join(distDir, 'llms.txt')]) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /\b(?:one|1)[\s-]+business[\s-]+day\b/i, file);
    }
  });

  test('the evergreen hero footer links to the four service pages', () => {
    const strip = readDistFile('index.html').match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
    assert.match(strip, /Based in Vietnam/);
    assert.doesNotMatch(strip, /\bQ[1-4]\b|slot|business day|20\d\d/i);
    assert.deepEqual(getInternalHrefs(strip), serviceRoutes.map(route => route + '/'));
  });

  test('availability and profile omit obsolete dates and simulated live status', () => {
    const home = readDistFile('index.html');
    assert.match(home, /Practice snapshot/);
    for (const text of [home, readDistFile('llms.txt')]) {
      assert.match(text, /Enquire about availability/);
      assert.doesNotMatch(text, /Q2\s*\/\s*Q3|14:32 AEST|Live status|v0\.1\.0 - last updated/i);
    }
  });

  test('RSS feed exists and includes the notes channel and note slug', () => {
    const rss = readDistFile('rss.xml');

    assert.match(rss, /CommsDock Notes/);
    assert.ok(rss.includes(`<link>${siteOrigin}/notes/field-to-api-telecom-software/</link>`));
  });
});
