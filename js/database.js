
/* =========================================
   MIDNIGHT AURORA OS
   LOCAL DATABASE ENGINE
   IndexedDB Version 1
========================================= */

const DB_NAME = "MidnightAuroraOS";
const DB_VERSION = 1;

const STORES = {
  settings: "id",
  exams: "id",
  subjects: "id",
  chapters: "id",
  topics: "id",
  studySessions: "id",
  revisionRecords: "id",
  mockTests: "id",
  tasks: "id",
  habits: "id",
  habitLogs: "id",
  exercises: "id",
  workouts: "id",
  goals: "id",
  notes: "id",
  dailyReviews: "id"
};

class AuroraDatabase {
  constructor() {
    this.db = null;
  }

  async open() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        for (const [name, keyPath] of Object.entries(STORES)) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath });
          }
        }
      };

      request.onsuccess = () => {
        this.db = request.result;

        this.db.onversionchange = () => {
          this.db.close();
          this.db = null;
        };

        resolve(this.db);
      };

      request.onerror = () => {
        reject(request.error);
      };

      request.onblocked = () => {
        console.warn("Database upgrade is blocked.");
      };
    });
  }

  async transaction(storeName, mode, operation) {
    const db = await this.open();

    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`Unknown database store: ${storeName}`);
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);

      let result;
      let operationError = null;

      try {
        const request = operation(store);

        request.onsuccess = () => {
          result = request.result;
        };

        request.onerror = () => {
          operationError = request.error;
          tx.abort();
        };
      } catch (error) {
        operationError = error;
        tx.abort();
      }

      tx.oncomplete = () => resolve(result);

      tx.onerror = () => {
        reject(operationError || tx.error);
      };

      tx.onabort = () => {
        reject(operationError || tx.error || new Error("Transaction aborted"));
      };
    });
  }

  async add(store, data) {
    return this.transaction(store, "readwrite", s => s.add(data));
  }

  async put(store, data) {
    return this.transaction(store, "readwrite", s => s.put(data));
  }

  async get(store, id) {
    return this.transaction(store, "readonly", s => s.get(id));
  }

  async getAll(store) {
    return this.transaction(store, "readonly", s => s.getAll());
  }

  async delete(store, id) {
    return this.transaction(store, "readwrite", s => s.delete(id));
  }

  async clear(store) {
    return this.transaction(store, "readwrite", s => s.clear());
  }

  async count(store) {
    return this.transaction(store, "readonly", s => s.count());
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

const AuroraDB = new AuroraDatabase();

export { AuroraDB, AuroraDatabase, STORES };
