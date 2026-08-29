import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { QueryResult, TableSchema, TableColumn } from '../types';

let sqlJsInstance: SqlJsStatic | null = null;

export async function getSqlJs(wasmUrl?: string): Promise<SqlJsStatic> {
  if (sqlJsInstance) {
    return sqlJsInstance;
  }

  const config: { locateFile?: (file: string) => string } = {};

  if (typeof window !== 'undefined') {
    config.locateFile = (file: string) => {
      if (wasmUrl) return `${wasmUrl}/${file}`;
      // Use official CDN fallback for browser environment if local wasm not specified
      return `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`;
    };
  }

  sqlJsInstance = await initSqlJs(config);
  return sqlJsInstance;
}

/**
 * Creates a new SQLite database instance, optionally initialized from binary data.
 */
export async function createDatabase(initialData?: Uint8Array, wasmUrl?: string): Promise<Database> {
  const SQL = await getSqlJs(wasmUrl);
  if (initialData && initialData.byteLength > 0) {
    return new SQL.Database(initialData);
  }
  return new SQL.Database();
}

/**
 * Executes a SQL string against the database and measures execution latency.
 */
export function executeQuery(db: Database, sql: string): QueryResult {
  const startTime = performance.now();
  const trimmed = sql.trim();

  if (!trimmed) {
    return {
      columns: [],
      values: [],
      executionTimeMs: 0
    };
  }

  try {
    const res = db.exec(trimmed);
    const executionTimeMs = parseFloat((performance.now() - startTime).toFixed(2));

    if (!res || res.length === 0) {
      // Query was a DDL/DML statement like CREATE, INSERT, UPDATE, DELETE
      const changesRes = db.exec('SELECT changes() as changed');
      const rowsAffected = changesRes.length > 0 && changesRes[0].values.length > 0 ? (changesRes[0].values[0][0] as number) : 0;

      return {
        columns: ['status', 'rows_affected'],
        values: [['Query executed successfully', rowsAffected]],
        executionTimeMs,
        rowsAffected
      };
    }

    const latestResult = res[res.length - 1];
    return {
      columns: latestResult.columns,
      values: latestResult.values,
      executionTimeMs
    };
  } catch (err: any) {
    const executionTimeMs = parseFloat((performance.now() - startTime).toFixed(2));
    return {
      columns: ['error'],
      values: [[err?.message || String(err)]],
      executionTimeMs,
      error: err?.message || String(err)
    };
  }
}

/**
 * Exports the SQLite database to a Uint8Array byte array for IPFS / WNFS persistence.
 */
export function exportDatabase(db: Database): Uint8Array {
  return db.export();
}

/**
 * Introspects the database to get all table schemas and current row counts.
 */
export function getDatabaseSchemas(db: Database): TableSchema[] {
  try {
    const tablesRes = db.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';");
    if (!tablesRes || tablesRes.length === 0) return [];

    const tables = tablesRes[0].values;
    const schemas: TableSchema[] = [];

    for (const row of tables) {
      const tableName = String(row[0]);
      const tableSql = String(row[1] || '');

      let columns: TableColumn[] = [];
      try {
        const colRes = db.exec(`PRAGMA table_info("${tableName}");`);
        if (colRes && colRes.length > 0) {
          columns = colRes[0].values.map((col) => ({
            cid: Number(col[0]),
            name: String(col[1]),
            type: String(col[2]),
            notnull: Number(col[3]),
            dflt_value: col[4],
            pk: Number(col[5])
          }));
        }
      } catch (e) {
        columns = [];
      }

      let rowCount = 0;
      try {
        const countRes = db.exec(`SELECT count(*) FROM "${tableName}";`);
        if (countRes && countRes.length > 0 && countRes[0].values.length > 0) {
          rowCount = Number(countRes[0].values[0][0]);
        }
      } catch (e) {
        rowCount = 0;
      }

      schemas.push({
        name: tableName,
        sql: tableSql,
        columns,
        rowCount
      });
    }

    return schemas;
  } catch (err) {
    console.error('Failed to introspect database schema:', err);
    return [];
  }
}

/**
 * Seeds the database with rich sample data across multiple domain models.
 */
export function seedDefaultDatabase(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      tags TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ipfs_sync_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      cid TEXT,
      status TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS key_value_vault (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      is_encrypted INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    INSERT OR IGNORE INTO notes (title, content, tags) VALUES
      ('Welcome to Webnative SQLite', 'This database is running locally in WebAssembly and synced to IPFS via WNFS.', 'webnative,sqlite,ipfs'),
      ('Decentralized Storage Architecture', 'Every commit generates an IPFS CID root while preserving local relational speed.', 'architecture,fission'),
      ('Privacy Preserving Partitions', 'Store public catalogs in WNFS public/ and private encrypted records in WNFS private/.', 'security,wnfs');

    INSERT OR IGNORE INTO key_value_vault (key, value, is_encrypted) VALUES
      ('app_theme', 'slate-dark', 0),
      ('ipfs_gateway', 'https://ipfs.fission.name', 0),
      ('sync_interval_sec', '60', 0);

    INSERT OR IGNORE INTO ipfs_sync_events (event_type, cid, status) VALUES
      ('INITIAL_BOOT', 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi', 'COMMITTED');
  `);
}
