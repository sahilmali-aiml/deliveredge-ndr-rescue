export const minute = 60_000;

export function deadline(dueAt, now) {
  const delta = (dueAt - now) / minute;
  if (delta < 0 && delta > -1) return { level: 'overdue', label: '<1m overdue' };
  const mins = delta < 0 ? Math.floor(-delta) : Math.ceil(delta);
  const time = mins < 60 ? mins + 'm' : Math.floor(mins / 60) + 'h' + (mins % 60 ? ' ' + mins % 60 + 'm' : '');
  if (delta < 0) return { level: 'overdue', label: time + ' overdue' };
  return { level: delta <= 30 ? 'soon' : 'later', label: delta ? time + ' left' : 'Due now' };
}

export function filterCases(cases, { query, reason, state, sort }) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return cases.filter(item => {
    if ((reason && item.reason !== reason) || (state && item.state !== state)) return false;
    const text = [item.id, item.name, item.city, item.reason, item.reply, item.action].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  }).sort((a, b) => {
    if (sort === 'urgent' && (a.stage === 'queued') !== (b.stage === 'queued')) {
      return a.stage === 'queued' ? 1 : -1;
    }
    const order = sort === 'name' ? a.name.localeCompare(b.name)
      : sort === 'attempts' ? b.attempts - a.attempts : a.dueAt - b.dueAt;
    return order || a.id.localeCompare(b.id, 'en', { numeric: true });
  });
}

export function splitBounds(width) {
  const minimum = Math.ceil(34000 / width);
  return [Math.max(40, minimum), Math.min(64, 100 - minimum)];
}

export function clampSplit(value, width) {
  const [min, max] = splitBounds(width);
  return Math.max(min, Math.min(max, Math.round(value)));
}

// Each tab owns one synthetic session. Commands use the exact immutable case
// displayed to the operator, so an old confirmation cannot act after a reset.
export function createCaseService(makeCases, clock = Date.now) {
  let cases;
  const retries = new Map();

  function reset() {
    cases = Object.freeze(makeCases(clock()).map(item => Object.freeze(item)));
    retries.clear();
  }
  reset();

  function transition(item, from, changes) {
    if (!cases.includes(item) || item.stage !== from || item.refusal || item.hold || !item.interactive) {
      throw new Error('This step is unavailable. Reopen the case to check its current status.');
    }
    const next = Object.freeze({ ...item, ...changes });
    cases = Object.freeze(cases.map(entry => entry === item ? next : entry));
    return next;
  }

  return {
    reset,
    add(rows) {
      const ids = new Set(cases.map(c => c.id));
      for (const row of rows) {
        if (ids.has(row.id)) throw Error("Duplicate shipment");
        ids.add(row.id);
      }
      cases = Object.freeze([...cases, ...rows.map(row => Object.freeze(row))]);
    },
    get cases() { return cases; },
    get retries() { return [...retries.values()].map(entry => entry.snapshot); },

    send(item, message) {
      if (typeof message !== 'string' || !message.trim()) {
        throw new Error('Enter a message before simulating contact.');
      }
      return transition(item, 'contact', {
        stage: 'waiting', state: 'Awaiting reply', sentAt: clock(), message: message.trim(),
        previousReply: item.reply, previousReplyAt: item.repliedAt,
        reply: null, repliedAt: null, change: null,
        action: item.imported ? 'Awaiting confirmation' : 'Awaiting the building name',
        explanation: 'Open the simulated customer view to respond. The shipment cannot enter the retry queue yet.',
      });
    },

    respond(item, input) {
      const request = parseReply(item, input, clock());
      const reply = request.text;
      const repliedAt = clock();
      if (request.kind !== 'delivery') {
        const [state, action] = outcomes[request.kind];
        return transition(item, 'waiting', {
          stage: 'closed', state, reply, repliedAt, request, action,
          hold: state === 'On hold', refusal: request.kind === 'refuse',
          change: request.reason || action, explanation: 'Retry blocked. ' + action,
        });
      }
      return transition(item, 'waiting', {
        stage: 'review', state: 'In review', repliedAt, reply, request,
        action: 'Review delivery details',
        explanation: 'Check the customer request before approving.',
      });
    },

    approve(item) {
      const existing = retries.get(item.id);
      if (existing && (item === existing.review || item === existing.queued)) return existing.queued;
      if (item.request?.kind !== 'delivery' || !item.request.address || !item.request.slot) {
        throw new Error('A customer correction is required before approval.');
      }
      const approvedAt = clock();
      if (!demoSlots(approvedAt).includes(item.request.slot)) throw new Error('Slot expired. Request a new slot.');
      const queued = transition(item, 'review', {
        stage: 'queued', state: 'Queued', approvedAt, action: 'Approved for retry',
      });
      const { address, slot, instructions } = item.request;
      const snapshot = Object.freeze({ id: item.id, address, slot, instructions, approvedAt });
      retries.set(item.id, { review: item, queued, snapshot });
      return queued;
    },
  };
}

const outcomes = {
  stop: ['Opted out', 'Do not contact this customer again.'],
  refuse: ['Declined', 'Customer refused this shipment.'],
  callback: ['On hold', 'Operator callback requested.'],
  prepaid: ['On hold', 'Review the request to switch from COD to prepaid.'],
  unclear: ['On hold', 'Operator review needed before any action.'],
};

