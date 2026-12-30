// UI: routing, the five screens, and the edit sheet.
import { FOODS, searchFoods } from './foods.js';
import { MEALS, KEYS, num, mealTotals, sumMeals, dateKey, parseKey, addDays, isKey, guessMeal } from './nutrition.js';
import * as db from './db.js';
import { aiAvailable, analyzeImage } from './ai.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $('#view');
const sheet = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r = n => Math.round(n);
const r1 = n => Math.round(n * 10) / 10;
const fmtDate = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parseKey(k).toLocaleDateString(undefined, o);
const dayLabel = k => k === dateKey() ? 'Today' : k === addDays(dateKey(), -1) ? 'Yesterday' : fmtDate(k, { weekday: 'short', day: 'numeric', month: 'short' });
const MACROS = [['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']];

const state = {
  diaryDate: dateKey(), month: dateKey().slice(0, 7), historyDay: dateKey(),
  add: { date: dateKey(), meal: guessMeal(), tab: 'search', query: '', group: 'All', photo: null, ai: null, aiBusy: false, aiError: '' },
};

/* ---------- shared pieces ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function ring(total, goal) {
  const pct = Math.min(total / goal, 1), C = 2 * Math.PI * 52, left = goal - total;
  return `<div class="ring ${left < 0 ? 'over' : ''}" role="img" aria-label="${r(total)} of ${r(goal)} calories eaten">
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="bar" cx="60" cy="60" r="52" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" ${pct ? '' : 'style="display:none"'}/></svg>
    <div><strong>${r(Math.abs(left)).toLocaleString()}</strong><span>${left < 0 ? 'kcal over' : 'kcal left'}</span></div></div>`;
}

const macroBars = (t, g) => `<div class="macros">${MACROS.map(([k, label]) => `
  <div class="macro ${k}"><span>${label}</span><b>${r(t[k])}<small> / ${r(g[k])} g</small></b>
  <progress max="${g[k]}" value="${Math.min(t[k], g[k])}" aria-label="${label}"></progress></div>`).join('')}</div>`;

const summaryCard = (t, g) => `<section class="card summary">
  ${ring(t.cal, g.cal)}
  <dl><div><dt>Target</dt><dd>${r(g.cal).toLocaleString()}</dd></div><div><dt>Eaten</dt><dd>${r(t.cal).toLocaleString()}</dd></div>
  <div><dt>Remaining</dt><dd>${r(g.cal - t.cal).toLocaleString()}</dd></div></dl>
  ${macroBars(t, g)}</section>`;

const qtyText = m => m.unit === 'g' ? `${r(m.qty * m.grams)} g`
  : m.qty === 1 ? m.serving : `${r1(m.qty)} × ${m.serving.replace(/^1 /, '')}`;

const mealRow = m => `<li><button class="row" data-action="edit" data-id="${esc(m.id)}">
  ${m.photo?.startsWith('data:image/') ? `<img src="${esc(m.photo)}" alt="">` : ''}
  <span><b>${esc(m.name)}</b><small>${esc(qtyText(m))} · P ${r(mealTotals(m).p)} · C ${r(mealTotals(m).c)} · F ${r(mealTotals(m).f)}</small></span>
  <em>${r(mealTotals(m).cal)} kcal</em></button></li>`;

const mealGroups = (meals, { date, always = false }) => MEALS.map(name => {
  const list = meals.filter(m => m.category === name);
  if (!list.length && !always) return '';
  return `<section class="card group"><header><h3>${name}</h3><span>${r(sumMeals(list).cal)} kcal</span>
    <button class="plus" data-action="add-to" data-meal="${name}" data-date="${date}" aria-label="Add to ${name}">+</button></header>
    ${list.length ? `<ul>${list.map(mealRow).join('')}</ul>` : '<p class="muted">Nothing logged yet.</p>'}</section>`;
}).join('');

const dateNav = (date, action) => `<div class="datenav">
  <button data-action="${action}" data-step="-1" aria-label="Previous day">‹</button>
  <label><b>${dayLabel(date)}</b><input type="date" data-change="${action}" value="${date}" max="${dateKey()}" aria-label="Choose date"></label>
  <button data-action="${action}" data-step="1" aria-label="Next day" ${date >= dateKey() ? 'disabled' : ''}>›</button></div>`;

/* ---------- screens ---------- */
const screens = {
  async home() {
    const today = dateKey();
    const [meals, goals] = await Promise.all([db.mealsOn(today), db.getGoals()]);
    const h = new Date().getHours();
    return `<header class="title"><p>${fmtDate(today)}</p><h1>${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}</h1></header>
      <div class="cols"><div>${summaryCard(sumMeals(meals), goals)}
      <button class="btn primary wide" data-action="quick-add">+ Quick Add Food</button></div>
      <div><h2>Today's meals</h2>${meals.length ? mealGroups(meals, { date: today })
        : '<section class="card empty"><p>No meals yet today. Add your first one to start the ring.</p></section>'}</div></div>`;
  },

  async diary() {
    const [meals, goals] = await Promise.all([db.mealsOn(state.diaryDate), db.getGoals()]);
    const t = sumMeals(meals);
    return `<header class="title"><h1>Diary</h1></header>${dateNav(state.diaryDate, 'diary-date')}
      <section class="card totals"><p><b>${r(t.cal).toLocaleString()}</b> / ${r(goals.cal).toLocaleString()} kcal</p>${macroBars(t, goals)}</section>
      <div class="grid2">${mealGroups(meals, { date: state.diaryDate, always: true })}</div>`;
  },

  async add() {
    const a = state.add;
    return `<header class="title"><h1>Add Food</h1><p>Adding to ${dayLabel(a.date)}</p></header>
      <div class="seg" role="group" aria-label="Meal">${MEALS.map(m => `<button data-action="set-meal" data-meal="${m}" aria-pressed="${a.meal === m}">${m}</button>`).join('')}</div>
      <div class="tabs" role="group" aria-label="Method">${[['search', 'Search'], ['photo', 'Photo'], ['manual', 'Manual']].map(([k, l]) =>
        `<button data-action="set-tab" data-tab="${k}" aria-pressed="${a.tab === k}">${l}</button>`).join('')}</div>
      ${a.tab === 'search' ? searchPanel() : a.tab === 'photo' ? photoPanel() : manualPanel()}`;
  },

  async history() {
    const [y, mo] = state.month.split('-').map(Number);
    const days = new Date(y, mo, 0).getDate();
    const sel = state.historyDay;
    const [monthMeals, weekMeals, goals] = await Promise.all([
      db.mealsBetween(`${state.month}-01`, `${state.month}-${days}`),
      db.mealsBetween(addDays(sel, -6), sel), db.getGoals()]);
    const byDay = list => list.reduce((o, m) => ((o[m.date] ||= []).push(m), o), {});
    const month = byDay(monthMeals), week = byDay(weekMeals);
    const blanks = (new Date(y, mo - 1, 1).getDay() + 6) % 7;
    const cells = Array.from({ length: days }, (_, i) => {
      const k = `${state.month}-${String(i + 1).padStart(2, '0')}`;
      const cal = month[k] ? sumMeals(month[k]).cal : 0;
      return `<button data-action="pick-day" data-date="${k}" aria-pressed="${k === sel}" ${k > dateKey() ? 'disabled' : ''}
        class="${cal ? (cal > goals.cal ? 'over' : 'logged') : ''} ${k === dateKey() ? 'today' : ''}"
        aria-label="${fmtDate(k)}${cal ? `, ${r(cal)} calories` : ''}">${i + 1}<small>${cal ? r(cal) : ''}</small></button>`;
    }).join('');
    const bars = Array.from({ length: 7 }, (_, i) => {
      const k = addDays(sel, i - 6);
      return { k, cal: sumMeals(week[k] || []).cal };
    });
    const max = Math.max(goals.cal, ...bars.map(b => b.cal));
    const logged = bars.filter(b => b.cal);
    const dayMeals = week[sel] || [];
    const t = sumMeals(dayMeals);
    return `<header class="title"><h1>History</h1></header><div class="cols"><div>
      <section class="card"><div class="datenav"><button data-action="month" data-step="-1" aria-label="Previous month">‹</button>
        <b>${new Date(y, mo - 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b>
        <button data-action="month" data-step="1" aria-label="Next month" ${state.month >= dateKey().slice(0, 7) ? 'disabled' : ''}>›</button></div>
        <div class="cal">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<i>${d}</i>`).join('')}${'<span></span>'.repeat(blanks)}${cells}</div>
        <p class="legend"><span class="logged"></span>Within target <span class="over"></span>Over target</p></section>
      <section class="card"><h3>7 days to ${fmtDate(sel, { day: 'numeric', month: 'short' })}</h3>
        <div class="chart"><div class="goal" style="bottom:${goals.cal / max * 100}%"></div>${bars.map(b =>
          `<div class="${b.cal > goals.cal ? 'over' : ''}" style="height:${b.cal / max * 100}%" title="${fmtDate(b.k)}: ${r(b.cal)} kcal"></div>`).join('')}</div>
        <div class="axis">${bars.map(b => `<span>${fmtDate(b.k, { weekday: 'narrow' })}</span>`).join('')}</div>
        <p class="muted">Average on logged days: <b>${logged.length ? r(logged.reduce((s, b) => s + b.cal, 0) / logged.length).toLocaleString() : 0} kcal</b>. Dashed line is your target.</p></section>
      </div><div><h2>${dayLabel(sel)}</h2>${summaryCard(t, goals)}
        <button class="btn wide" data-action="open-diary" data-date="${sel}">Open in Diary</button>
        ${dayMeals.length ? mealGroups(dayMeals.sort((a, b) => a.createdAt - b.createdAt), { date: sel }) : '<p class="muted center">No meals logged on this day.</p>'}</div></div>`;
  },

  async prefs() {
    const g = await db.getGoals();
    const theme = readTheme();
    return `<header class="title"><h1>Settings</h1></header><div class="grid2">
      <form class="card" data-form="goals"><h3>Daily targets</h3>
        <div class="fields">${[['cal', 'Calories (kcal)', 500, 10000], ['p', 'Protein (g)', 1, 1000], ['c', 'Carbs (g)', 1, 2000], ['f', 'Fat (g)', 1, 1000]].map(([k, l, min, max]) =>
          `<label>${l}<input name="${k}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${g[k]}" required></label>`).join('')}</div>
        <button class="btn primary wide">Save targets</button>
        <p class="muted">These are your own tracking targets, not medical or dietary advice. Ask a doctor or dietitian what suits you.</p></form>
      <div><section class="card"><h3>Theme</h3><div class="seg">${['light', 'dark', 'system'].map(t =>
          `<button data-action="theme" data-theme="${t}" aria-pressed="${theme === t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></section>
      <section class="card"><h3>Your data</h3><p class="muted">Everything stays in this browser on this device. Export a backup now and then.</p>
        <button class="btn wide" data-action="export">Export data (JSON)</button>
        <label class="btn wide">Import backup<input type="file" accept=".json,application/json" data-change="import" class="sr"></label>
        <button class="btn danger wide" data-action="clear">Clear all data</button></section>
      <section class="card"><h3>Install on your phone</h3><p class="muted">iPhone: open in Safari, tap Share, then “Add to Home Screen”. Android: open the Chrome menu, then “Install app”.</p></section></div></div>`;
  },
};

