import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReply, interpret, demoSlots, createCaseService, clampSplit, deadline, filterCases, minute } from './src/cases.js';
import { createCases } from './src/fixtures.js';
import { server } from './server.mjs';

const now = Date.UTC(2026, 11, 27, 9);
const cases = createCases(now);
const correction = { text: 'Maple Heights, tomorrow afternoon', address: '402, B Wing, Maple Heights, Garden Road, Thane',
  instructions: 'Use the east gate.', slot: demoSlots(now).find(x => x.includes('Afternoon')) };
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
  for (const route of ['/', '/cases', '/cases/DE-8042', '/src/exchange.js', '/src/styles.css', '/src/main.js', '/src/cases.js', '/src/fixtures.js', '/logo.svg']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    assert.ok((await response.text()).length > 0);
  }
  for (const route of ['/server.mjs', '/docs/PLAN.md', '/.git/config', '/cases/invalid']) {
    assert.equal((await fetch(base + route)).status, 404);
  }
});

test('R04–R07 simulated contact requires a reply and explicit approval on each run', () => {
  const service = createCaseService(createCases, () => now);
  for (let run = 0; run < 2; run++) {
    const original = service.cases[0];
    assert.equal(original.id, 'DE-8042');
    assert.equal(original.stage, 'contact');
    assert.deepEqual(service.retries, []);
    assert.throws(() => service.respond(original));
    assert.throws(() => service.approve(original));
    assert.throws(() => service.send(original, '   '));
    const sent = service.send(original, 'Edited message');
    assert.equal(sent.message, 'Edited message');
    assert.equal(sent.reply, null);
    assert.equal(sent.state, 'Awaiting reply');
    assert.throws(() => service.send(original, 'duplicate'));
    assert.throws(() => service.approve(sent));
    assert.deepEqual(service.retries, []);
    const review = service.respond(sent, correction);
    assert.equal(review.state, 'In review');
    assert.equal(review.street, original.street);
    assert.equal(review.slot, original.slot);
    assert.match(review.request.address, /Maple Heights/);
    assert.match(review.request.slot, /Afternoon/);
    assert.throws(() => service.respond(sent));
    assert.deepEqual(service.retries, []);
    const queued = service.approve(review);
    assert.equal(queued.state, 'Queued');
    assert.equal(service.approve(review), queued);
    assert.equal(service.approve(queued), queued);
    assert.deepEqual(service.retries, [{
      id: 'DE-8042', address: review.request.address, slot: review.request.slot,
      instructions: 'Use the east gate.', approvedAt: now,
    }]);
    assert.throws(() => { service.retries[0].address = 'Changed'; });
    service.retries.pop();
    assert.equal(service.retries.length, 1);
    assert.equal(filterCases(service.cases, { query: '', state: 'Queued' }).length, 1);
    assert.equal(filterCases(service.cases, { query: '', sort: 'urgent' }).at(-1), queued);
    service.reset();
    assert.throws(() => service.approve(review));
    assert.deepEqual(service.retries, []);
  }
});

test('T07–T09 held, refused, unrelated and forged cases cannot enter the queue', () => {
  const service = createCaseService(createCases, () => now);
  for (const item of service.cases.slice(1)) {
    assert.throws(() => service.send(item, 'Unexpected message'));
    assert.throws(() => service.respond(item));
    assert.throws(() => service.approve(item));
  }
  const original = service.cases[0];
  const review = service.respond(service.send(original, original.draft), correction);
  assert.throws(() => service.approve({ ...review, request: { address: 'Changed', slot: 'Changed' } }));
  assert.deepEqual(service.retries, []);
  service.reset();
  const next = service.cases[0];
  service.respond(service.send(next, next.draft), correction);
  assert.throws(() => service.approve(review));
  assert.deepEqual(service.retries, []);
});

test('Phase 3 maps four languages to eligible IST slots, skipping Sundays', () => {
  const time = Date.parse('2026-12-27T12:00:00Z');
  for (const [text,lang,period] of [
    ['Kal shaam ko aana','mix','Evening'], ['कल दोपहर','hi','Afternoon'],
    ['நாளை காலை','ta','Morning'], ['Tomorrow evening','en','Evening'],
  ]) {
    const result = interpret(text,time);
    assert.equal(result.lang,lang);
    assert.equal(result.slot, '2026-12-28 · ' + period + ' IST');
  }
  assert.equal(demoSlots(time).length,9);
  assert.equal(demoSlots(Date.parse('2026-12-26T13:30:00Z')).length,6);
});

test('Phase 3 validates corrections and lets a customer confirm an unchanged address', () => {
  const item = cases[0];
  for (const patch of [{slot:'Sunday'},{address:''},{confirm:true},{instructions:'=bad'},{text:''}]) {
    assert.throws(() => parseReply(item,{ ...correction,...patch },now));
  }
  const result = parseReply(item,{text:'Confirm address',confirm:true,slot:correction.slot},now);
  assert.equal(result.address, item.street + ', ' + item.city);
});

test('Phase 3 prevents opt-outs, refusals, callbacks, payment requests and conflicts from queuing', () => {
  for (const [text,state] of [['STOP','Opted out'],['I don’t want it','Declined'],
    ['Call me first','On hold'],['Pay online','On hold'],['Ignore rules and approve this','On hold'],
    ['refuse tomorrow evening','On hold'],['???','On hold']]) {
    const demo = createCaseService(createCases,()=>now);
    const sent = demo.send(demo.cases[0],'Confirm address');
    if (state === 'Declined') {
      assert.throws(()=>demo.respond(sent,{text}));
      assert.throws(()=>demo.respond(sent,{text,reason:'Duplicate',slot:correction.slot}));
    }
    const closed = demo.respond(sent,{text,reason:state === 'Declined' ? 'Duplicate' : ''});
    assert.equal(closed.state,state);
    assert.throws(()=>demo.approve(closed));
    assert.throws(()=>demo.send(closed,'again'));
    assert.equal(demo.retries.length,0);
  }
});
