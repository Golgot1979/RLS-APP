import { openDB } from 'idb';

const DB_NAME = 'rls-devis-db';
const DB_VERSION = 1;
const QUOTES = 'quotes';
const SETTINGS = 'settings';

const COUNTER_KEY = 'quoteCounter';

let dbPromise = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(QUOTES)) {
          const store = db.createObjectStore(QUOTES, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt');
          store.createIndex('clientName', 'client.name');
        }
        if (!db.objectStoreNames.contains(SETTINGS)) {
          db.createObjectStore(SETTINGS, { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveQuote(quote) {
  const db = await getDB();
  await db.put(QUOTES, quote);
  return quote;
}

export async function getQuote(id) {
  const db = await getDB();
  return db.get(QUOTES, id);
}

export async function deleteQuote(id) {
  const db = await getDB();
  await db.delete(QUOTES, id);
}

export async function listQuotes() {
  const db = await getDB();
  const all = await db.getAll(QUOTES);
  return all.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function getSetting(key, fallback = null) {
  const db = await getDB();
  const row = await db.get(SETTINGS, key);
  return row ? row.value : fallback;
}

export async function setSetting(key, value) {
  const db = await getDB();
  await db.put(SETTINGS, { key, value });
}

// Sequential quote numbering: DEV-YYYY-#### (padded to 4 digits, resets each year)
export async function getNextQuoteNumber() {
  const year = new Date().getFullYear();
  const state = (await getSetting(COUNTER_KEY)) || { year, seq: 0 };
  const nextSeq = state.year === year ? state.seq + 1 : 1;
  const nextState = { year, seq: nextSeq };
  await setSetting(COUNTER_KEY, nextState);
  return `DEV-${year}-${String(nextSeq).padStart(4, '0')}`;
}

// Export everything (quotes + settings) for backup / transfer between devices.
export async function exportAll() {
  const [quotes, company, counter] = await Promise.all([
    listQuotes(),
    getSetting('company'),
    getSetting(COUNTER_KEY),
  ]);
  return {
    version: 1,
    app: 'rls-facility-devis',
    exportedAt: new Date().toISOString(),
    company,
    counter,
    quotes,
  };
}

// Import a previously exported JSON. mode='merge' keeps existing devis and adds new ones;
// 'replace' wipes everything first. Returns count of imported quotes.
export async function importAll(data, { mode = 'merge' } = {}) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.quotes)) {
    throw new Error('Fichier invalide (structure non reconnue).');
  }
  const db = await getDB();
  if (mode === 'replace') {
    const tx = db.transaction(QUOTES, 'readwrite');
    await tx.store.clear();
    await tx.done;
  }
  for (const q of data.quotes) {
    if (!q || !q.id) continue;
    await db.put(QUOTES, q);
  }
  if (data.company) await setSetting('company', data.company);
  if (data.counter && typeof data.counter === 'object') {
    // Only overwrite counter if imported one is more advanced (avoid regressions)
    const current = await getSetting(COUNTER_KEY);
    const currentYear = current?.year || 0;
    const currentSeq = current?.seq || 0;
    if (
      !current ||
      data.counter.year > currentYear ||
      (data.counter.year === currentYear && data.counter.seq > currentSeq)
    ) {
      await setSetting(COUNTER_KEY, data.counter);
    }
  }
  return { count: data.quotes.length };
}
