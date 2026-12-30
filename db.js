// IndexedDB persistence: "meals" (indexed by date) and "kv" (goals, theme).
import { MEALS, DEFAULT_GOALS, KEYS, num, isKey } from './nutrition.js';

let dbPromise;
function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('nutrisnap', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('meals', { keyPath: 'id' }).createIndex('date', 'date');
      req.result.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

// Runs fn inside a transaction and resolves only once it has committed.
async function tx(stores, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    const req = fn(t);
    t.oncomplete = () => resolve(req?.result);
    t.onerror = t.onabort = () => reject(t.error);
  });
}

export const putMeal = m => tx('meals', 'readwrite', t => t.objectStore('meals').put(m));
export const deleteMeal = id => tx('meals', 'readwrite', t => t.objectStore('meals').delete(id));
export const getMeal = id => tx('meals', 'readonly', t => t.objectStore('meals').get(id));
export const allMeals = () => tx('meals', 'readonly', t => t.objectStore('meals').getAll());
export const mealsOn = date => tx('meals', 'readonly', t => t.objectStore('meals').index('date').getAll(date))
  .then(list => list.sort((a, b) => a.createdAt - b.createdAt));
export const mealsBetween = (from, to) =>
  tx('meals', 'readonly', t => t.objectStore('meals').index('date').getAll(IDBKeyRange.bound(from, to)));

export const getGoals = async () => ({ ...DEFAULT_GOALS, ...await tx('kv', 'readonly', t => t.objectStore('kv').get('goals')) });
export const setGoals = g => tx('kv', 'readwrite', t => t.objectStore('kv').put(g, 'goals'));
export const clearAll = () => tx(['meals', 'kv'], 'readwrite', t => { t.objectStore('meals').clear(); t.objectStore('kv').clear(); });

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export async function exportData() {
  return { app: 'NutriSnap', version: 1, exportedAt: new Date().toISOString(), goals: await getGoals(), meals: await allMeals() };
}

// Validates a backup, then merges it in (same id = overwrite). Invalid records are skipped.
export async function importData(data) {
  if (data?.app !== 'NutriSnap' || !Array.isArray(data.meals)) throw new Error('This is not a NutriSnap backup file.');
  const good = data.meals.filter(m => m && typeof m.id === 'string' && typeof m.name === 'string' &&
    isKey(m.date) && MEALS.includes(m.category) && m.per && num(m.qty));
  await tx(['meals', 'kv'], 'readwrite', t => {
    for (const m of good) t.objectStore('meals').put(m);
    if (data.goals && KEYS.every(k => num(data.goals[k]))) t.objectStore('kv').put(data.goals, 'goals');
  });
  return good.length;
}
