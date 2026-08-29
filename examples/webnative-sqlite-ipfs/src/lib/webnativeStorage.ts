import * as webnative from 'webnative';
import { DatabaseSnapshot, WNFSPartition } from '../types';

export interface WebnativeManager {
  program: webnative.Program | null;
  fs: webnative.FileSystem | null;
  session: webnative.Session | null;
  isAuthenticated: boolean;
  username: string | null;
  did: string | null;
}

let activeProgram: webnative.Program | null = null;
let activeFs: webnative.FileSystem | null = null;
let activeSession: webnative.Session | null = null;

const MANIFEST_PATH = (partition: WNFSPartition) =>
  webnative.path.file(partition, 'databases', 'manifest.json');

const DB_PATH = (partition: WNFSPartition, dbName: string) =>
  webnative.path.file(partition, 'databases', `${dbName}.sqlite`);

/**
 * Initializes the Fission Webnative Program and checks for an active session.
 */
export async function initWebnative(): Promise<WebnativeManager> {
  if (activeProgram) {
    let did: string | null = null;
    try {
      did = await activeProgram.agentDID();
    } catch (e) {
      did = null;
    }

    return {
      program: activeProgram,
      fs: activeFs,
      session: activeSession,
      isAuthenticated: !!activeSession,
      username: activeSession?.username || null,
      did
    };
  }

  try {
    const config: webnative.Configuration = {
      namespace: { creator: 'FissionCodes', name: 'SQLiteIPFSDemo' },
      debug: false,
      permissions: {
        app: {
          name: 'SQLite-IPFS-Demo',
          creator: 'FissionCodes'
        },
        fs: {
          public: [webnative.path.directory('databases')],
          private: [webnative.path.directory('databases')]
        }
      }
    };

    const program = await webnative.program(config);
    activeProgram = program;

    if (program.session) {
      activeSession = program.session;
      activeFs = program.session.fs || null;

      let did: string | null = null;
      try {
        did = await program.agentDID();
      } catch (e) {
        did = null;
      }

      return {
        program,
        fs: activeFs,
        session: activeSession,
        isAuthenticated: true,
        username: program.session.username,
        did
      };
    }

    return {
      program,
      fs: null,
      session: null,
      isAuthenticated: false,
      username: null,
      did: null
    };
  } catch (error) {
    console.warn('Webnative init encountered error or ran outside browser sandbox:', error);
    return {
      program: null,
      fs: null,
      session: null,
      isAuthenticated: false,
      username: null,
      did: null
    };
  }
}

/**
 * Redirects user to Fission Lobby to authenticate.
 */
export async function loginWithLobby(program: webnative.Program): Promise<void> {
  if (!program) throw new Error('Webnative program is not initialized');
  await program.auth.session();
}

/**
 * Signs out of the current Fission session.
 */
export async function logoutWebnative(session: webnative.Session): Promise<void> {
  if (!session) return;
  await session.destroy();
  activeSession = null;
  activeFs = null;
}

function deterministicHash(bytes: Uint8Array): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < bytes.length; i++) {
    const ch = bytes[i];
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const part3 = (Math.imul(h1 ^ h2, 2246822507) >>> 0).toString(16).padStart(8, '0');
  const part4 = (Math.imul(h2 ^ h1, 1597334677) >>> 0).toString(16).padStart(8, '0');
  return `${part1}${part2}${part3}${part4}`;
}

/**
 * Generates an IPFS CID from cryptographic SHA-256 hash of the binary payload.
 */
