import { describe, it, expect } from 'vitest';
import { createDatabase, executeQuery, exportDatabase } from '../src/lib/sqliteEngine';
import { saveDatabaseToWNFS, calculateDataCid } from '../src/lib/webnativeStorage';

describe('End-to-End Integration: SQLite + IPFS Persistence Lifecycle', () => {
  it('should support full lifecycle: schema creation -> record mutation -> binary export -> CID generation -> rehydration -> integrity verification', async () => {
    // Step 1: Create active SQLite DB instance in WebAssembly
    const db1 = await createDatabase();

    // Step 2: Create relational tables with constraints and foreign keys
    executeQuery(
      db1,
      `CREATE TABLE authors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        did TEXT UNIQUE NOT NULL
      );

      CREATE TABLE publications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        author_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        ipfs_cid TEXT NOT NULL,
        FOREIGN KEY (author_id) REFERENCES authors(id)
      );`
    );

    // Step 3: Insert dataset
    executeQuery(
      db1,
      `INSERT INTO authors (name, did) VALUES
        ('Alice Fission', 'did:key:z6MkuAlice'),
        ('Bob WNFS', 'did:key:z6MkuBob');

      INSERT INTO publications (author_id, title, ipfs_cid) VALUES
        (1, 'Interplanetary Relational Databases', 'bafybeigpaper1'),
        (1, 'WNFS Versioning Strategies', 'bafybeigpaper2'),
        (2, 'Decentralized Identity Authentication', 'bafybeigpaper3');`
    );

    // Step 4: Perform relational join query
    const joinResult = executeQuery(
      db1,
      `SELECT a.name, p.title, p.ipfs_cid
       FROM publications p
       JOIN authors a ON p.author_id = a.id
       ORDER BY p.id ASC;`
    );

    expect(joinResult.error).toBeUndefined();
    expect(joinResult.values.length).toBe(3);
    expect(joinResult.values[0][0]).toBe('Alice Fission');
    expect(joinResult.values[0][1]).toBe('Interplanetary Relational Databases');

    // Step 5: Export SQLite database to binary bytes
    const dbBytes = exportDatabase(db1);
    expect(dbBytes.byteLength).toBeGreaterThan(0);

    // Step 6: Compute IPFS CID and persist snapshot
    const ipfsCid = await calculateDataCid(dbBytes);
    const snapshot = await saveDatabaseToWNFS(
      null,
      'publications_store',
      dbBytes,
      'public',
      {
        recordCount: 5,
        tableNames: ['authors', 'publications'],
        description: 'E2E test snapshot'
      }
    );

    expect(snapshot.cid).toBe(ipfsCid);

    // Step 7: Simulate fresh client loading database bytes from IPFS/WNFS
    const db2 = await createDatabase(dbBytes);

    // Step 8: Verify all records, constraints, and joins match on restored instance
    const restoredJoinResult = executeQuery(
      db2,
      `SELECT a.name, p.title, p.ipfs_cid
       FROM publications p
       JOIN authors a ON p.author_id = a.id
       ORDER BY p.id ASC;`
    );

    expect(restoredJoinResult.error).toBeUndefined();
    expect(restoredJoinResult.values).toEqual(joinResult.values);

    // Step 9: Verify new mutations on restored database work properly
    executeQuery(
      db2,
      `INSERT INTO publications (author_id, title, ipfs_cid) VALUES
        (2, 'Zero-Knowledge Relational Proofs', 'bafybeigpaper4');`
    );

    const countRes = executeQuery(db2, `SELECT count(*) FROM publications;`);
    expect(countRes.values[0][0]).toBe(4);
  });
});
