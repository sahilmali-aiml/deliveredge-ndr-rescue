import { createServer } from 'node:http';
import { Desk, transport } from './desk.mjs';
import { demoSlots } from '../frontend/src/cases.js';
import { createHash } from 'node:crypto';

const key = import.meta.main && process.env.TMS_KEY;
const mode = key ? 'Sandbox' : 'Simulator';
const file = key ? createHash('sha256').update(key).digest('hex').slice(0,16) : 'practice';
const desk = new Desk(!import.meta.main ? ':memory:' : new URL('./'+file+'.sqlite',import.meta.url), key ? transport(key) :
  async path => ({serviceable:path === '/pincodes/400001'}));
if (!key) ['en','hi','mix','ta'].forEach((language,i)=>desk.ingest({awb:'DE-'+(8042+i),language}));
let status = key ? 'Connecting' : 'Test pincode 400001';
let queue = Promise.resolve();
function serialize(fn) {
  const task = queue.then(fn);
  queue = task.catch(()=>{});
  return task;
}
async function sync() {
  desk.tick();
  if (!key) return;
  try {
    await desk.poll();
    status = 'Last sync ' + new Date().toLocaleTimeString();
  } catch { status = 'Sync failed. Check network and sandbox key.'; }
}
serialize(sync);
if (import.meta.main) setInterval(()=>serialize(sync),60000);
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function view(id, error) {
  const rows = desk.list();
  const c = rows.find(x=>x.awb===id) || rows[0];
  const button = (value,label) => '<button name="action" value="'+value+'">'+label+'</button>';
  const editable = c && !c.pending?.length && !['stop','done'].includes(c.state);
  return `<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DeliverEdge | Recovery desk</title>
<style>
body{font:16px/1.55 system-ui;background:#f0f5f5;color:#123347;margin:4% auto;padding:0 4%;max-width:1020px}
main{display:grid;grid-template-columns: minmax(200px,1fr) 3fr;gap:22px}
article,nav a{display:block;padding:18px;background:white;border-radius:12px;margin-bottom:8px}
a{color:#006c69;text-decoration:none}a[aria-current=true],button{background:#006c69;color:white}
input,select,button{font:inherit;padding:10px;border:1px solid #bdd0d3;border-radius:8px;margin:4px;max-width:92%}
button{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#eef6f4;padding:12px}
@media(max-width:680px){main{display:block}}
</style>
<b>DELIVEREDGE / ${mode}</b> · ${status}
<h1>Recovery desk</h1><p>Simulated messages only · Fictional data only · Refresh for updates</p>
<strong role=alert>${escape(error)}</strong>
<main><nav>${rows.map(x=>`<a href="?id=${x.awb}" aria-current="${x===c}">${x.awb} · ${x.state}${x.pending?.length?' • unsynced':''}</a>`).join('')}</nav>
${c?`<article><b>${c.awb} / ${c.state}</b>
${c.history.map(h=>`<p>${new Date(h.at).toLocaleTimeString()} · ${escape(h.text)}</p>`).join('')}
${c.kind?`<b>${c.kind} · ${c.lang} · ${escape(c.assist||"rules")}</b>`:''}
${c.plan?.length && c.state!=='stop'?'<pre>'+escape(JSON.stringify(c.plan,null,2))+'</pre>':''}
<form method=post action="/?id=${c.awb}">
<input type=hidden name=version value="${c.version||''}">
${c.pending?.length?button('retry','Retry sync'):''}
${c.state==='review'?button('approve','Approve listed changes'):''}
${editable?button('take','Take over'):''}</form>
${c.state!=='stop'?`<form method=post action="/?id=${c.awb}">
<h3>Customer reply</h3><input name=text required maxlength=600 placeholder="${editable?'kal shaam ko aana':'STOP only'}">
${editable?`<p>For delivery, enter the confirmed address and slot.</p>
<input name=line1 placeholder="House and street"><input name=city placeholder="City">
<input name=pincode placeholder="Pincode"><input name=landmark placeholder="Landmark">
<select name=slot><option value="">Use time from reply</option>${demoSlots(Date.now()).map(s=>'<option>'+s+'</option>').join('')}</select>`:''}
${button('reply','Process reply')}</form>`:''}</article>`:'No open shipments yet.'}</main>`;
}
const origin = 'http://127.0.0.1:5184';
export const server = createServer(async(req,res)=>{
  const origin = 'http://127.0.0.1:' + server.address().port;
  if ('http://' + req.headers.host !== origin || (req.method !== 'GET' &&
    (req.method !== 'POST' || req.headers.origin !== origin))) return res.writeHead(403).end();
  const id = new URL(req.url,origin).searchParams.get('id');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");
  if (req.method === 'POST') {
    let data = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      data += chunk;
      if (data.length > 16384) return res.writeHead(413).end();
    }
    try {
      await serialize(()=>desk.act(id,Object.fromEntries(new URLSearchParams(data))));
      return res.writeHead(303,{Location:'/?id='+encodeURIComponent(id)}).end();
    } catch(e) { return res.writeHead(400).end(view(id,e.message)); }
  }
  res.end(view(id,''));
});
if (import.meta.main) server.listen(5184,'127.0.0.1',()=>console.log(mode,origin));
