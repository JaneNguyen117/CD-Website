import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Inspect the minified CSS actually loaded by the homepage, including inline styles.
const html = readFileSync('dist/index.html', 'utf8');
const css = [
  ...Array.from(html.matchAll(/<style\b[^>]*>(.*?)<\/style>/gs), match => match[1]),
  ...Array.from(html.matchAll(/<link\b[^>]*href="(\/_astro\/[^"]+\.css)"/g),
    match => readFileSync('dist' + match[1], 'utf8')),
].join('\n');

for (const selector of ['.site-header', '.terminal']) {
  test(selector + ' keeps standard and WebKit blur in the production build', () => {
    const declarations = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      .filter(([, rule]) => rule.replace(/\[data-astro-cid-[\w-]+\]/g, '').trim() === selector)
      .map(([, , body]) => body).join(';');
    assert.match(declarations, /(?:^|;)\s*backdrop-filter:\s*blur\(/);
    assert.match(declarations, /(?:^|;)\s*-webkit-backdrop-filter:\s*blur\(/);
  });
}
