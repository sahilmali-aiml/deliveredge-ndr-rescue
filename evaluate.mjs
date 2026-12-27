import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { classify, minute } from './frontend/src/cases.js';
import { Desk } from './backend/desk.mjs';

if (!process.argv[2]) throw Error('Pass a path to the extracted pilot pack.');
const read = name => readFileSync(join(process.argv[2], name + '.jsonl'),'utf8')
  .trim().split(/\r?\n/).map(line => JSON.parse(line));
const samples = read('sample_conversations');
const events = read('ndr_events');
const anchor = Date.parse('2026-12-27T07:00Z');
const groups = new Map();
for (const [i, sample] of samples.entries()) {
  const prediction = classify(sample.customer_turns, anchor);
  const gold = sample.gold;
  const correct = gold.action === prediction.action;
  const day = new Date(anchor + gold.day_offset * 86400000);
  const slotOK = gold.action !== 'reattempt' || prediction.slot ===
    day.toISOString().slice(0,10) + ' · ' + gold.slot[0].toUpperCase() + gold.slot.slice(1) + ' IST';
  for (const key of ['All', i < 200 ? 'First 200' : 'Last 100', sample.language, gold.action]) {
    const g = groups.get(key) || {total:0,action:0,actionAndTiming:0};
    g.total++;
    if (correct) g.action++;
    if (correct && slotOK) g.actionAndTiming++;
    groups.set(key,g);
  }
}
console.table(Object.fromEntries(groups));
let now = anchor;
const desk = new Desk(':memory:', async()=>{throw Error('Unexpected network call');},()=>now);
desk.db.exec('BEGIN');
for (const event of events) desk.ingest(event);
desk.db.exec('COMMIT');
desk.tick();
const initial = desk.list().filter(c=>c.history.length===1).length;
now += 30*minute;
desk.tick();
now += 30*minute;
desk.tick();
const handed = desk.list().filter(c=>c.history.length===2 && c.state==='operator').length;
console.log({events:events.length,initial,handed});
desk.db.close();
if (!samples.length || !events.length || initial !== events.length || handed !== initial) process.exitCode = 1;