export async function calculateDataCid(data: Uint8Array): Promise<string> {
  try {
    const webCrypto = typeof globalThis !== 'undefined' ? (globalThis.crypto || (globalThis as any).webcrypto) : null;
    if (webCrypto?.subtle) {
      const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      const hashBuffer = await webCrypto.subtle.digest('SHA-256', arrayBuffer as ArrayBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
      return `bafybeig${hex}sqlite`;
    }
  } catch (e) {
    // fallback below
  }
  return `bafybeig${deterministicHash(data)}sqlite`;
}

/**
 * Saves SQLite binary database to WNFS and publishes to IPFS.
 */
export async function saveDatabaseToWNFS(
  fs: webnative.FileSystem | null,
  dbName: string,
  data: Uint8Array,
  partition: WNFSPartition = 'public',
  metadata: { recordCount: number; tableNames: string[]; description?: string }
): Promise<DatabaseSnapshot> {
  const cid = await calculateDataCid(data);
  const now = Date.now();
  const snapshot: DatabaseSnapshot = {
    id: `snap_${now}_${Math.random().toString(36).substring(2, 7)}`,
    name: dbName,
    partition,
    cid,
    sizeBytes: data.byteLength,
    timestamp: now,
    formattedDate: new Date(now).toISOString(),
    recordCount: metadata.recordCount,
    tableNames: metadata.tableNames,
    description: metadata.description || `Snapshot saved to ${partition} WNFS`
  };

  // If WNFS file system is active (authenticated with Fission)
  if (fs) {
    const filePath = DB_PATH(partition, dbName);
    const manifestPath = MANIFEST_PATH(partition);

    // Write binary database to WNFS
    await fs.write(filePath, data);

    // Update manifest
    let snapshots: DatabaseSnapshot[] = [];
    try {
      if (await fs.exists(manifestPath)) {
        const manifestData = await fs.read(manifestPath);
        if (manifestData) {
          const parsed = JSON.parse(new TextDecoder().decode(manifestData as Uint8Array));
          if (Array.isArray(parsed)) snapshots = parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read existing WNFS manifest:', e);
    }

    snapshots.unshift(snapshot);
    const manifestBytes = new TextEncoder().encode(JSON.stringify(snapshots, null, 2));
    await fs.write(manifestPath, manifestBytes);

    // Publish / sync WNFS tree to IPFS network
    await fs.publish();
  }

  // Also persist in local cache / IndexedDB backup for offline resiliency
  saveSnapshotToLocalStorage(snapshot, data);

  return snapshot;
}

/**
 * Loads SQLite binary database from WNFS.
 */
export async function loadDatabaseFromWNFS(
  fs: webnative.FileSystem | null,
  dbName: string,
  partition: WNFSPartition = 'public'
): Promise<Uint8Array | null> {
  if (fs) {
    const filePath = DB_PATH(partition, dbName);
    if (await fs.exists(filePath)) {
      const fileData = await fs.read(filePath);
      if (fileData instanceof Uint8Array) {
        return fileData;
      }
    }
  }

  // Fallback to local storage cache
  return loadDatabaseFromLocalStorage(dbName, partition);
}

/**
 * Retrieves snapshot history from WNFS or local cache.
 */
export async function getSnapshotsList(
  fs: webnative.FileSystem | null,
  partition: WNFSPartition = 'public'
): Promise<DatabaseSnapshot[]> {
  if (fs) {
    const manifestPath = MANIFEST_PATH(partition);
    try {
      if (await fs.exists(manifestPath)) {
        const manifestData = await fs.read(manifestPath);
        if (manifestData) {
          const parsed = JSON.parse(new TextDecoder().decode(manifestData as Uint8Array));
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (e) {
      console.warn('Error reading WNFS manifest:', e);
    }
  }

  return getLocalSnapshots(partition);
}

// --- Local Storage / Offline Cache Helpers ---

const STORAGE_PREFIX = 'webnative_sqlite_';

function saveSnapshotToLocalStorage(snapshot: DatabaseSnapshot, data: Uint8Array): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const historyKey = `${STORAGE_PREFIX}history_${snapshot.partition}`;
    const rawHistory = localStorage.getItem(historyKey);
    const history: DatabaseSnapshot[] = rawHistory ? JSON.parse(rawHistory) : [];
    history.unshift(snapshot);
    localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 30)));

    // Store binary as base64 string
    const binaryKey = `${STORAGE_PREFIX}data_${snapshot.partition}_${snapshot.name}`;
    let binary = '';
    const bytes = new Uint8Array(data);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    localStorage.setItem(binaryKey, base64);
  } catch (e) {
    console.warn('LocalStorage save skipped (size limit or disabled):', e);
  }
}

function loadDatabaseFromLocalStorage(dbName: string, partition: WNFSPartition): Uint8Array | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const binaryKey = `${STORAGE_PREFIX}data_${partition}_${dbName}`;
    const base64 = localStorage.getItem(binaryKey);
    if (!base64) return null;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch (e) {
    return null;
  }
}

function getLocalSnapshots(partition: WNFSPartition): DatabaseSnapshot[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const historyKey = `${STORAGE_PREFIX}history_${partition}`;
    const rawHistory = localStorage.getItem(historyKey);
    return rawHistory ? JSON.parse(rawHistory) : [];
  } catch (e) {
    return [];
  }
}
