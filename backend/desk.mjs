import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { interpret, demoSlots, minute } from '../frontend/src/cases.js';

export function transport(key, request = fetch, sleep = wait) {
  let blocked = 0;
  return async (path, body, id) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (blocked > Date.now()) throw Error('Rate limited. Retry later.');
      let res;
      try {
        res = await request('https://d2fx6o52qv8n2b.cloudfront.net/v1' + path, {
          method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(6000),
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
            ...(id && { 'Idempotency-Key': id }) }, body: JSON.stringify(body)
        });
      } catch { /* ambiguous timeout, reuse key */ }
      if (res?.ok) return res.status === 204 ? {} : res.json();
      if (res?.status === 429) blocked = Date.now() + (Number(res.headers.get('Retry-After')) || 60)*1000;
      if (res && res.status < 500) throw Error('TMS status ' + res.status);
      if (attempt < 2) await sleep(500 * 2**attempt);
    }
    throw Error('TMS unavailable. Retry later.');
  };
}

const prompts = {
  en: 'Delivery failed. Please confirm your address and preferred time.',
  hi: 'डिलीवरी नहीं हुई। कृपया पता और समय बताएं।',
  mix: 'Delivery nahi hui. Apna address aur time confirm karein.',
  ta: 'டெலிவரி ஆகவில்லை. முகவரி மற்றும் நேரத்தை உறுதிப்படுத்தவும்.'
};
export class Desk {
  constructor(file, api, clock = Date.now) {
    this.api = api;
    this.now = clock;
    this.page = 1;
    this.db = new DatabaseSync(file);
    this.db.exec('CREATE TABLE IF NOT EXISTS cases (awb TEXT PRIMARY KEY, data TEXT)');
  }
  list() {
    return this.db.prepare('SELECT data FROM cases').all().map(row => JSON.parse(row.data));
  }
  save(c) {
    this.db.prepare('INSERT OR REPLACE INTO cases VALUES (?,?)').run(c.awb, JSON.stringify(c));
    return c;
  }
  ingest(row) {
    const awb = String(row.awb ?? '');
    if (!/^[\w-]{1,64}$/.test(awb)) throw Error('Invalid shipment ID');
    const language = row.language || row.customer?.preferred_language;
    const lang = ({hindi:'hi', tamil:'ta', hinglish:'mix'})[String(language).toLowerCase()] || language;
    const c = { awb, state: row.opted_out ? 'stop' : 'waiting', history: [], customer: row.customer_id || row.phone || row.customer?.phone || awb,
      prompt: Object.hasOwn(prompts,lang) ? prompts[lang] : prompts.en };
    if (this.db.prepare("SELECT 1 FROM cases WHERE json_extract(data,'$.state')='stop' AND json_extract(data,'$.customer')=?").get(c.customer)) c.state = 'stop';
    if (c.state === 'stop') {
      for (const x of this.list().filter(x => x.customer === c.customer && x.state !== 'stop'))
        this.save({...x, state:'stop', pending:[]});
    }
    this.db.prepare('INSERT OR IGNORE INTO cases VALUES (?,?)').run(awb, JSON.stringify(c));
  }
  async poll() {
    // Reserve headroom for operator writes and resume on the next minute.
    for (let n = 0; n < 20; n++) {
      const data = await this.api('/ndr?status=open&page=' + this.page + '&per_page=50');
      const rows = data.items ?? data.events ?? data.data ?? data.ndrs ?? data;
      if (!Array.isArray(rows)) throw Error('Unexpected NDR response');
      for (const row of rows) this.ingest(row);
      this.page = Number(data.next_page) || 1;
      if (this.page === 1) break;
    }
    this.tick();
  }
  tick() {
    for (const c of this.list()) {
      if (c.state !== 'waiting' || this.now() < c.next) continue;
      if (c.history.length === 2) c.state = 'operator';
      else {
        c.history.push({at:this.now(), text:c.prompt});
        c.next = this.now() + 30*minute;
      }
      this.save(c);
    }
  }
  async act(awb, input) {
    const c = this.list().find(x => x.awb === awb);
    if (!c) throw Error('Unknown shipment');
    const route = interpret(input.text || '', this.now());
    if (route.kind === 'stop' && c.state !== 'stop') {
      for (const x of this.list().filter(x => x.customer === c.customer)) {
        this.save({...x, state:'stop', pending:[{path:'opt-out', body:{}, id:randomUUID()}]});
      }
      return this.flush(this.list().find(x => x.awb === awb));
    }
    if (input.action === 'retry' && c.pending?.length) return this.flush(c);
    if (c.pending?.length || ['stop','done'].includes(c.state)) throw Error('Locked shipment');
    if (input.action === 'take') return this.save({...c,state:'operator',plan:null});
    if (input.action === 'approve') {
      if (c.state !== 'review' || input.version !== c.version) throw Error('Refresh review');
      if (c.slot && !demoSlots(this.now()).includes(c.slot)) throw Error('Expired slot');
      c.pending = c.plan.map(op => ({...op,id:randomUUID()}));
      c.state = 'pending';
      this.save(c);
      return this.flush(c);
    }
    if (!input.text?.trim() || input.text.length > 600) throw Error('Enter a short reply');
    c.history.push({at:this.now(), text:input.text});
    c.kind = route.kind === 'unclear' ? route.action || 'unclear' : route.kind;
    c.lang = route.lang;
    c.assist = await assist(route);
    c.slot = null;
    c.plan = [];
    if (route.kind === 'delivery') {
      const {line1, city, pincode, landmark = ''} = input;
      const slot = input.slot || route.slot;
      if (!demoSlots(this.now()).includes(slot) || (route.slot && route.slot !== slot))
        throw Error('Choose a matching valid slot');
      if (!line1?.trim() || !city?.trim() || !/^[1-9]\d{5}$/.test(pincode)) throw Error('Complete the address');
      const check = await this.api('/pincodes/' + pincode);
      if (check.serviceable !== true) throw Error('Pincode unavailable');
      c.slot = slot;
      c.plan.push({path:'address',body:{line1,city,pincode,landmark}},
        {path:'reattempt',body:{date:slot.slice(0,10),slot:slot.split(' · ')[1].split(' ')[0].toLowerCase(),note:'Customer requested delivery'}});
    }
    if (route.kind === 'prepaid') c.plan.push({path:'payment-mode',body:{mode:'prepaid'}});
    if (route.kind === 'refuse') c.plan.push({path:'rto',body:{reason:input.text}});
    c.state = c.plan.length ? 'review' : 'operator';
    c.version = randomUUID();
    return this.save(c);
  }
  async flush(c) {
    while (c.pending.length) {
      const op = c.pending[0];
      if (op.path === 'reattempt' && !demoSlots(this.now()).includes(c.slot)) {
        c.state = 'operator';
        c.pending = [];
        c.plan = null;
        this.save(c);
        throw Error('Expired slot. Confirm a new time.');
      }
      await this.api('/shipments/' + c.awb + '/' + op.path,op.body,op.id);
      c.pending.shift();
      if (!c.pending.length && c.state !== 'stop') c.state = 'done';
      this.save(c);
    }
    return c;
  }
}

export async function assist({kind,lang}, model = process.env.LOCAL_MODEL, request = fetch) {
  const labels = {en:'English',hi:'Hindi',mix:'Hinglish',ta:'Tamil'};
  const fallback = labels[lang] + ' • rules';
  if (!model || !Object.hasOwn(labels,lang) ||
      !['delivery','prepaid','refuse','callback','unclear'].includes(kind)) return fallback;
  try {
    const response = await request('http://127.0.0.1:11434/api/generate', {
      method:'POST', signal:AbortSignal.timeout(4000), redirect:'error',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,stream:false,prompt:
        'Give one short internal operator checklist hint in '+labels[lang]+
        ' for a delivery case classified as '+kind+'. No promises, payment links or customer messages.'})
    });
    const hint = (await response.json()).response?.trim();
    if (response.ok && hint) return 'Local suggestion • ' + hint.slice(0,180);
  } catch { /* optional local assistant offline */ }
  return fallback;
}
