import { describe, it, expect } from 'vitest';
import {
  calculateDataCid,
  saveDatabaseToWNFS,
  loadDatabaseFromWNFS,
  getSnapshotsList
} from '../src/lib/webnativeStorage';

describe('Webnative Storage & CID Persistence Layer', () => {
  it('should compute deterministic CID-like multihashes for byte payloads', async () => {
    const data = new TextEncoder().encode('SQLite binary database payload');
    const cid1 = await calculateDataCid(data);
    const cid2 = await calculateDataCid(data);

    expect(cid1).toBeDefined();
    expect(cid1.startsWith('bafybeig')).toBe(true);
    expect(cid1).toBe(cid2);
  });

  it('should generate snapshot records with metadata when persisting to WNFS', async () => {
    const testData = new Uint8Array([0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0x00]);
    const dbName = 'test_vault';

    const snapshot = await saveDatabaseToWNFS(
      null, // offline / local fallback mode
      dbName,
      testData,
      'public',
      {
        recordCount: 15,
        tableNames: ['users', 'wallets', 'tokens'],
        description: 'Test Public Snapshot'
      }
    );

    expect(snapshot.id).toBeDefined();
    expect(snapshot.name).toBe(dbName);
    expect(snapshot.partition).toBe('public');
    expect(snapshot.sizeBytes).toBe(testData.byteLength);
    expect(snapshot.recordCount).toBe(15);
    expect(snapshot.tableNames).toEqual(['users', 'wallets', 'tokens']);
    expect(snapshot.cid).toBeDefined();
  });

  it('should support private encrypted partition routing', async () => {
    const testData = new Uint8Array([1, 2, 3, 4, 5]);
    const snapshot = await saveDatabaseToWNFS(
      null,
      'private_db',
      testData,
      'private',
      {
        recordCount: 2,
        tableNames: ['secrets'],
        description: 'Encrypted WNFS test'
      }
    );

    expect(snapshot.partition).toBe('private');
    expect(snapshot.name).toBe('private_db');
  });
});
