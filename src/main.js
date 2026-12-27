import { metrics, exportQueue, preview, sample, limit } from './exchange.js';
import { createCases } from './fixtures.js';
import { interpret, demoSlots, parseReply, createCaseService, clampSplit, deadline, filterCases, splitBounds } from './cases.js?v=5';

const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const paths = {
  check: 'M4 12l5 5L20 6',
  send: 'M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3',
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
const service = createCaseService(createCases);
let cases = service.cases;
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
    if (layout === 'list') history.replaceState(null, '', '#/cases');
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
  if (item.stage === 'queued') {
    el.className = 'time queued';
    $('span', el).textContent = 'Queued';
    el.title = 'Approved ' + fullTime.format(item.approvedAt);
    return;
  }
  const { level, label } = deadline(item.dueAt, now);
  el.className = 'time ' + level;
  if ($('span', el).textContent !== label) $('span', el).textContent = label;
  el.title = 'Deadline ' + fullTime.format(item.dueAt);
}
function tick() {
  const now = Date.now();
  const levels = cases.filter(item => item.stage !== 'queued').map(item => deadline(item.dueAt, now).level);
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
  $('.meta', row).textContent = item.id + ' · ' + (item.city || 'CSV');
  $('.failure', row).textContent = item.reason + ' · ' + item.attempts + (item.attempts === 1 ? ' attempt' : ' attempts');
  $('.message span', row).textContent = item.reply || 'Awaiting reply';
  $('.action span', row).textContent = item.action;
  if (item.stage === 'queued') {
    $('.action svg', row).replaceWith(icon('check'));
    $('.action', row).classList.add('queued');
    $('.time svg', row).replaceWith(icon('check'));
  }
  row.onclick = () => openCase(item);
  return row;
}

function renderDestination(target, entry) {
  target.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = entry.id;
  target.append(heading);
  for (const value of [entry.address, entry.slot, entry.instructions]) {
    const line = document.createElement('p');
    line.textContent = value;
    target.append(line);
  }
}

function openQueue() {
  const entries = $('#entries');
  entries.replaceChildren();
  const retries = service.retries;
  if (!retries.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No approved retries yet. Open DE-8042 to simulate a customer reply and review the request.';
    entries.append(empty);
  }
  for (const entry of retries) {
    const card = document.createElement('section');
    renderDestination(card, entry);
    const approved = document.createElement('small');
    approved.textContent = 'Approved ' + fullTime.format(entry.approvedAt);
    card.append(approved);
    entries.append(card);
  }
  $('#download').disabled = !retries.length;
  $('#export-error').textContent = '';
  $('#retry-list').showModal();
}
$('#retries').onclick = openQueue;

function updateJourney(command) {
  let next;
  try {
    next = command();
  } catch (error) {
    const alert = $('#step-error');
    alert.hidden = false;
    alert.textContent = error.message;
    alert.scrollIntoView({ block: 'nearest' });
    return false;
  }
  cases = service.cases;
  selected = next;
  // Only release filters that would hide the case as it changes state.
  if ($('#state').value && $('#state').value !== next.state) $('#state').value = '';
  if (!filterCases([next], { query: $('#query').value }).length) $('#query').value = '';
  renderList();
  $('#notice').textContent = next.id + ' · ' + next.state + ' · Retry queue ' + service.retries.length;
  if (next.stage === 'queued') {
    $('.inline-queue').focus({ preventScroll: true });
    $('#approved').scrollIntoView({ block: 'center' });
  } else {
    $('#advance').focus({ preventScroll: true });
    if (next.stage === 'review') $('#comparison').scrollIntoView({ block: 'center' });
  }
  return true;
}

