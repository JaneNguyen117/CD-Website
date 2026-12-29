import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { empty, submit, promote, services } from '../review/hubspot.mjs';
import { summarise } from '../review/metrics.mjs';

const example = {
  email:' Alex+sales@example.com ', company:'Example Ltd', service:services[0],
  issue:'Move our reception queue', platform:'PBX', timing:'Next month',
};

test('complete enquiry generates contact lookup, creation and associated deal', () => {
  const db = empty();
  const {lead} = submit(db,example);
  assert.equal(lead.status,'Qualified');
  const [lookup,contact,deal] = lead.requests;
  assert.deepEqual(lookup,{method:'GET',path:'/crm/objects/2026-03/contacts/alex%2Bsales%40example.com?idProperty=email'});
  assert.equal(contact.path,'/crm/objects/2026-03/contacts');
  assert.equal(contact.body.properties.email,'alex+sales@example.com');
  assert.equal(deal.path,'/crm/objects/2026-03/deals');
  assert.equal(deal.body.associations[0].to.id,db.contacts[0].id);
  assert.equal(deal.body.associations[0].types[0].associationTypeId,3);
  assert.equal(deal.body.properties.dealstage,'local_qualified');
  assert.equal(lead.dealId,db.deals[0].id);
});

test('retries deduplicate and distinct enquiries reuse contacts without overwriting company', () => {
  const db = empty();
  submit(db,example);
  assert.ok(submit(db,{...example,email:'alex+sales@example.com'}).duplicate);
  const {lead} = submit(db,{...example,company:'Other',issue:'Different request'});
  assert.equal(lead.requests.length,2);
  assert.equal(db.contacts.length,1);
  assert.equal(db.contacts[0].properties.company,example.company);
  assert.equal(db.leads.length,2);
  assert.equal(db.deals.length,2);
});

test('missing context is routed to review and manual qualification is idempotent', () => {
  for (const key of ['platform','timing','service']) {
    const db = empty();
    const {lead} = submit(db,{...example,[key]:' '});
    assert.equal(lead.status,'Needs review');
    assert.equal(db.deals.length,0);
    promote(db,lead.id);
    promote(db,lead.id);
    assert.equal(db.deals.length,1);
    assert.equal(lead.status,'Qualified');
  }
});

test('invalid entries do not mutate CRM records', () => {
  const db = empty();
  for (const invalid of [{email:'bad'}, {issue:'   '}, {platform:'x'.repeat(101)}]) {
    assert.throws(() => submit(db,{...example,...invalid}));
  }
  assert.deepEqual(db,empty());
});

test('local CRM simulation is isolated from real enquiry action totals and standard build', () => {
  assert.equal(summarise([[{type:'qualified',path:'/contact/'}]]).actions,0);
  assert.equal(existsSync('dist/review'),false);
  assert.doesNotMatch(readFileSync('dist/contact/index.html','utf8'),/review\/intake|hubspot\.mjs/);
});
