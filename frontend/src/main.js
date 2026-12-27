import { createCases } from './fixtures.js';
import { clampSplit, deadline, filterCases, splitBounds } from './cases.js';

const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const paths = {
  down: 'm6 9 6 6 6-6', left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  split: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM12 4v16',
  panel: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM8 9h8M8 14h5',
  reset: 'M3 4v6h6M3.5 10a9 9 0 1 1 .9 7',
  history: 'M3 4v6h6M3.5 10a9 9 0 1 1 .9 7M12 7v5l3 2',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  filter: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  sort: 'M6 4v16m-4-4 4 4 4-4M12 5h10M12 10h7M12 15h4',
  density: 'M3 5h18M3 10h18M3 15h18M3 20h18',
  box: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v4',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  chat: 'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2Z',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  spark: 'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6',
  edit: 'm4 16 13-13q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM15 5l4 4M14 21h7',
  device: 'M4 4h16q2 0 2 2v10H2V6q0-2 2-2ZM12 16v4M8 20h8',
  dark: 'M21 14A10 10 0 0 1 10 3 9.4 9.4 0 1 0 21 14Z',
  light: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
};

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}
for (const root of [document, ...all('template').map(t => t.content)]) {
  all('[data-icon]', root).forEach(el => el.replaceWith(icon(el.dataset.icon)));
}

const mobile = matchMedia('(width < 820px)');
const deviceDark = matchMedia('(prefers-color-scheme: dark)');
const workspace = $('#workspace');
const separator = $('#separator');
const rows = $('#rows');
const detail = $('#detail');
const theme = $('#theme');
const density = $('#density');
const filters = ['query', 'state', 'reason', 'sort'].map(id => $('#' + id));
const drafts = new Map();
const key = 'deliveredge.display.v1';
let prefs;
try {
  prefs = JSON.parse(localStorage.getItem(key));
} catch {
  prefs = null;
}
function restoreOption(select, value) {
  if ([...select.options].some(option => option.value === value)) select.value = value;
}
restoreOption(theme, prefs?.theme);
restoreOption(density, prefs?.density);
let ratio = Number.isFinite(prefs?.ratio) ? prefs.ratio : 54;
let layout = ['list', 'detail'].includes(prefs?.layout) ? prefs.layout : 'split';
let cases = createCases(Date.now());
let visible = [];
let selected = null;
let phoneDetail = false;

function savePreferences() {
  try {
    localStorage.setItem(key, JSON.stringify({ theme: theme.value, density: density.value, ratio, layout }));
  } catch {
    $('#notice').textContent = 'Display preferences are available for this tab only.';
  }
}

function applyTheme() {
  const mode = theme.value;
  document.documentElement.dataset.theme = mode === 'device' ? (deviceDark.matches ? 'dark' : 'light') : mode;
  $('#theme-icon').replaceChildren(icon(mode));
  $('#theme-text').textContent = mode[0].toUpperCase() + mode.slice(1);
}
deviceDark.onchange = applyTheme;
theme.onchange = () => { applyTheme(); savePreferences(); };
density.onchange = () => {
  rows.dataset.density = density.value;
  selectedRow()?.scrollIntoView({ block: 'nearest' });
  savePreferences();
};

function resize() {
  const width = workspace.clientWidth - separator.offsetWidth;
  if (mobile.matches || !separator.offsetWidth) return;
  const [min, max] = splitBounds(width);
  const value = clampSplit(ratio, width);
  workspace.style.setProperty('--list-width', width * value / 100 + 'px');
  separator.setAttribute('aria-valuemin', min);
  separator.setAttribute('aria-valuemax', max);
  separator.setAttribute('aria-valuenow', value);
  separator.setAttribute('aria-valuetext', value + '% list');
}
new ResizeObserver(resize).observe(workspace);
separator.onpointerdown = event => {
  if (event.button !== 0) return;
  separator.setPointerCapture(event.pointerId);
  separator.focus();
};
separator.onpointermove = event => {
  if (!separator.hasPointerCapture(event.pointerId)) return;
  const x = event.clientX - workspace.getBoundingClientRect().left - separator.offsetWidth / 2;
  const width = workspace.clientWidth - separator.offsetWidth;
  ratio = clampSplit(100 * x / width, width);
  resize();
};
separator.onlostpointercapture = savePreferences;
separator.onkeydown = event => {
  const value = Number(separator.getAttribute('aria-valuenow'));
  const target = { ArrowLeft: value - 2, ArrowRight: value + 2, Home: 40, End: 64 }[event.key];
  if (target == null) return;
  event.preventDefault();
  ratio = clampSplit(target, workspace.clientWidth - separator.offsetWidth);
  resize();
  savePreferences();
};

