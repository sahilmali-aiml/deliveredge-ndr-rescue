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
