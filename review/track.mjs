import paths from './paths.mjs';
import { readVisits, record } from './metrics.mjs';

if (location.hostname === '127.0.0.1') {
  const path = paths.includes(location.pathname) ? location.pathname : '/404/';
  function log(type, area = 'Main') {
    try { record(localStorage, sessionStorage, type, path, area); }
    catch { /* Storage restrictions must not affect site behaviour. */ }
  }
  try { readVisits(localStorage); } catch {}
  log('view');
  window.addEventListener('pageshow', e => { if (e.persisted) log('view'); });
  document.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    const area = link.closest('header') ? 'Header' : link.closest('.site-footer') ? 'Footer' : 'Main';
    if (link.protocol === 'mailto:') log(link.id === 'compose' ? 'draft' : 'email', area);
    else if (link.origin === location.origin && link.pathname === '/contact/') log('contact', area);
  });
  document.addEventListener('change', e => {
    if (e.target.matches('.example input[name="scenario"]')) log('scenario');
  });
  document.addEventListener('input', e => {
    if (e.target.matches('#platform, #issue, #timing')) log('start');
  });
  document.addEventListener('draft-copied', () => log('copy'));
  document.addEventListener('review-pending', () => log('pending'));
  document.addEventListener('review-qualified', () => log('qualified'));
}
