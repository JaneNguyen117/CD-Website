import { prefix, labels, readVisits, summarise } from './metrics.mjs';

const get = id => document.getElementById(id);
const rate = (n, total) => total ? (100 * n / total).toLocaleString('en-AU', {maximumFractionDigits: 1}) + '%' : '—';
const page = path => path === '/' ? 'Home' : path.split('/').filter(Boolean).pop().replaceAll('-', ' ');
const date = new Intl.DateTimeFormat('en-AU', {day:'numeric', month:'short', hour:'numeric', minute:'numeric', second:'numeric'});
function add(parent, tag, value) {
  const el = document.createElement(tag);
  if (value !== undefined) el.textContent = value;
  parent.append(el);
  return el;
}
function table(id, rows) {
  const body = get(id).tBodies[0];
  body.replaceChildren();
  if (!rows.length) add(add(body,'tr'),'td','No activity yet').colSpan = get(id).tHead.rows[0].cells.length;
  for (const row of rows) {
    const tr = add(body,'tr');
    for (const cell of row) add(tr, 'td', cell);
  }
}
const home = '/', ai = '/services/voice-ai-systems/', contact = '/contact/';
const sample = [
  [[home],[ai],[ai,'scenario'],[ai,'contact'],[contact],[contact,'start'],[contact,'copy'],[contact,'draft']],
  [[home],['/work/'],['/work/','email']],
  [['/notes/'],[ai],[ai,'scenario']],
  [[home],[home,'contact'],[contact],[contact,'start']],
  [['/services/'],[ai]],
  [[home]],
].map((journey,i) => journey.map(([path,type='view'],j) =>
  ({path,type,area:'Main',at:Date.now()-((i+1)*60-j)*60000})));

function render() {
  const demo = get('source').value === 'sample';
  let visits;
  try { visits = demo ? sample : readVisits(localStorage); }
  catch { get('hint').textContent = 'Browser storage is unavailable. Try Sample journeys.'; return; }
  const m = summarise(visits);
  get('clear').disabled = demo || !visits.length;
  get('period').textContent = demo ? 'Sample journeys · Illustrative only' : 'This browser · Last 7 days';
  get('hint').textContent = demo ? 'Fictional activity for layout review. These events are never saved.' :
    m.visits ? 'Local test activity only. Counts update as you browse the test site.' :
    'Open the test site to start a visit, or choose Sample journeys to explore the dashboard.';
  get('stats').replaceChildren();
  for (const [name,value] of [['Enquiry action rate',rate(m.actions,m.visits)],['Visits',m.visits],['Contact visits',m.contact],['Visits with action',m.actions]]) {
    const tile = add(get('stats'),'div');
    tile.className='stat';
    add(tile,'span',name);
    add(tile,'strong',value);
  }
  get('bars').replaceChildren();
  for (const [label,count] of m.byType) {
    const bar = add(get('bars'),'div');
    bar.className='bar';
    const row = add(bar,'div');
    add(row,'span',label);
    add(row,'strong',count);
    const meter = add(bar,'meter');
    meter.setAttribute('aria-label',label);
    meter.max = m.visits || 1;
    meter.value = count;
  }
  table('pages',m.pages.map(p => [page(p.path),p.views,p.visits,p.actions,rate(p.actions,p.visits)]));
  table('recent',m.recent.map(e => [date.format(e.at),labels[e.type],page(e.path),e.area]));
}
get('source').addEventListener('change', render);
get('clear').addEventListener('click', () => {
  if (!confirm('Clear all CommsDock review events in this browser?')) return;
  for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
  render();
});
window.addEventListener('storage',render);
window.addEventListener('pageshow',render);
render();
