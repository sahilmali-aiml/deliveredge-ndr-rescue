import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCaseService, classify, demoSlots, interpret } from './src/cases.js';
import { createCases } from './src/fixtures.js';
import { preview, sample, metrics, exportQueue, limit } from './src/exchange.js';

const now = Date.parse('2026-12-27T07:00Z');
const csv = sample(now);
const line = csv.split('\r\n')[1];
const cases = createCases(now);
test('preview isolates rejected rows and handles quoted commas and escaped quotes',()=>{
  const data = csv.replace('Demo A','"A ""B"""') + [
    line, line.replace('9100','8042'), line.replace('9100','9111').replace(',2,',',0,'),
    line.replace('9100','9122').replace('Z',''), line.replace('9100','9144').replace(',,',',123,'),
    line.replace('9100','9155').replace('2026-12-27','2026-02-30'), 'bad,"broken'
  ].join('\n');
  const result = preview(data,cases,now);
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].name,'A "B"');
  assert.equal(result.errors.length,7);
  assert.match(result.errors[0],/Row 3.*Duplicate/);
  assert.equal(cases.length,12);
  assert.throws(()=>preview(csv.replace('phone','email'),cases,now));
  assert.throws(()=>preview('x'.repeat(limit+1),cases,now));
  assert.throws(()=>preview(csv + (line+'\n').repeat(2000),cases,now));
});
test('confirmed import to approval, one sanitized export and reset',()=>{
  const service = createCaseService(createCases,()=>now);
  const {rows} = preview(csv,cases,now);
  service.add(rows);
  assert.throws(()=>service.add(rows));
  const waiting = service.send(service.cases.at(-1),'Time?');
  const review = service.respond(waiting,{text:'confirm',confirm:true,slot:demoSlots(now)[0],instructions:'Use "A"'});
  assert.throws(()=>exportQueue(service.retries));
  service.approve(review);
  service.approve(review);
  const out = exportQueue(service.retries);
  assert.equal(out.trim().split('\n').length,2);
  assert.match(out,/"House 12, Sample Lane, Pune"/);
  assert.match(out,/"Use ""A"""/);
  assert.doesNotMatch(out,/Demo A|Time\?|phone|undefined/);
  const refusal = service.send(service.cases[0],'Confirm?');
  service.respond(refusal,{text:'refuse',reason:'Changed mind'});
  assert.equal(exportQueue(service.retries),out);
  assert.deepEqual(metrics(service.cases),{contacts:2,replies:2,queued:1,rate:'50%',held:0,declined:1,stopped:0});
  service.reset();
  assert.equal(service.cases.length,12);
  assert.equal(metrics(service.cases).rate,'—');
});
test('spreadsheet formula and control characters fail closed',()=>{
  for(const value of ['=1','   +1','\u200B@bad','\t-1','＝1','x\n=1']) {
    assert.throws(()=>exportQueue([{id:'DE-1',address:'A',slot:'ok',approvedAt:now,instructions:value}]),/Row 2/);
    assert.equal(preview(csv.replace('Demo A',value),cases,now).rows.length,0);
  }
});
test('STOP priority, bus stop, Tamil payment and relative dates',()=>{
  assert.equal(classify(['STOP','confirm address'],now).action,'opt_out');
  assert.equal(interpret('address near bus stop',now).kind,'delivery');
  assert.equal(interpret('ஆன்லைனில் செலுத்தலாமா?',now).kind,'prepaid');
  assert.equal(interpret('parso shaam',now).slot,'2026-12-29 · Evening IST');
  assert.equal(classify([],now).action,'no_reply');
});
