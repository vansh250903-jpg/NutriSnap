// Pure calculations and date helpers (no DOM, no storage).
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
export const DEFAULT_GOALS = { cal: 2000, p: 100, c: 250, f: 65 };
export const KEYS = ['cal', 'p', 'c', 'f'];

export const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };

export function mealTotals(m) {
  const k = num(m.qty);
  return Object.fromEntries(KEYS.map(key => [key, num(m.per[key]) * k]));
}
export function sumMeals(meals) {
  const t = { cal: 0, p: 0, c: 0, f: 0 };
  for (const m of meals) { const x = mealTotals(m); for (const k of KEYS) t[k] += x[k]; }
  return t;
}

// Dates are local-time "YYYY-MM-DD" keys (never UTC, so late-night meals stay on the right day).
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export function addDays(key, n) { const d = parseKey(key); d.setDate(d.getDate() + n); return dateKey(d); }
export const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && dateKey(parseKey(k)) === k;

export function guessMeal(d = new Date()) {
  const h = d.getHours();
  return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h >= 19 && h < 23 ? 'Dinner' : 'Snacks';
}
