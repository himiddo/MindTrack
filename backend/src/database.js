const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const inMemory = process.env.DB_PATH === ':memory:';
const dbFilePath = inMemory
  ? null
  : path.join(__dirname, '..', 'data', 'mindtrack.db');

if (dbFilePath) {
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

let _db = null;

async function getDb() {
  // reuse the same instance so memory test databases aren't reset between requests
  if (_db) return _db;

  const SQL = await initSqlJs();

  let rawDb;
  if (dbFilePath && fs.existsSync(dbFilePath)) {
    rawDb = new SQL.Database(fs.readFileSync(dbFilePath));
  } else {
    rawDb = new SQL.Database();
  }

  rawDb.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS mood_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      mood_rating INTEGER NOT NULL,
      stress_level INTEGER NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      notes TEXT DEFAULT '',
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  function persist() {
    if (dbFilePath) {
      const data = rawDb.export();
      fs.writeFileSync(dbFilePath, Buffer.from(data));
    }
  }

  _db = {
    prepare: (sql) => ({
      get: (...args) => {
        const stmt = rawDb.prepare(sql);
        stmt.bind(args.flat());
        const result = stmt.step() ? stmt.getAsObject() : undefined;
        stmt.free();
        return result;
      },
      all: (...args) => {
        const stmt = rawDb.prepare(sql);
        stmt.bind(args.flat());
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
      run: (...args) => {
        rawDb.run(sql, args.flat());
        const changes = rawDb.getRowsModified();
        // rawDb.run() doesn't return the inserted row id so have to query it separately
        const idStmt = rawDb.prepare('SELECT last_insert_rowid() AS lid');
        idStmt.step();
        const lastId = idStmt.getAsObject().lid;
        idStmt.free();
        persist();
        return { lastInsertRowid: lastId, changes };
      },
    }),
    exec: (sql) => rawDb.run(sql),
  };

  return _db;
}

module.exports = getDb;