function openCustomer(item) {
  const dialog = $('#customer');
  $('#outgoing').textContent = item.message;
  const log = $('#chat-log');
  const input = $('#reply-text');
  const next = $('#continue');
  const edit = $('#revise');
  const error = $('#chat-error');
  const same = $('#same');
  const slots = $('#window');
  const locationField = $('#new-location');
  const notes = $('#notes');
  const reason = $('#decline-reason');
  const label = {
    callback: 'Callback requested', unclear: 'An operator will review your message.',
    prepaid: 'Prepaid request for the operator', refuse: 'Decline delivery', stop: 'Contact stopped',
  };
  const translations = {
    en: ['Confirm your address and choose a delivery slot.', 'Why are you declining?', 'Request received for review.', 'Messages stopped.'],
    mix: ['Address confirm karein aur slot chunein.', 'Delivery kyun nahi chahiye?', 'Request review ke liye mil gayi.', 'Messages band kar diye.'],
    hi: ['पता और समय चुनें।', 'डिलीवरी क्यों नहीं चाहिए?', 'अनुरोध समीक्षा के लिए मिला।', 'संदेश बंद कर दिए।'],
    ta: ['முகவரியையும் நேரத்தையும் தேர்வு செய்யவும்.', 'ஏன் வேண்டாம்?', 'கோரிக்கை பெறப்பட்டது.', 'செய்திகள் நிறுத்தப்பட்டன.'],
  };
  function bubble(text, mine = false) {
    const line = document.createElement('p');
    line.className = mine ? 'mine' : 'agent';
    line.textContent = text;
    log.append(line);
  }
  function display(step, title) {
    $('#compose').hidden = step !== 'write';
    $('#fields').hidden = step !== 'fields';
    edit.hidden = step === 'write' || step === 'receipt';
    next.textContent = title;
    error.hidden = true;
    $('#leave').hidden = step === 'receipt';
    next.scrollIntoView({ block: 'nearest' });
  }
  $('#leave').onclick = () => dialog.close();
  $('#quick').replaceChildren();
  for (const sample of ['Kal shaam ko aana', 'Change address', 'Confirm address', 'कल दोपहर', 'நாளை காலை', 'Call me first', 'Pay online', 'Refuse delivery', 'STOP']) {
    const chip = document.createElement('button');
    chip.textContent = sample;
    chip.onclick = () => { input.value = sample; input.focus(); };
    $('#quick').append(chip);
  }
  input.value = '';
  same.checked = false;
  same.onchange = () => { $('#address-label').hidden = same.checked; };
  locationField.value = notes.value = reason.value = '';
  function compose() {
    log.replaceChildren();
    display('write', 'Send reply');
    input.focus();
    next.onclick = () => {
      const text = input.value.trim();
      if (!text) return input.focus();
      const { kind, lang, slot, action } = interpret(text, Date.now());
      const words = translations[lang];
      bubble(text, true);
      if (action === 'no_promise') bubble('I can only assist with delivery. I cannot promise discounts, refunds or free delivery.');
      if (action === 'close_politely') bubble('I’m sorry for the trouble. I’ll leave this with our team.');
      if (action === 'redirect') bubble('Please let us know if you need help with this delivery.');
      const delivery = kind === 'delivery';
      const refused = kind === 'refuse';
      const details = delivery || refused;
      $('#delivery-fields').hidden = !delivery;
      $('#reason-label').hidden = !refused;
      if (delivery) {
        slots.replaceChildren(new Option('Choose a slot', ''), ...demoSlots(Date.now()).map(t => new Option(t,t)));
        slots.value = slot;
        same.onchange();
        bubble('Rule-based · ' + words[0]);
        bubble('Original · ' + [item.street,item.city].filter(Boolean).join(', '));
      } else if (refused) bubble('Rule-based · ' + words[1]);
      function review() {
        const fields = delivery ? { slot: slots.value, confirm: same.checked,
          address: same.checked ? '' : locationField.value, instructions: notes.value }
          : { reason: refused ? reason.value : '' };
        let request;
        try {
          request = parseReply(item, { text, ...fields }, Date.now());
        } catch (e) {
          error.hidden = false;
          error.textContent = e.message;
          error.scrollIntoView({ block: 'nearest' });
          return;
        }
        const preview = delivery ? [request.address, request.slot, request.instructions] : [label[kind], request.reason];
        bubble(preview.filter(Boolean).join(' · '));
        display('review', 'Submit request');
        edit.onclick = () => { log.lastChild.remove(); if (details) ask(); else compose(); };
        next.onclick = () => {
          if (!updateJourney(() => service.respond(item, { text, ...fields }))) return dialog.close();
          bubble(kind === 'stop' ? words[3] : words[2]);
          display('receipt', 'Return to desk');
          next.onclick = () => dialog.close();
          next.focus();
        };
      }
      function ask() {
        display('fields', 'Review');
        edit.onclick = compose;
        next.onclick = review;
      }
      if (kind === 'stop') {
        if (updateJourney(() => service.respond(item, { text }))) {
          bubble(words[3]);
          display('receipt', 'Return to desk');
          next.onclick = () => dialog.close();
        }
      } else if (details) ask();
      else review();
    };
  }
  dialog.showModal();
  compose();
}