/* ---------- add-food panels ---------- */
function foodList() {
  const a = state.add, list = searchFoods(a.query, a.group);
  return list.length ? `<ul class="card foods">${list.map(f => `<li><button class="row" data-action="pick-food" data-id="${f.id}">
      <span><b>${esc(f.name)}</b><small>${f.serving}${f.serving.endsWith(' g') ? '' : ` (${f.grams} g)`} · P ${f.per.p} · C ${f.per.c} · F ${f.per.f}</small></span>
      <em>${f.per.cal} kcal</em></button></li>`).join('')}</ul>`
    : `<section class="card empty"><p>No match for “${esc(a.query)}”.</p><button class="btn" data-action="set-tab" data-tab="manual">Enter it manually</button></section>`;
}

function searchPanel() {
  const a = state.add;
  return `<input type="search" id="q" placeholder="Search ${FOODS.length} foods, e.g. dal or eggs" value="${esc(a.query)}" aria-label="Search foods" autocomplete="off">
    <div class="chips">${['All', 'Indian', 'International'].map(g => `<button data-action="group" data-group="${g}" aria-pressed="${a.group === g}">${g}</button>`).join('')}</div>
    <div id="results">${foodList()}</div>
    <p class="muted center">Nutrition values are approximate and vary by recipe and portion size.</p>`;
}

