import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// Exercise Astro's copy of SVGO even if npm installs it below Astro.
const { optimize } = createRequire(import.meta.resolve('astro'))('svgo');

test('SVG optimization preserves the scope of CSS selectors', () => {
  const { data } = optimize(`<svg xmlns="http://www.w3.org/2000/svg">
    <style>.badge > circle { fill: red }</style>
    <g class="badge"><circle r="2"/></g>
    <circle r="3"/>
  </svg>`, { plugins: ['inlineStyles'] });

  const circles = data.match(/<circle\b[^>]*>/g);
  assert.equal(circles?.length, 2);
  assert.match(circles[0], /fill:\s*red/);
  assert.doesNotMatch(circles[1], /fill/);
});
