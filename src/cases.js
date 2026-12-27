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
    if (!cases.includes(item) || item.stage !== from || item.refusal || item.hold || !item.script) {
      throw new Error('This step is unavailable. Reopen the case to check its current status.');
    }
    const next = Object.freeze({ ...item, ...changes });
    cases = Object.freeze(cases.map(entry => entry === item ? next : entry));
    return next;
  }

  return {
    reset,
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
        action: 'Awaiting the building name',
        explanation: 'Open the simulated customer view to respond. The shipment cannot enter the retry queue yet.',
      });
    },

    respond(item) {
      return transition(item, 'waiting', {
        stage: 'review', state: 'In review', repliedAt: clock(),
        reply: item.script.reply, request: item.script,
        action: 'Review the corrected address and time',
        explanation: 'The customer added the building name and requested a new slot. Compare both changes before approving.',
      });
    },

    approve(item) {
      const existing = retries.get(item.id);
      if (existing && (item === existing.review || item === existing.queued)) return existing.queued;
      if (!item.request?.address || !item.request.slot) {
        throw new Error('A customer correction is required before approval.');
      }
      const approvedAt = clock();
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