function photoPanel() {
  const a = state.add;
  const pickers = `<div class="pickers">
    <label class="btn primary">Take photo<input type="file" accept="image/*" capture="environment" data-change="photo" class="sr"></label>
    <label class="btn">Upload image<input type="file" accept="image/*" data-change="photo" class="sr"></label></div>`;
  if (!a.photo) return `<section class="card empty"><p>Snap or upload a picture of your meal.</p>${pickers}
    ${aiAvailable() ? '' : '<p class="muted">Automatic recognition is not set up, so you choose the food yourself. The photo is saved with your entry.</p>'}</section>`;

  let body;
  if (a.ai) {
    body = `<form data-form="ai" class="card"><h3>Check the estimates</h3><p class="muted">AI estimates can be wrong. Correct anything before saving.</p>
      ${a.ai.map((it, i) => `<fieldset><label class="check"><input type="checkbox" name="use${i}" checked> Include</label>
        <label>Food<input name="name${i}" value="${esc(it.name)}" required></label>
        <div class="fields"><label>Grams<input name="grams${i}" data-scale="${i}" type="number" inputmode="decimal" min="1" step="any" value="${r1(it.grams)}" required></label>
        ${[['cal', 'kcal'], ...MACROS].map(([k, l]) => `<label>${l}<input name="${k}${i}" type="number" inputmode="decimal" min="0" step="any" value="${r1(it.per[k])}" required></label>`).join('')}</div></fieldset>`).join('')}
      <button class="btn primary wide">Save to ${a.meal}</button></form>`;
  } else {
    body = `<section class="card">${aiAvailable()
        ? `<button class="btn primary wide" data-action="analyze" ${a.aiBusy ? 'disabled' : ''}>${a.aiBusy ? 'Analyzing…' : 'Analyze photo'}</button>`
        : '<p><b>AI analysis is unavailable.</b> <span class="muted">Choose what you ate below.</span></p>'}
      ${a.aiError ? `<p class="error" role="alert">${esc(a.aiError)}</p>` : ''}
      <button class="btn wide" data-action="set-tab" data-tab="manual">Enter manually instead</button></section>
      ${searchPanel()}`;
  }
  return `<figure class="preview"><img src="${a.photo}" alt="Your selected meal"><button data-action="remove-photo">Remove</button></figure>${pickers}${body}`;
}

