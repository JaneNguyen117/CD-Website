import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Instrument only the disposable local build. Never write to dist or public.
const root = '.review';
const pages = readdirSync(root, { recursive: true }).filter(file => file.endsWith('.html'));
const paths = pages.filter(file => file.endsWith('index.html'))
  .map(file => '/' + file.replaceAll('\\', '/').replace(/index\.html$/, ''));
for (const file of pages) {
  const path = join(root, file);
  let html = readFileSync(path, 'utf8')
    .replace(/<link\b[^>]*href="https:\/\/fonts\.(googleapis|gstatic)\.com[^>]*>/g, '')
    .replace('</head>', '<script type="module" src="/review/track.mjs"></script></head>');
  if (path === join(root, 'contact', 'index.html')) {
    html = html.replace('</head>', '<link rel="stylesheet" href="/review/intake.css"><script type="module" src="/review/intake.mjs"></script></head>');
  }
  writeFileSync(path, html);
}
cpSync('review', join(root, 'review'), { recursive: true });
writeFileSync(join(root, 'review', 'paths.mjs'), 'export default ' + JSON.stringify(paths) + ';\n');