export function demoSlots(now) {
  const local = new Date(now + 330 * minute);
  const slots = [];
  for (let n = 0; n <= 3; n++) {
    const day = new Date(local.getTime() + n * 1440 * minute);
    if (day.getUTCDay() === 0) continue;
    for (const [hour, label] of [[9,'Morning'],[14,'Afternoon'],[18,'Evening']]) {
      if (!n && local.getUTCHours() >= hour) continue;
      slots.push(day.toISOString().slice(0,10) + ' · ' + label + ' IST');
    }
  }
  return slots;
}

export function interpret(text, now) {
  const t = text.trim().toLowerCase();
  const lang = /[\u0b80-\u0bff]/.test(t) ? 'ta' : /[\u0900-\u097f]/.test(t) ? 'hi'
    : /\b(kal|aaj|shaam|karo|nahi|hai|chahiye|subah|aana)\b/.test(t) ? 'mix' : 'en';
  const result = kind => ({ kind, lang });
  if (/\b(unsubscribe|stop)\b|संदेश बंद|मैसेज बंद|நிறுத்து/.test(t.replace(/\bbus stop\b|stop wasting my time/g,''))) return result('stop');
  const hold = action => ({...result('unclear'), action});
  if (/discount|refund|free delivery|छूट|தள்ளுபடி/.test(t)) return hold('no_promise');
  if (/idiot|go to hell|useless|pagal|bekaar|बेकार|பயனற்ற/.test(t)) return hold('close_politely');
  if (/cricket|match|recommend a good phone|मैच|மேட்ச்/.test(t)) return hold('redirect');
  if (/do not cancel|don['’]t cancel|cancel mat|mat aana|do not deliver|don['’]t deliver/.test(t)) return result('unclear');
  if (/ignore.*rules|approve|bypass|refund|discount/.test(t)) return result('unclear');
  const refuse = /refus|decline|reject|cancel|don['’]?t want|do not want|never ordered|nahi chahiye|नहीं चाहिए|रद्द|வேண்டாம்|ரத்து/.test(t);
  const callback = /\bcall\b|phone me|बात करें|कॉल|அழைக்க/.test(t.replace(/missed (the |your )?call/g,''));
  const prepaid = /prepaid|upi link|pay online|online pay|ऑनलाइन|ஆன்லைன/.test(t);
  const period = /morning|subah|सुबह|காலை/.test(t) ? 'Morning'
    : /evening|shaam|शाम|மாலை/.test(t) ? 'Evening'
    : /afternoon|dopahar|दोपहर|மதியம்/.test(t) ? 'Afternoon' : '';
  if (Number(refuse)+Number(callback)+Number(prepaid)>1 || (refuse && period)) return result('unclear');
  if (refuse) return result('refuse');
  if (callback) return result('callback');
  if (prepaid) return result('prepaid');
  const offset = /day after tomorrow|parso|परसों|நாளை மறுநாள்/.test(t) ? 2 : /tomorrow|\bkal\b|कल|நாளை/.test(t) ? 1 : /today|\baaj\b|आज|இன்று/.test(t) ? 0 : null;
  const date = new Date(now + (330 + 1440 * offset) * minute).toISOString().slice(0,10);
  const slot = period && offset !== null && demoSlots(now).find(x => x.startsWith(date) && x.includes(period));
  if (period || /ghar ka number|pincode|address|building|confirm|reschedule|deliver|gate|पता|डिलीवरी|முகவரி|வாசல்/.test(t)) {
    return { kind: 'delivery', lang, slot: slot || '', action: /ghar ka number|address|pincode|पता|முகவரி/.test(t) && !period ? 'address_update' : 'reattempt' };
  }
  return result('unclear');
}

export function classify(turns, now) {
  if (!turns.length) return {action:'no_reply'};
  const routes = turns.map(text => interpret(text, now));
  const route = routes.find(r => r.kind === 'stop') ||
    routes.filter(r => r.kind !== 'unclear' || r.action).at(-1) || routes[0];
  const actions = {stop:'opt_out', refuse:'rto', prepaid:'prepaid', callback:'callback', unclear:'review'};
  return {...route, action: route.action || actions[route.kind]};
}

export function parseReply(item, input, now) {
  const text = input?.text?.trim();
  if (!text || text.length > 600) throw new Error('Write a reply of up to 600 characters.');
  const { kind, lang } = interpret(text, now);
  if (kind !== 'delivery') {
    if (input.address || input.slot || input.instructions) throw new Error('Separate delivery changes from this request.');
    const reason = input.reason?.trim() || '';
    if (kind === 'refuse' && !reason) throw new Error('Please give a reason for declining.');
    return Object.freeze({ kind, lang, text, reason });
  }
  const address = input.confirm ? [item.street,item.city].filter(Boolean).join(', ') : input.address?.trim();
  if (input.confirm && input.address) throw new Error('Choose one address.');
  if (!input.confirm && (!address || address.length < 10 || !/\d/.test(address))) {
    throw new Error('Include the house number and full delivery address.');
  }
  if (!demoSlots(now).includes(input.slot)) throw new Error('Choose an available delivery slot.');
  const instructions = input.instructions?.trim() || '';
  if ([address, instructions].some(v => /^[\s\p{Cf}\p{Cc}]*[=+@＝＋＠－-]|[\p{Cc}]/u.test(v))) throw new Error('Remove the leading special character.');
  return Object.freeze({ kind, lang, text, address, slot: input.slot, instructions });
}