const selectedRow = () => $('.case[aria-current="true"]');
function applyLayout() {
  const mode = mobile.matches ? (phoneDetail ? 'detail' : 'list') : layout;
  workspace.dataset.layout = mode;
  for (const btn of all('[data-layout]', $('.views'))) {
    btn.setAttribute('aria-pressed', btn.dataset.layout === mode);
    btn.disabled = btn.dataset.layout === 'detail' && !selected;
  }
  resize();
}

function focusList() {
  const target = selectedRow() || $('#query');
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'nearest' });
}
for (const btn of all('[data-layout]', $('.views'))) {
  btn.onclick = () => {
    layout = btn.dataset.layout;
    if (layout === 'list') history.replaceState(null, '', '/cases');
    applyLayout();
    savePreferences();
    if (layout === 'detail') detail.focus();
    else focusList();
  };
}
mobile.onchange = () => {
  phoneDetail = Boolean(selected && (history.state?.opened || detail.contains(document.activeElement) || layout === 'detail'));
  applyLayout();
};

const timeOfDay = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const fullTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
});
function paintTime(el, item, now) {
  const { level, label } = deadline(item.dueAt, now);
  el.className = 'time ' + level;
  if ($('span', el).textContent !== label) $('span', el).textContent = label;
  el.title = 'Deadline ' + fullTime.format(item.dueAt);
}
function tick() {
  const now = Date.now();
  const levels = cases.map(item => deadline(item.dueAt, now).level);
  $('#total').textContent = cases.length + ' cases';
  $('#overdue').textContent = levels.filter(l => l === 'overdue').length + ' overdue';
  $('#soon').textContent = levels.filter(l => l === 'soon').length + ' due within 30 min';
  all('.case .time').forEach((el, i) => paintTime(el, visible[i], now));
  if (selected) paintTime($('.time', detail), selected, now);
}

function caseRow(item) {
  const row = $('#row-template').content.firstElementChild.cloneNode(true);
  row.dataset.id = item.id;
  const avatar = $('.avatar', row);
  avatar.textContent = item.name.split(' ').map(n => n[0]).join('');
  avatar.dataset.color = cases.indexOf(item) % 6;
  avatar.setAttribute('aria-hidden', 'true');
  $('.name', row).textContent = item.name;
  $('.meta', row).textContent = item.id + ' · ' + item.city;
  $('.failure', row).textContent = item.reason + ' · ' + item.attempts + (item.attempts === 1 ? ' attempt' : ' attempts');
  $('.message span', row).textContent = item.reply || 'Awaiting reply';
  $('.action span', row).textContent = item.action;
  row.onclick = () => openCase(item);
  return row;
}

function renderDetail() {
  const body = $('#body');
  detail.scrollTop = 0;
  $('.detail-bar').hidden = !selected;
  body.replaceChildren();
  if (!selected) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'Select a case to see its details.';
    body.append(p);
    return;
  }
  const item = selected;
  const index = visible.indexOf(item);
  $('#position').textContent = (index + 1) + ' of ' + visible.length;
  $('#case-id').textContent = item.id;
  $('#status').textContent = item.state;
  $('#status').dataset.hold = Boolean(item.hold);
  $('#prev').disabled = index === 0;
  $('#next').disabled = index === visible.length - 1;
  body.append($('#detail-template').content.cloneNode(true));
  $('#name').textContent = item.name;
  $('#city').textContent = item.city;
  $('#failure').textContent = item.reason;
  $('#attempts').textContent = item.attempts;
  $('#due').textContent = timeOfDay.format(item.dueAt);
  $('#exact').textContent = 'Deadline ' + fullTime.format(item.dueAt);
  $('.time', body).onclick = event => {
    $('#exact').hidden = !$('#exact').hidden;
    event.currentTarget.setAttribute('aria-expanded', !$('#exact').hidden);
  };
  $('#received').textContent = item.reply ? timeOfDay.format(item.repliedAt) : '';
  $('#reply').textContent = item.reply || 'Awaiting reply';
  $('#change').hidden = !item.change;
  $('#change span').textContent = item.change || '';
  $('#action').textContent = item.action;
  $('#explanation').textContent = item.explanation;
  $('#address').textContent = item.street + ', ' + item.city;
  $('#slot').textContent = 'Original slot · ' + item.slot;
  function eventLine(at, text) {
    const p = document.createElement('p');
    p.textContent = fullTime.format(at) + ' · ' + text;
    $('#events').append(p);
  }
  eventLine(item.failedAt, 'Attempt ' + item.attempts + ' failed');
  if (item.reply) eventLine(item.repliedAt, 'Customer replied');
  $('#draft-area').hidden = item.refusal === true;
  if (!item.refusal) {
    const draft = $('#draft');
    draft.value = drafts.get(item.id) ?? item.draft;
    draft.oninput = () => drafts.set(item.id, draft.value);
    $('#edit').onclick = () => {
      $('#editor').hidden = false;
      $('#edit').hidden = true;
      $('#edit').setAttribute('aria-expanded', 'true');
      draft.focus();
      $('#editor').scrollIntoView({ block: 'nearest' });
    };
    $('#done').onclick = () => {
      $('#editor').hidden = true;
      $('#edit').hidden = false;
      $('#edit').setAttribute('aria-expanded', 'false');
      $('#edit').focus();
    };
  }
}

