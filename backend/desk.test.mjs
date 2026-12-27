import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Desk, transport, assist } from './desk.mjs';

const start = Date.parse('2026-12-27T08:00Z');
const reply = {text:'kal shaam ko aana',line1:'12 Test Street',city:'Mumbai',pincode:'400001'};
test('pagination, duplicate polls, one reminder and handoff',async()=>{
  let now = start;
  const d = new Desk(':memory:',async path=>({items:[{awb:path.includes('page=1&')?'A':'B'}],
    next_page:path.includes('page=1&')?2:null}),()=>now);
  await d.poll();
  await d.poll();
  assert.equal(d.list().length,2);
  for(let i=0;i<3;i++) { now+=1800000; d.tick(); }
  assert.ok(d.list().every(c=>c.history.length===2 && c.state==='operator'));
});
test('restart after partial write reuses key without another address change',async()=>{
  const dir = mkdtempSync(tmpdir()+'/desk-');
  const file = dir+'/test.sqlite';
  const calls = [];
  const api = async (path,body,id)=>{
    if (!body) return {serviceable:true};
    calls.push({path,id});
    if (calls.length===2) throw Error('timeout');
  };
  let d = new Desk(file,api,()=>start);
  d.ingest({awb:'A'});
  const review = await d.act('A',reply);
  assert.equal(review.plan[1].body.slot,'evening');
  const approve = {action:'approve',version:review.version};
  await assert.rejects(d.act('A',approve),/timeout/);
  d.db.close();
  d = new Desk(file,api,()=>start);
  await d.act('A',{action:'retry'});
  await assert.rejects(d.act('A',approve));
  assert.equal(calls.length,3);
  assert.deepEqual(calls[1],calls[2]);
  assert.equal(d.list()[0].state,'done');
  d.db.close();
  unlinkSync(file);
  rmdirSync(dir);
});
test('STOP persists through failed sync and suppresses related shipments',async()=>{
  const d = new Desk(':memory:',async()=>{throw Error('offline')});
  for(const awb of ['A','B']) d.ingest({awb,customer_id:1});
  await assert.rejects(d.act('A',{text:'STOP'}));
  d.ingest({awb:'C',customer_id:1});
  d.tick();
  assert.ok(d.list().every(c=>c.state==='stop' && !c.history.length));
  await assert.rejects(d.act('B',{action:'take'}));
});
test('serviceability, stale approvals, prepaid review, callback and takeover',async()=>{
  const d = new Desk(':memory:',async()=>({serviceable:false}),()=>start);
  d.ingest({awb:'A'});
  await assert.rejects(d.act('A',reply),/Pincode/);
  assert.equal((await d.act('A',{text:'call me'})).state,'operator');
  const c = await d.act('A',{text:'prepaid'});
  assert.equal(c.plan[0].path,'payment-mode');
  await assert.rejects(d.act('A',{action:'approve',version:'old'}));
  await d.act('A',{action:'take'});
  await assert.rejects(d.act('A',{action:'approve',version:c.version}));
});
test('network timeout and 503 reuse key, 429 pauses',async()=>{
  let i=0;
  const api=transport('fake',async(_,options)=>{
    assert.equal(options.headers['Idempotency-Key'],'same');
    if (++i===1) throw Error('timeout');
    return new Response('{}',{status:i===2?503:i===3?200:429});
  },async()=>{});
  await api('/test',{},'same');
  await assert.rejects(api('/test',{},'same'),/429/);
  await assert.rejects(api('/test',{},'same'),/Rate/);
});
test('assistant only receives categories and fails safely',async()=>{
  let sent;
  const result=await assist({...reply,lang:'mix',kind:'delivery'},'test',async(_,o)=>{sent=o.body;throw Error()});
  assert.match(result,/rules/);
  assert.match(sent,/Hinglish/);
  for(const value of Object.values(reply)) assert.ok(!sent.includes(value));
});

test('operator form reviews and approves a fictional shipment via HTTP',async t=>{
  const {server}=await import('./server.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const post=data=>fetch(origin+'/?id=DE-8042',{method:'POST',headers:{origin},body:new URLSearchParams(data)}).then(r=>r.text());
  const html=await (await fetch(origin)).text();
  const slot=html.match(/<option>([^<]+)<\/option>/)[1];
  const review=await post({...reply,text:'confirm delivery',slot});
  assert.match(review,/Approve listed changes/);
  const version=review.match(/name=version value="([^"]+)"/)[1];
  assert.match(await post({action:'approve',version}),/DE-8042 \/ done/);
});

test('a large poll resumes at the next page and honors nested language',async()=>{
  const pages = [];
  const desk = new Desk(':memory:',async path=>{
    const page = Number(new URL('https://example.invalid'+path).searchParams.get('page'));
    pages.push(page);
    return {items:[{awb:'A'+page,customer:{preferred_language:'hi'}}],next_page:page===40?null:page+1};
  });
  await desk.poll();
  assert.equal(pages.length,20);
  await desk.poll();
  assert.equal(new Set(pages).size,40);
  assert.match(desk.list()[0].history[0].text,/डिलीवरी/);
});
