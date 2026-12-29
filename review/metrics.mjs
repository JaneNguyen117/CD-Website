export const prefix = 'commsdock.review.v1.';
export const idle = 30 * 60_000;
export const retention = 7 * 24 * 60 * 60_000;
export const labels = {
  view: 'Page view', scenario: 'Scenario changed', contact: 'Contact link clicked',
  start: 'Draft started', draft: 'Email draft clicked', copy: 'Draft copied', email: 'Direct email clicked',
  pending: 'Test lead for review', qualified: 'Test lead auto-qualified',
};

export function readVisits(storage, now = Date.now()) {
  const visits = [];
  for (const key of Object.keys(storage).filter(key => key.startsWith(prefix))) {
    try {
      const raw = storage.getItem(key);
      const events = JSON.parse(raw).filter(e =>
        e.at >= now - retention && e.at <= now && Object.hasOwn(labels, e.type));
      if (!events.length) storage.removeItem(key);
      else {
        if (JSON.stringify(events) !== raw) storage.setItem(key, JSON.stringify(events));
        visits.push(events);
      }
    } catch { /* Ignore unreadable local review data. */ }
  }
  return visits;
}

export function record(storage, session, type, path, area, now = Date.now()) {
  if (!Object.hasOwn(labels, type)) return;
  let key = session.getItem('cd.review.visit');
  let events = key?.startsWith(prefix) ? JSON.parse(storage.getItem(key) || '[]') : [];
  if (!events.length || now - events.at(-1).at >= idle) {
    key = prefix + crypto.randomUUID();
    session.setItem('cd.review.visit', key);
    events = [];
  }
  if (type === 'start' && events.some(e => e.type === 'start')) return;
  events.push({ at: now, type, path, area });
  storage.setItem(key, JSON.stringify(events));
}

export function summarise(visits) {
  const events = visits.flat();
  const count = condition => visits.filter(visit => visit.some(condition)).length;
  const handoff = e => ['email', 'draft', 'copy'].includes(e.type);
  const pages = [...new Set(events.map(e => e.path))].map(path => {
    const view = e => e.type === 'view' && e.path === path;
    const reached = visits.filter(visit => visit.some(view));
    return {
      path, views: events.filter(view).length, visits: reached.length,
      actions: reached.filter(visit => visit.slice(visit.findIndex(view) + 1).some(handoff)).length,
    };
  }).sort((a,b) => b.views - a.views);
  return {
    visits: visits.length, views: events.filter(e => e.type === 'view').length,
    contact: count(e => e.type === 'view' && e.path === '/contact/'),
    starts: count(e => e.type === 'start'), actions: count(handoff),
    byType: Object.keys(labels).map(type => [labels[type], count(e => e.type === type)]),
    pages, recent: events.sort((a,b) => b.at - a.at).slice(0, 20),
  };
}