function confirmRetry(item) {
  const dialog = $('#approval');
  renderDestination($('#final-values'), { id: item.id, ...item.request });
  const confirm = $('#approve');
  confirm.disabled = false;
  confirm.onclick = () => {
    confirm.disabled = true;
    dialog.close();
    updateJourney(() => service.approve(item));
  };
  dialog.showModal();
}

function renderJourney(item) {
  all('.count').forEach(el => { el.textContent = service.retries.length; });
  $('#status').classList.toggle('queued', item.stage === 'queued');
  if (!item.stage) return;
  const advance = $('#advance');
  const hint = $('#hint');
  $('#journey').hidden = false;
  $('.inline-queue').onclick = openQueue;
  const actions = $('.steps');
  switch (item.stage) {
    case 'contact': {
      const edit = $('#edit');
      edit.classList.remove('primary');
      actions.append(edit);
      advance.append(icon('send'), 'Simulate send');
      hint.textContent = 'Demo only. Send the draft to a simulated customer in this tab.';
      const draft = $('#draft');
      const saveDraft = draft.oninput;
      draft.oninput = () => {
        saveDraft();
        advance.disabled = !draft.value.trim();
        hint.textContent = advance.disabled ? 'Enter a message to simulate sending.' : 'Demo only. No real message will be sent.';
      };
      draft.oninput();
      advance.onclick = () => {
        if (updateJourney(() => service.send(item, draft.value))) openCustomer(selected);
      };
      break;
    }
    case 'waiting':
      advance.append(icon('chat'), 'Open customer view');
      hint.textContent = 'Simulated contact recorded. The retry queue stays empty until approval.';
      advance.onclick = () => openCustomer(item);
      break;
    case 'review':
      $('.advice').hidden = true;
      $('#comparison').hidden = false;
      $('#old-address').textContent = [item.street,item.city].filter(Boolean).join(', ');
      $('#old-slot').textContent = item.slot;
      $('#new-address').textContent = item.request.address;
      $('#new-slot').textContent = item.request.slot;
      $('.instructions').textContent = 'Instructions · ' + item.request.instructions;
      advance.append(icon('check'), 'Approve retry');
      advance.onclick = () => confirmRetry(item);
      break;
    case 'closed':
      advance.hidden = true;
      hint.textContent = 'No retry created. ' + item.action;
      break;
    case 'queued':
      $('.advice').hidden = true;
      $('#approved').hidden = false;
      $('.identity .time svg').replaceWith(icon('check'));
      $('#exact').textContent = 'Approved ' + fullTime.format(item.approvedAt);
      advance.hidden = true;
      $('.inline-queue').classList.add('primary');
      break;
  }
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
  $('#city').textContent = item.city || 'CSV import';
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
  $('#address').textContent = [item.street,item.city].filter(Boolean).join(', ');
  $('#slot').textContent = 'Original slot · ' + item.slot;
  function eventLine(at, text) {
    const p = document.createElement('p');
    p.textContent = fullTime.format(at) + ' · ' + text;
    $('#events').append(p);
  }
  eventLine(item.failedAt, item.imported ? 'CSV imported' : 'Attempt ' + item.attempts + ' failed');
  if (item.sentAt != null) {
    if (item.previousReplyAt) eventLine(item.previousReplyAt, 'Customer replied');
    eventLine(item.sentAt, 'Contact simulated');
    const message = document.createElement('blockquote');
    message.textContent = item.message;
    $('#events').append(message);
  }
  if (item.reply) eventLine(item.repliedAt, 'Customer replied');
  if (item.approvedAt != null) eventLine(item.approvedAt, 'Operator approved the retry');
  $('#draft-area').hidden = item.refusal === true || item.sentAt != null;
  if (!$('#draft-area').hidden) {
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
  renderJourney(item);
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
    history.pushState({ opened: true }, '', '#/cases/' + item.id);
    phoneDetail = true;
    if (!mobile.matches) layout = 'detail';
  } else {
    history.replaceState(history.state, '', '#/cases/' + item.id);
  }
  show(item);
  if (workspace.dataset.layout === 'detail') detail.focus();
  $('#notice').textContent = item.name + ' selected';
}
function returnToList() {
  phoneDetail = false;
  if (!mobile.matches && layout === 'detail') layout = 'list';
  history.replaceState(null, '', '#/cases');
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
  show(visible.find(item => item.id === location.hash.slice(1).split('/')[2]) || selected);
  detail.focus();
};
function step(offset) {
  const item = visible[visible.indexOf(selected) + offset];
  if (!item) return;
  history.replaceState(history.state, '', '#/cases/' + item.id);
  show(item);
  if (workspace.dataset.layout === 'split') selectedRow().scrollIntoView({ block: 'nearest' });
  if ($(offset < 0 ? '#prev' : '#next').disabled) $(offset < 0 ? '#next' : '#prev').focus();
  $('#notice').textContent = item.name + ' selected';
}
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);

