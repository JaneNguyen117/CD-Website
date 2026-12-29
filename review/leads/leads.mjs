import { change, empty, load, promote, services, storageKey, submit } from '../hubspot.mjs';

const get = id => document.getElementById(id);
const local = () => get('source').value === 'local';
const show = text => { get('notice').textContent = text; };
function add(parent, tag, text, style) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (style) el.className = style;
  parent.append(el);
  return el;
}
function samples() {
  const db = empty();
  const a = {email:'alex@example.com',company:'Example Clinic',platform:'Cloud PBX',service:services[0]};
  submit(db,{...a,issue:'Map after-hours reception calls before switching carriers.',timing:'Next month'});
  submit(db,{...a,service:services[2],issue:'Create a CRM task for each missed call.'});
  submit(db,{email:'pat@example.org', company:'Sample Support',service:services[3],
    platform:'Webex Calling',issue:'Route callers to a person if the assistant cannot answer.',timing:'This quarter'});
  submit(db,{email:'dev@example.net',company:'Demo Networks',service:services[1],
    issue:'Keep a fixed address on the backup link.',timing:'Before cutover'});
  return db;
}
let demo = samples();
let selected;
try { if (load().leads.length) get('source').value = 'local'; } catch {}

function detail(lead) {
  const panel = get('detail');
  panel.replaceChildren();
  if (!lead) {
    add(panel,'h2','No matching enquiries');
    add(panel,'p','Try another filter or save a fictional enquiry from the test site.');
    return;
  }
  const { input } = lead;
  add(panel,'small', lead.status + ' / Enquiry ' + lead.id, lead.dealId ? '' : 'pending');
  add(panel,'h2',input.company || input.email);
  add(panel,'p',lead.reason);
  const dl = add(panel,'dl');
  for (const [key,value] of [
    ['Email',input.email],['Service',input.service],['Setup',input.platform],['Request',input.issue],
    ['Timing',input.timing],['Contact','Local #' + lead.contactId],['Deal',lead.dealId ? 'Local #' + lead.dealId : 'Awaiting review'],
  ]) {
    const row = add(dl,'div');
    add(row,'dt',key);
    add(row,'dd',value || 'Not provided');
  }
  if (!lead.dealId) {
    const button = add(panel,'button','Qualify and create local deal','primary');
    button.onclick = async () => {
      button.disabled = true;
      try {
        if (local()) await change(db => promote(db,lead.id));
        else promote(demo,lead.id);
        get('filter').value = 'All';
        render();
        show('Qualified in the simulation. No request was sent.');
      } catch { show('Unable to update the enquiry. Reload and try again.'); button.disabled = false; }
    };
  }
  const payload = add(panel,'details');
  add(payload,'summary','Inspect HubSpot requests (' + lead.requests.length + ')');
  add(payload,'p','Preview only. Object IDs, pipeline and stage are local examples.');
  for (const request of lead.requests) {
    add(payload,'pre',request.method + ' ' + request.path + (request.body ? '\n' + JSON.stringify(request.body,null,2) : ''));
  }
}

function render() {
  let db;
  try { db = local() ? load() : demo; }
  catch { show('Browser storage unavailable. Try sample enquiries.'); db = empty(); }
  get('mode').textContent = local() ? 'Saved only in this browser' : 'Fictional examples · changes reset on reload';
  get('reset').textContent = local() ? 'Clear local CRM' : 'Reset samples';
  get('stats').replaceChildren();
  const count = db.leads.filter(lead => lead.status === 'Qualified').length;
  for (const [label,n] of [['Qualified',count],['Needs review',db.leads.length-count],['Contacts',db.contacts.length],['Deals',db.deals.length]]) {
    const card = add(get('stats'),'div',null,'stat');
    add(card,'span',label);
    add(card,'strong',String(n));
  }
  const visible = db.leads.filter(lead => get('filter').value === 'All' || lead.status === get('filter').value);
  const current = visible.find(lead => lead.id === selected) || visible[0];
  selected = current?.id;
  get('list').replaceChildren();
  for (const lead of visible) {
    const button = add(get('list'),'button');
    button.setAttribute('aria-pressed',String(lead === current));
    add(button,'small',lead.status,lead.dealId ? '' : 'pending');
    add(button,'strong',lead.input.company || lead.input.email);
    add(button,'span',lead.input.service || 'Service to clarify');
    button.onclick = () => {
      selected = lead.id;
      show('');
      for (const item of get('list').children) item.setAttribute('aria-pressed',String(item === button));
      detail(lead);
      if (matchMedia('(max-width:810px)').matches) get('detail').scrollIntoView();
    };
  }
  detail(current);
}
get('reset').onclick = async () => {
  if (local()) {
    if (!confirm('Remove all local CRM enquiries, contacts and deals from this browser?')) return;
    await navigator.locks.request(storageKey, () => localStorage.removeItem(storageKey));
  } else demo = samples();
  refresh();
};
function refresh() {
  selected = undefined;
  get('filter').value = 'All';
  show('');
  render();
}
get('source').onchange = refresh;
get('filter').onchange = () => {show('');render();};
window.addEventListener('storage', e => { if (local() && e.key === storageKey) render(); });
window.addEventListener('pageshow', render);
render();
