import { openDB } from 'idb';

const DB_NAME = 'rls-devis-db';
const DB_VERSION = 1;
const QUOTES = 'quotes';
const SETTINGS = 'settings';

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