function show(item) {
  selected = item;
  for (const row of rows.children) {
    if (row.dataset.id && row.dataset.id === selected?.id) row.setAttribute('aria-current', 'true');
    else row.removeAttribute('aria-current');
  }
  renderDetail();
  applyLayout();
  tick();
}

function openCase(item) {
  if (mobile.matches || layout === 'list') {
    history.pushState({ opened: true }, '', '/cases/' + item.id);
    phoneDetail = true;
    if (!mobile.matches) layout = 'detail';
  } else {
    history.replaceState(history.state, '', '/cases/' + item.id);
  }
  show(item);
  if (workspace.dataset.layout === 'detail') detail.focus();
  $('#notice').textContent = item.name + ' selected';
}
function returnToList() {
  phoneDetail = false;
  if (!mobile.matches && layout === 'detail') layout = 'list';
  history.replaceState(null, '', '/cases');
  applyLayout();
  focusList();
}
$('#back').onclick = () => history.state?.opened ? history.back() : returnToList();
window.onpopstate = () => {
  if (!history.state?.opened) {
    returnToList();
    return;
  }
  phoneDetail = true;
  if (!mobile.matches) layout = 'detail';
  show(visible.find(item => item.id === location.pathname.split('/')[2]) || selected);
  detail.focus();
};
function step(offset) {
  const item = visible[visible.indexOf(selected) + offset];
  if (!item) return;
  history.replaceState(history.state, '', '/cases/' + item.id);
  show(item);
  if (workspace.dataset.layout === 'split') selectedRow().scrollIntoView({ block: 'nearest' });
  if ($(offset < 0 ? '#prev' : '#next').disabled) $(offset < 0 ? '#next' : '#prev').focus();
  $('#notice').textContent = item.name + ' selected';
}
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);

for (const attr of ['reason', 'state']) {
  const values = new Set(cases.map(item => item[attr]));
  for (const value of [...values].sort()) $('#' + attr).add(new Option(value, value));
}
function refine(open) {
  $('#refine').hidden = !open;
  $('#filters').setAttribute('aria-expanded', open);
}
$('#filters').onclick = () => refine($('#refine').hidden);
$('#refine').onkeydown = event => {
  if (event.key === 'Escape') {
    refine(false);
    $('#filters').focus();
  }
};
function renderList(initial = false) {
  const options = Object.fromEntries(filters.map(field => [field.id, field.value]));
  visible = filterCases(cases, options);
  $('#sort-text').textContent = $('#sort').selectedOptions[0].text;
  $('#filters').classList.toggle('active', Boolean(options.reason || options.state));
  rows.replaceChildren(...visible.map(caseRow));
  rows.scrollTop = 0;
  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = cases.length ? 'No matches' : 'No cases';
    if (cases.length) {
      const clear = document.createElement('button');
      clear.textContent = 'Clear filters';
      clear.onclick = clearFilters;
      empty.append(clear);
    }
    rows.append(empty);
  }
  $('#result').textContent = visible.length + ' cases shown';
  const keep = visible.includes(selected);
  if (!keep && !initial) history.replaceState(null, '', '/cases');
  if (initial) {
    const linked = visible.find(item => item.id === location.pathname.split('/')[2]);
    phoneDetail = Boolean(linked);
    if (linked && layout === 'list') layout = 'detail';
    show(linked || visible[0] || null);
  } else {
    show(keep ? selected : null);
  }
  selectedRow()?.scrollIntoView({ block: 'nearest' });
}
function clearFilters() {
  for (const field of filters) field.value = field.id === 'sort' ? 'urgent' : '';
  renderList();
  $('#query').focus();
}
for (const field of filters) field.oninput = () => renderList();
$('#clear').onclick = clearFilters;
$('#reset').onclick = () => $('#confirm').showModal();
$('#confirm').onclose = event => {
  if (event.target.returnValue !== 'reset') return;
  event.target.returnValue = '';
  history.replaceState(null, '', '/cases');
  drafts.clear();
  cases = createCases(Date.now());
  refine(false);
  clearFilters();
  renderList(true);
  $('#notice').textContent = 'Demo reset';
};
applyTheme();
rows.dataset.density = density.value;
renderList(true);
setInterval(tick, 1000);
