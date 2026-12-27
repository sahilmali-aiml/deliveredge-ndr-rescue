import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampSplit, deadline, filterCases, minute } from './src/cases.js';
import { createCases } from './src/fixtures.js';
import { server } from './server.mjs';

const now = Date.UTC(2026, 11, 27, 9);
const cases = createCases(now);
const search = options => filterCases(cases, { query: '', ...options });

test('T01 orders overdue first and breaks equal deadlines by shipment ID without mutating input', () => {
  const reversed = cases.toReversed();
  const ordered = filterCases(reversed, { query: '' });
  assert.deepEqual(ordered.map(c => c.id), cases.map(c => c.id));
  assert.equal(reversed[0].id, 'DE-8053');
  assert.equal(ordered[5].dueAt, ordered[6].dueAt);
  assert.deepEqual(ordered.slice(0, 6).map(c => deadline(c.dueAt, now).level),
    ['overdue', 'overdue', 'soon', 'soon', 'soon', 'later']);
});

test('T01 updates urgency at the 30-minute and overdue boundaries', () => {
  const due = now + 30 * minute;
  assert.equal(deadline(due, now - 1).level, 'later');
  assert.deepEqual(deadline(due, now), { level: 'soon', label: '30m left' });
  assert.equal(deadline(due, due).label, 'Due now');
  assert.equal(deadline(due, due + 1).label, '<1m overdue');
  assert.equal(deadline(due, due + 12 * minute + 1).label, '12m overdue');
  assert.equal(deadline(due, due + 12 * minute).label, '12m overdue');
});

test('R01 combines case-insensitive search with reason and state filters', () => {
  assert.equal(search({ query: ' THANE   8042 ' })[0].name, 'Aarav Shah');
  assert.equal(search({ query: 'no such case' }).length, 0);
  assert.equal(search({ state: 'On hold', reason: 'No answer' })[0].id, 'DE-8051');
  assert.equal(search({ sort: 'attempts' })[0].attempts, 3);
  assert.equal(search({ sort: 'name' })[1].name, 'Ananya Rao');
});

test('R02 divider respects both minimum panel widths at every supported split size', () => {
  for (let width = 752; width <= 1500; width++) {
    for (const input of [-10, 40, 54, 64, 90]) {
      const ratio = clampSplit(input, width);
      assert.ok(ratio >= 40 && ratio <= 64);
      assert.ok(Math.min(ratio, 100 - ratio) * width / 100 >= 340);
    }
  }
});

test('local server handles dashboard routes and serves only app assets', async t => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const route of ['/', '/cases', '/cases/DE-8042', '/src/styles.css', '/src/main.js', '/src/cases.js', '/src/fixtures.js', '/logo.svg']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    assert.ok((await response.text()).length > 0);
  }
  for (const route of ['/server.mjs', '/docs/PLAN.md', '/.git/config', '/cases/invalid']) {
    assert.equal((await fetch(base + route)).status, 404);
  }
});
