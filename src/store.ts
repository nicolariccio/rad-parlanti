// Schede e audio salvati sul dispositivo con IndexedDB.
import type { Scheda } from './review';

const TABELLA = 'schede';
let db: Promise<IDBDatabase> | undefined;

function apri(): Promise<IDBDatabase> {
  return (db ??= new Promise((ok, errore) => {
    const r = indexedDB.open('detto', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABELLA, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => errore(r.error);
  }));
}

async function esegui<T>(modo: IDBTransactionMode, azione: (t: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await apri()).transaction(TABELLA, modo);
  const richiesta = azione(tx.objectStore(TABELLA));
  return new Promise((ok, errore) => {
    tx.oncomplete = () => ok(richiesta.result);
    tx.onabort = () => errore(tx.error);
  });
}

export const tutte = () => esegui<Scheda[]>('readonly', (t) => t.getAll());
export const salva = (s: Scheda) => esegui('readwrite', (t) => t.put(s));
export const elimina = (id: string) => esegui('readwrite', (t) => t.delete(id));