function manualPanel() {
  return `<form class="card" data-form="manual">
    <label>Food name<input name="name" maxlength="80" required placeholder="e.g. Homemade khichdi"></label>
    <div class="fields">${[['cal', 'Calories (kcal)', true], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fats (g)']].map(([k, l, req]) =>
      `<label>${l}<input name="${k}" type="number" inputmode="decimal" min="0" max="10000" step="any" ${req ? 'required' : 'placeholder="0"'}></label>`).join('')}</div>
    <button class="btn primary wide">Save meal</button></form>`;
}

/* ---------- portion / edit sheet ---------- */
let draft = null;
function openSheet(meal, isNew) {
  draft = { ...meal, per: { ...meal.per }, isNew };
  const unit = draft.unit || 'serving';
  sheet.innerHTML = `<form data-form="meal">
    <header><h2>${isNew ? 'Add portion' : 'Edit meal'}</h2><button type="button" data-action="close" aria-label="Close">×</button></header>
    <label>Food name<input name="name" value="${esc(draft.name)}" maxlength="80" required></label>
    <div class="fields">
      <label>Amount<input name="amount" type="number" inputmode="decimal" min="0.05" step="any" required value="${unit === 'g' ? r1(draft.qty * draft.grams) : draft.qty}"></label>
      <label>Unit<select name="unit"><option value="serving" ${unit === 'serving' ? 'selected' : ''}>${esc(draft.serving)}</option>
        ${draft.grams ? `<option value="g" ${unit === 'g' ? 'selected' : ''}>grams</option>` : ''}</select></label>
      <label>Meal<select name="category">${MEALS.map(m => `<option ${m === draft.category ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <label>Date<input name="date" type="date" value="${draft.date}" max="${dateKey()}" required></label></div>
    <div class="preview-n" id="nutri" aria-live="polite"></div>
    <details><summary>Edit nutrition per ${esc(draft.serving)}</summary><div class="fields">
      ${[['cal', 'Calories'], ...MACROS].map(([k, l]) => `<label>${l}<input name="${k}" type="number" inputmode="decimal" min="0" step="any" value="${r1(draft.per[k])}" required></label>`).join('')}</div></details>
    <button class="btn primary wide">${isNew ? `Add` : 'Save changes'}</button>
    ${isNew ? '' : '<button type="button" class="btn danger wide" data-action="delete">Delete meal</button>'}</form>`;
  preview();
  sheet.showModal();
}

function readSheet() {
  const f = $('form', sheet).elements;
  const unit = f.unit.value, amount = num(f.amount.value);
  return {
    name: f.name.value.trim(), unit, qty: unit === 'g' ? amount / draft.grams : amount,
    category: f.category.value, date: f.date.value,
    // Keep full precision unless the user actually changed a nutrient field.
    per: Object.fromEntries(KEYS.map(k => [k, f[k].value === f[k].defaultValue ? draft.per[k] : num(f[k].value)])),
  };
}
function preview() {
  const t = mealTotals(readSheet());
  $('#nutri', sheet).innerHTML = `<b>${r(t.cal)}<small> kcal</small></b>${MACROS.map(([k, l]) => `<span>${l}<b>${r1(t[k])} g</b></span>`).join('')}`;
}

function confirmSheet(title, text, label, onYes) {
  sheet.innerHTML = `<div><h2>${title}</h2><p>${text}</p><button class="btn danger wide" data-yes>${label}</button><button class="btn wide" data-action="close">Cancel</button></div>`;
  $('[data-yes]', sheet).onclick = async () => { sheet.close(); await run(onYes); };
  if (!sheet.open) sheet.showModal();
}

// Empty the sheet once closed so old fields don't linger in the page.
sheet.addEventListener('close', () => { if (!sheet.open) { sheet.innerHTML = ''; draft = null; } });

/* ---------- actions ---------- */
const record = fields => ({ id: db.newId(), createdAt: Date.now(), date: state.add.date, category: state.add.meal, unit: 'serving', qty: 1, serving: 'portion', grams: 0, ...fields });

function startAdd(date = dateKey(), meal = guessMeal(), tab = 'search') {
  Object.assign(state.add, { date, meal, tab, query: '', photo: null, ai: null, aiError: '' });
  if (location.hash === '#add') render(); else location.hash = 'add';
}

function afterAdd(msg) {
  Object.assign(state.add, { query: '', photo: null, ai: null, aiError: '' });
  toast(msg);
  state.diaryDate = state.add.date;
  location.hash = state.add.date === dateKey() ? 'home' : 'diary';
}

const actions = {
  'quick-add': () => startAdd(),
  'add-to': el => startAdd(el.dataset.date, el.dataset.meal),
  'set-meal': el => { state.add.meal = el.dataset.meal; $$('[data-action="set-meal"]').forEach(b => b.setAttribute('aria-pressed', b === el)); if (state.add.ai) $('[data-form="ai"] .primary').textContent = `Save to ${state.add.meal}`; },
  'set-tab': el => { state.add.tab = el.dataset.tab; if (el.dataset.tab === 'manual') state.add.ai = null; render(); },
  group: el => { state.add.group = el.dataset.group; render(); },
  'pick-food': el => {
    const f = FOODS.find(x => x.id === el.dataset.id);
    openSheet(record({ name: f.name, per: f.per, serving: f.serving, grams: f.grams, photo: state.add.photo }), true);
  },
  edit: async el => { const m = await db.getMeal(el.dataset.id); if (m) openSheet(m, false); },
  close: () => sheet.close(),
  delete: () => {
    const { id, name } = draft;
    confirmSheet('Delete meal?', `“${esc(name)}” will be removed.`, 'Delete', async () => { await db.deleteMeal(id); toast('Meal deleted'); await render(); });
  },
  'remove-photo': () => { Object.assign(state.add, { photo: null, ai: null, aiError: '' }); render(); },
  analyze: async () => {
    const a = state.add, photo = a.photo;
    a.aiBusy = true; a.aiError = ''; render();
    try { const items = await analyzeImage(photo); if (a.photo === photo) a.ai = items; }
    catch (e) { a.aiError = `${e.message} You can pick the food manually.`; }
    a.aiBusy = false;
    if (location.hash === '#add') render();
  },
  'diary-date': el => { state.diaryDate = addDays(state.diaryDate, +el.dataset.step); render(); },
  month: el => {
    const [y, m] = state.month.split('-').map(Number);
    state.month = dateKey(new Date(y, m - 1 + +el.dataset.step, 1)).slice(0, 7);
    state.historyDay = state.month === dateKey().slice(0, 7) ? dateKey() : `${state.month}-01`;
    render();
  },
  'pick-day': el => { state.historyDay = el.dataset.date; render(); },
  'open-diary': el => { state.diaryDate = el.dataset.date; location.hash = 'diary'; },
  theme: el => { applyTheme(el.dataset.theme); render(); },
  export: async () => {
    const name = `nutrisnap-${dateKey()}.json`;
    const json = JSON.stringify(await db.exportData(), null, 2);
    // Embedded previews block downloads, so offer the backup as text to copy instead.
    if (window.self !== window.top) {
      sheet.innerHTML = `<div><h2>Your backup</h2><p>This preview can't save files. Copy the text and keep it in a .json file.</p>
        <textarea readonly rows="10" aria-label="Backup JSON">${esc(json)}</textarea><button class="btn primary wide" data-copy>Copy</button><button class="btn wide" data-action="close">Close</button></div>`;
      $('[data-copy]', sheet).onclick = async () => {
        try { await navigator.clipboard.writeText(json); toast('Copied'); } catch { $('textarea', sheet).select(); }
      };
      return sheet.showModal();
    }
    const file = new File([json], name, { type: 'application/json' });
    // Phones get the share sheet (Save to Files); desktops get a download.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    toast('Backup exported');
  },
  clear: () => confirmSheet('Clear all data?', 'This permanently deletes every meal and your targets from this device. It cannot be undone.', 'Delete everything', async () => {
    await db.clearAll(); applyTheme('system'); toast('All data cleared'); await render();
  }),
};

const forms = {
  async goals(f) {
    await db.setGoals(Object.fromEntries(KEYS.map(k => [k, num(f.elements[k].value)])));
    toast('Targets saved');
  },
  async manual(f) {
    const name = f.elements.name.value.trim();
    if (!name) return toast('Enter a food name');
    await db.putMeal(record({ name, photo: state.add.photo, per: Object.fromEntries(KEYS.map(k => [k, num(f.elements[k].value)])) }));
    afterAdd(`Added ${name}`);
  },
  async meal() {
    const data = readSheet();
    if (!data.name || !data.qty || !isKey(data.date) || data.date > dateKey()) return toast('Check the name, amount and date');
    const { isNew, ...meal } = draft;
    await db.putMeal({ ...meal, ...data });
    sheet.close();
    if (isNew) { state.add.date = data.date; afterAdd(`Added ${data.name}`); }
    else { toast('Saved'); await render(); }
  },
  async ai(f) {
    const v = n => f.elements[n];
    const picked = state.add.ai.map((_, i) => i).filter(i => v(`use${i}`).checked);
    if (!picked.length) return toast('Select at least one food');
    for (const i of picked) {
      const grams = num(v(`grams${i}`).value);
      await db.putMeal(record({ name: v(`name${i}`).value.trim(), photo: state.add.photo, unit: 'g', grams, serving: `${r1(grams)} g portion`,
        per: Object.fromEntries(KEYS.map(k => [k, num(v(`${k}${i}`).value)])) }));
    }
    afterAdd(`Added ${picked.length} item${picked.length > 1 ? 's' : ''}`);
  },
};

const changes = {
  'diary-date': el => { if (isKey(el.value) && el.value <= dateKey()) { state.diaryDate = el.value; render(); } },
  photo: async el => {
    const file = el.files[0];
    if (!file) return;
    try {
      Object.assign(state.add, { photo: await shrink(file), ai: null, aiError: '' });
      render();
    } catch { toast("Couldn't read that image. Try a JPEG or PNG."); }
  },
  import: async el => {
    try {
      const file = el.files[0];
      if (!file) return;
      let data;
      try { data = JSON.parse(await file.text()); } catch { throw new Error('That file is not valid JSON.'); }
      const n = await db.importData(data);
      await render();
      toast(`Imported ${n} meal${n === 1 ? '' : 's'}`);
    } catch (e) { toast(e.message); }
  },
};

// Downscale so photos stay small in storage and uploads.
async function shrink(file, max = 800) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: r(img.width * k), height: r(img.height * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.75);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- theme ---------- */
function readTheme() { try { return localStorage.getItem('ns-theme') || 'light'; } catch { return 'light'; } }
function applyTheme(t) {
  try { localStorage.setItem('ns-theme', t); } catch { /* private mode: theme lasts for this visit */ }
  if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('meta[name="theme-color"]').content = dark ? '#0d1210' : '#f5f7f5';
}

/* ---------- router & events ---------- */
async function run(fn) {
  try { await fn(); }
  catch (e) { console.error(e); toast('Something went wrong. Your browser may be blocking storage.'); }
}

let renderId = 0, lastRoute = '';
async function render() {
  const route = screens[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
  const id = ++renderId;
  await run(async () => {
    const html = await screens[route]();
    if (id !== renderId) return;
    view.innerHTML = html;
    view.className = route === lastRoute ? '' : 'enter';
    if (route !== lastRoute) scrollTo(0, 0);
    lastRoute = route;
    $$('nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === route));
  });
}

document.addEventListener('click', e => {
  // Tapping "Add Food" in the nav always starts a fresh entry for today.
  if (e.target.closest('nav a.add')) { e.preventDefault(); return startAdd(); }
  if (e.target === sheet) return sheet.close();
  const el = e.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) run(() => actions[el.dataset.action](el));
});
document.addEventListener('submit', e => {
  const name = e.target.dataset.form;
  if (!name) return;
  e.preventDefault();
  const button = e.submitter;
  if (button) button.disabled = true; // prevents double-saving on a double tap
  run(() => forms[name](e.target)).finally(() => { if (button) button.disabled = false; });
});
document.addEventListener('change', e => {
  const name = e.target.dataset.change;
  if (name) return void run(() => changes[name](e.target));
  if (e.target.name === 'unit' && sheet.contains(e.target)) {
    const input = $('[name="amount"]', sheet);
    input.value = e.target.value === 'g' ? r1(input.value * draft.grams) : Math.round(input.value / draft.grams * 100) / 100;
    preview();
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { state.add.query = e.target.value; $('#results').innerHTML = foodList(); }
  if (sheet.contains(e.target) && e.target.name !== 'unit' && draft) preview();
  const i = e.target.dataset.scale;
  if (i !== undefined && num(e.target.value)) { // AI review: rescale nutrients when grams change
    const item = state.add.ai[i], k = num(e.target.value) / item.grams;
    for (const key of KEYS) e.target.form.elements[`${key}${i}`].value = r1(item.per[key] * k);
  }
});

const online = () => { $('#offline').hidden = navigator.onLine; };
addEventListener('online', () => { online(); if (location.hash === '#add' && state.add.tab === 'photo') render(); });
addEventListener('offline', () => { online(); if (location.hash === '#add' && state.add.tab === 'photo') render(); });
addEventListener('hashchange', render);

// If the app stays open past midnight, move "today" forward.
let today = dateKey();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || dateKey() === today) return;
  today = dateKey();
  Object.assign(state, { diaryDate: today, historyDay: today, month: today.slice(0, 7) });
  state.add.date = today;
  sheet.close(); render();
});

applyTheme(readTheme());
online();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