for (const attr of ['reason', 'state']) {
  const values = new Set(cases.map(item => item[attr]));
  if (attr === 'state') for (const state of ['Queued','Declined','Opted out']) values.add(state);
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
  if (!keep && !initial) history.replaceState(null, '', '#/cases');
  if (initial) {
    const linked = visible.find(item => item.id === location.hash.slice(1).split('/')[2]);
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
  history.replaceState(null, '', '#/cases');
  drafts.clear();
  service.reset();
  cases = service.cases;
  refine(false);
  clearFilters();
  renderList(true);
  $('#notice').textContent = 'Demo reset';
};
applyTheme();
rows.dataset.density = density.value;
renderList(true);
setInterval(tick, 1000);

function download(name, csv) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
$('#download').onclick = () => {
  try { download('approved-retries.csv', exportQueue(service.retries)); }
  catch (error) { $('#export-error').textContent = error.message; }
};
$('#sample').onclick = () => download('sample-shipments.csv',sample(Date.now()));
const results = $('#results');
const upload = $('#upload');
const confirmImport = $('#import');
const summary = $('#preview');
let pendingRows = [];
function discard() {
  confirmImport.disabled = true;
  summary.textContent = '';
  pendingRows = [];
}
results.onclose = () => { upload.value = ''; discard(); };
$('#report').onclick = () => {
  const m = metrics(cases);
  $('#metrics').replaceChildren();
  for (const [label, value] of [['Contacted',m.contacts],['Replied',m.replies],['Approved',m.queued],['Approval rate',m.rate]]) {
    const tile = document.createElement('div');
    const count = document.createElement('b');
    count.textContent = value;
    tile.append(count,label);
    $('#metrics').append(tile);
  }
  $('#breakdown').textContent = m.held + ' on hold · ' + m.declined + ' declined · ' + m.stopped + ' opted out';
  results.showModal();
};
upload.onchange = async () => {
  discard();
  const file = upload.files[0];
  if (!file) return;
  try {
    if (file.size > limit) throw Error('Maximum file size is 2 MiB');
    const content = await file.arrayBuffer();
    if (upload.files[0] !== file || !results.open) return;
    const csv = new TextDecoder('utf-8',{fatal:true}).decode(content);
    const {rows,errors} = preview(csv,cases,Date.now());
    pendingRows = rows;
    summary.textContent = [rows.length + ' valid · ' + errors.length + ' rejected',
      ...errors, ...rows.map(c=>c.id + ' · ' + c.name + ' · ' + c.reason + ' · ' + fullTime.format(c.dueAt))].join('\n');
    confirmImport.disabled = !rows.length;
  } catch (error) { summary.textContent = error.message; }
};
confirmImport.onclick = () => {
  if (!pendingRows.length) return;
  const first = pendingRows[0];
  service.add(pendingRows);
  cases = service.cases;
  results.close();
  clearFilters();
  openCase(first);
};
