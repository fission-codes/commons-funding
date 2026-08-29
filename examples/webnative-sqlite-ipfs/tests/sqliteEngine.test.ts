import { describe, it, expect, beforeEach } from 'vitest';
import {
  createDatabase,
  executeQuery,
  exportDatabase,
  getDatabaseSchemas,
  seedDefaultDatabase
} from '../src/lib/sqliteEngine';
import { Database } from 'sql.js';

describe('SQLite WASM Engine', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createDatabase();
  });

  it('should initialize an empty database successfully', () => {
    expect(db).toBeDefined();
    const schemas = getDatabaseSchemas(db);
    expect(schemas).toEqual([]);
  });

  it('should execute DDL statements to create tables', () => {
    const res = executeQuery(
      db,
      `CREATE TABLE test_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE
      );`
    );

    expect(res.error).toBeUndefined();
    const schemas = getDatabaseSchemas(db);
    expect(schemas.length).toBe(1);
    expect(schemas[0].name).toBe('test_users');
    expect(schemas[0].columns.length).toBe(3);

    const pkCol = schemas[0].columns.find((c) => c.pk === 1);
    expect(pkCol).toBeDefined();
    expect(pkCol?.name).toBe('id');
  });

  it('should execute INSERT and SELECT queries correctly', () => {
    executeQuery(
      db,
      `CREATE TABLE items (id INTEGER PRIMARY KEY, title TEXT, price REAL);`
    );

    executeQuery(db, `INSERT INTO items (id, title, price) VALUES (1, 'Decentralized Hard Drive', 99.50);`);
    executeQuery(db, `INSERT INTO items (id, title, price) VALUES (2, 'Fission Node', 250.00);`);

    const selectRes = executeQuery(db, `SELECT * FROM items ORDER BY id ASC;`);
    expect(selectRes.error).toBeUndefined();
    expect(selectRes.columns).toEqual(['id', 'title', 'price']);
    expect(selectRes.values.length).toBe(2);
    expect(selectRes.values[0]).toEqual([1, 'Decentralized Hard Drive', 99.5]);
    expect(selectRes.values[1]).toEqual([2, 'Fission Node', 250]);
  });

  it('should handle SQL syntax errors gracefully without throwing exceptions', () => {
    const res = executeQuery(db, `SELECT * FROM non_existent_table;`);
    expect(res.error).toBeDefined();
    expect(res.error).toContain('no such table: non_existent_table');
  });

  it('should export database to Uint8Array and rehydrate in a new instance with identical state', async () => {
    executeQuery(
      db,
      `CREATE TABLE ipfs_records (
        cid TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        size_bytes INTEGER NOT NULL
      );`
    );

    executeQuery(
      db,
      `INSERT INTO ipfs_records VALUES
        ('bafybeig1', 'manifest.json', 1024),
        ('bafybeig2', 'data.sqlite', 65536);`
    );

    const exportedBytes = exportDatabase(db);
    expect(exportedBytes).toBeInstanceOf(Uint8Array);
    expect(exportedBytes.byteLength).toBeGreaterThan(0);

    // Rehydrate into a new SQLite instance
    const restoredDb = await createDatabase(exportedBytes);
    const restoredSchemas = getDatabaseSchemas(restoredDb);

    expect(restoredSchemas.length).toBe(1);
    expect(restoredSchemas[0].name).toBe('ipfs_records');
    expect(restoredSchemas[0].rowCount).toBe(2);

    const queryRes = executeQuery(restoredDb, `SELECT * FROM ipfs_records ORDER BY filename ASC;`);
    expect(queryRes.values.length).toBe(2);
    expect(queryRes.values[0][1]).toBe('data.sqlite');
    expect(queryRes.values[1][1]).toBe('manifest.json');
  });

  it('should seed default demo database with initial schemas and rows', () => {
    seedDefaultDatabase(db);
    const schemas = getDatabaseSchemas(db);

    const tableNames = schemas.map((s) => s.name);
    expect(tableNames).toContain('notes');
    expect(tableNames).toContain('ipfs_sync_events');
    expect(tableNames).toContain('key_value_vault');

    const notesRes = executeQuery(db, `SELECT count(*) FROM notes;`);
    expect(notesRes.values[0][0]).toBeGreaterThan(0);
  });
});
