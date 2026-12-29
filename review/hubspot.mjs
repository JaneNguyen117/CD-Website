// Offline HubSpot simulator. Request descriptions never leave the browser.
export const services = ['PBX and contact centres', 'Networks and cloud', 'Software and CRM', 'Voice AI'];
export const pipeline = { pipeline: 'local_pipeline', dealstage: 'local_qualified' };
const objects = '/crm/objects/2026-03/';
export const storageKey = 'commsdock.hubspot.preview.v1';
export const empty = () => ({ contacts: [], leads: [], deals: [] });

export function qualify(input) {
  const missing = [];
  if (!services.includes(input.service)) missing.push('service');
  if (!input.platform) missing.push('current setup');
  if (!input.issue) missing.push('problem');
  if (!input.timing) missing.push('timeline');
  return missing.length
    ? { status: 'Needs review', reason: 'Clarify ' + missing.join(', ') + '.' }
    : { status: 'Qualified', reason: 'Service, current setup, problem and timeline supplied.' };
}

export function normalise(data) {
  const input = {};
  for (const [name, max] of Object.entries({ email: 254, company: 100, service: 60, platform: 100, issue: 500, timing: 80 })) {
    input[name] = (data[name] || '').trim();
    if (input[name].length > max) throw new Error('Shorten the ' + name + ' field.');
  }
  input.email = input.email.toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email)) throw new Error('Enter a valid test email.');
  if (!input.issue) throw new Error('Describe the problem in the enquiry above.');
  if (!services.includes(input.service)) input.service = '';
  return input;
}

export function contactRequest(input) {
  const properties = { email: input.email };
  if (input.company) properties.company = input.company;
  return { method: 'POST', path: objects + 'contacts', body: { properties } };
}

export function dealRequest(input, contactId, stage) {
  const description = [input.issue, input.platform && 'Setup: ' + input.platform,
    input.timing && 'Timeline: ' + input.timing].filter(Boolean).join('\n');
  return { method: 'POST', path: objects + 'deals', body: {
    properties: {
      dealname: (input.service || 'Consult') + ' — ' + (input.company || input.email),
      description, pipeline: stage.pipeline, dealstage: stage.dealstage,
    },
    associations: [{ to: { id: contactId }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 3 }] }],
  }};
}

// The local transaction commits both objects together. No live HubSpot credentials or network calls.
function createDeal(db, lead) {
  if (lead.dealId) return;
  const request = dealRequest(lead.input, lead.contactId, pipeline);
  const id = String(20001 + db.deals.length);
  db.deals.push({ id, ...structuredClone(request.body) });
  lead.dealId = id;
  lead.requests.push(request);
}

export function submit(db, data) {
  const input = normalise(data);
  const fields = ['email', 'company', 'service', 'platform', 'issue'];
  const existing = db.leads.find(item => fields.every(key => item.input[key] === input[key]));
  if (existing) {
    if (!input.timing || input.timing === existing.input.timing) {
      return { lead: existing, duplicate: true };
    }
    existing.input.timing = input.timing;
    if (existing.dealId) {
      // Preserve manual approval and the original request history.
      const deal = db.deals.find(item => item.id === existing.dealId);
      const { description } = dealRequest(input, existing.contactId, pipeline).body.properties;
      deal.properties.description = description;
      existing.requests.push({ method: 'PATCH', path: objects + 'deals/' + deal.id,
        body: { properties: { description } } });
    } else {
      Object.assign(existing, qualify(input));
      if (existing.status === 'Qualified') createDeal(db, existing);
    }
    return { lead: existing, duplicate: false, updated: true };
  }
  const requests = [{ method: 'GET', path: objects + 'contacts/' + encodeURIComponent(input.email) + '?idProperty=email' }];
  let contact = db.contacts.find(item => item.properties.email === input.email);
  if (!contact) {
    const request = contactRequest(input);
    requests.push(request);
    contact = { id: String(10001 + db.contacts.length), properties: request.body.properties };
    db.contacts.push(contact);
  }
  const lead = { id: db.leads.length + 1, created: Date.now(), input, contactId: contact.id,
    ...qualify(input), requests };
  if (lead.status === 'Qualified') createDeal(db, lead);
  db.leads.unshift(lead);
  return { lead, duplicate: false };
}

export function promote(db, id) {
  const lead = db.leads.find(item => item.id === id);
  if (!lead) throw new Error('This enquiry was cleared. Refresh the page.');
  if (lead.status !== 'Qualified') {
    lead.status = 'Qualified';
    lead.reason = 'Qualified manually after review.';
    createDeal(db, lead);
  }
}

export function load() {
  return JSON.parse(localStorage.getItem(storageKey) || 'null') ?? empty();
}

export function change(operation) {
  return navigator.locks.request(storageKey, () => {
    const db = load();
    const result = operation(db);
    localStorage.setItem(storageKey, JSON.stringify(db));
    return result;
  });
}
