import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { idle, retention, readVisits, record, summarise } from '../review/metrics.mjs';

class Storage {
  getItem(k) { return this[k] ?? null; }
  setItem(k,v) { this[k] = v; }
  removeItem(k) { delete this[k]; }
}

test('multiple actions in one visit count once, including repeated draft edits', () => {
  const store = new Storage(), tab = new Storage();
  for (const type of ['view','start','start','copy','draft','email']) {
    record(store,tab,type,'/contact/','Main');
  }
  const visits = readVisits(store);
  assert.equal(visits[0].length,5);
  const metrics = summarise(visits);
  assert.equal(metrics.contact,1);
  assert.equal(metrics.starts,1);
  assert.equal(metrics.actions,1);
  assert.equal(metrics.pages[0].actions,1);
});

test('direct email counts without a draft and later pages receive no credit', () => {
  const metrics = summarise([[
    {type:'view',path:'/'}, {type:'email',path:'/'}, {type:'view',path:'/work/'},
  ], [{type:'view',path:'/contact/'},{type:'start',path:'/contact/'}]]);
  assert.equal(metrics.visits,2);
  assert.equal(metrics.actions,1);
  assert.equal(metrics.pages.find(p => p.path === '/work/').actions,0);
  assert.equal(metrics.pages.find(p => p.path === '/contact/').actions,0);
});

test('inactivity starts another visit and expiry leaves unrelated storage alone', () => {
  const store = new Storage(), tab = new Storage();
  store.setItem('unrelated','keep');
  record(store,tab,'view','/','Main',100);
  record(store,tab,'view','/','Main',100 + idle);
  assert.equal(readVisits(store,100 + idle).length,2);
  assert.equal(readVisits(store,101 + retention).length,1);
  assert.equal(readVisits(store,101 + idle + retention).length,0);
  assert.equal(store.getItem('unrelated'),'keep');
});

test('standard site build excludes the local review dashboard and tracker', () => {
  assert.equal(existsSync('dist/review'),false);
  assert.doesNotMatch(readFileSync('dist/index.html','utf8'),/review\/track\.mjs/);
});
