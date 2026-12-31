/*
 * Storage adapter. api.js only talks to this small interface:
 *   get(col, id) -> object | null
 *   set(col, id, data)          (whole document)
 *   list(col, where?)  -> array of objects (where = {field: value})
 *   del(col, id)
 * Two implementations:
 *   ClaudeStore - the Claude preview's shared database (real data, every device)
 *   LocalStore  - this browser only (fallback when no database is available)
 * The developer replaces this file with calls to the AC backend.
 */
(function () {
  const COLS = ['members', 'players', 'referrals', 'ledger', 'tickets', 'devices', 'meta', 'entries', 'wishes', 'votes'];
  const P = 'cny_'; // collection prefix

  class ClaudeStore {
    constructor(db) { this.db = db; this.kind = 'shared database'; }
    async get(col, id) {
      const s = await this.db.doc(P + col + '/' + id).get();
      return s.exists ? JSON.parse(JSON.stringify(s.data())) : null;  // deep copy: snapshots are frozen
    }
    async set(col, id, data) { await this.db.doc(P + col + '/' + id).set(data); }
    async del(col, id) { await this.db.doc(P + col + '/' + id).delete(); }
    async list(col, where) {
      let q = this.db.collection(P + col);
      for (const k in (where || {})) q = q.where(k, '==', where[k]);
      const s = await q.get();
      return s.docs.map(d => JSON.parse(JSON.stringify(d.data())));
    }
  }

  class LocalStore {
    constructor() { this.kind = 'this browser only'; this.mem = {}; }
    _all(col) {
      try { return JSON.parse(localStorage.getItem(P + col) || '{}'); }
      catch (e) { return this.mem[col] || {}; }
    }
    _save(col, o) {
      this.mem[col] = o;
      try { localStorage.setItem(P + col, JSON.stringify(o)); } catch (e) {}
    }
    async get(col, id) { const o = this._all(col)[id]; return o ? JSON.parse(JSON.stringify(o)) : null; }
    async set(col, id, data) { const o = this._all(col); o[id] = data; this._save(col, o); }
    async del(col, id) { const o = this._all(col); delete o[id]; this._save(col, o); }
    async list(col, where) {
      return Object.values(this._all(col)).filter(d =>
        Object.keys(where || {}).every(k => d[k] === where[k])).map(d => JSON.parse(JSON.stringify(d)));
    }
  }

  async function makeStore() {
    try {
      if (window.claude && window.claude.use) {
        const db = await Promise.race([
          window.claude.use('db'),
          new Promise(r => setTimeout(() => r(null), 8000))
        ]);
        if (db) return new ClaudeStore(db);
      }
    } catch (e) {}
    return new LocalStore();
  }

  window.CNYStore = { makeStore, COLS };
})();
