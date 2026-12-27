const headers = 'shipment_id,customer_label,address,phone,reason,attempts,due_at';
const reasons = {
  address_incomplete:'Address incomplete', customer_unavailable:'Customer unavailable',
  access_restricted:'Access restricted', no_answer:'No answer',
};
const unsafe = value => /^[\s\p{Cf}\p{Cc}]*[=+@\-＝＋＠－]/u.test(value);
export const limit = 2 * 1024 * 1024;

export function sample(now) {
  return headers + '\r\nDE-9100,Demo A,"House 12, Sample Lane, Pune",,address_incomplete,2,' +
    new Date(now + 1200000).toISOString() + '\r\n';
}

// Single-line records only. Reject malformed quoting instead of shifting columns.
function fields(line) {
  const values = [];
  let i = 0;
  for (;;) {
    let value = '';
    if (line[i] === '"') {
      i++;
      while (true) {
        if (i >= line.length) throw Error('Unclosed quotation mark');
        if (line[i++] !== '"') value += line[i-1];
        else if (line[i] === '"') { value += '"'; i++; }
        else break;
      }
    } else {
      while (i < line.length && line[i] !== ',') {
        if (line[i] === '"') throw Error('Unexpected quotation mark');
        value += line[i++];
      }
    }
    values.push(value.trim());
    if (i === line.length) break;
    if (line[i++] !== ',' || values.length >= 7) throw Error('Invalid column or quote');
  }
  if (values.length !== 7) throw Error('Expected seven columns');
  return values;
}

function dateValue(date) {
  const iso = /^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;
  const match = date.match(iso);
  if (!match || !Number.isFinite(Date.parse(date)) ||
      new Date(match[1]).toISOString().slice(0,10) !== match[1]) throw Error('Use a valid ISO deadline with time zone');
  return Date.parse(date);
}

export function preview(csv, existing, now) {
  if (new TextEncoder().encode(csv).length > limit) throw Error('Maximum file size is 2 MiB');
  const lines = csv.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
  if (lines.length > 2001 || lines.length < 2) throw Error('Include 1–2,000 data rows');
  if (fields(lines.shift()).join(',') !== headers) throw Error('Use the template headers in order');
  const ids = new Set(existing.map(x => x.id));
  const rows = [], errors = [];
  lines.forEach((line, index) => {
    try {
      const [id,name,address,phone,reason,count,date] = fields(line);
      if (!/^DE-\d{1,12}$/.test(id)) throw Error('Expected a DE- shipment number');
      if (ids.has(id)) throw Error('Duplicate shipment ID');
      if (!name || name.length > 60 || !address || address.length > 250 ||
          [name,address].some(v => unsafe(v) || /[\p{Cc}]/u.test(v))) throw Error('Check customer label and address');
      if (phone) throw Error('Leave phone blank for the public demo');
      if (!Object.hasOwn(reasons,reason)) throw Error('Unknown failure reason');
      if (!/^[1-9]\d{0,2}$/.test(count)) throw Error('Attempts must be 1–999');
      const dueAt = dateValue(date);
      ids.add(id);
      rows.push({id,name,street:address,city:'',reason:reasons[reason],attempts:Number(count),
        dueAt,failedAt:now,interactive:true,imported:true,stage:'contact',state:'Needs contact',
        slot:'Unspecified',action:'Confirm delivery details',explanation:'Check the address and preferred time before approving a retry.',
        draft:'Please confirm your address and a suitable delivery slot.'});
    } catch (error) { errors.push('Row ' + (index+2) + ' · ' + error.message); }
  });
  return {rows,errors};
}

export function exportQueue(snapshots) {
  if (!snapshots.length) throw Error('No approvals yet');
  const lines = ['shipment_id,final_address,final_slot,instructions,approved_at'];
  for (const entry of snapshots) {
    const values = [entry.id,entry.address,entry.slot,entry.instructions,new Date(entry.approvedAt).toISOString()];
    if (values.some(v => unsafe(v) || /[\p{Cc}]/u.test(v))) throw Error('Row ' + (lines.length+1) + ' contains unsafe spreadsheet text');
    lines.push(values.map(v => '"' + v.replaceAll('"','""') + '"').join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export function metrics(cases) {
  const contacts = cases.filter(c => c.sentAt != null);
  const replies = contacts.filter(c => c.request);
  const queued = replies.filter(c => c.stage === 'queued');
  return {
    contacts: contacts.length, replies: replies.length, queued: queued.length,
    held: replies.filter(c=>c.hold).length,
    declined: replies.filter(c=>c.refusal).length,
    stopped: replies.filter(c=>c.request.kind === 'stop').length,
    rate: contacts.length ? Math.round(queued.length * 100 / contacts.length) + '%' : '—',
  };
}
