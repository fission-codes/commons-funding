export type WNFSPartition = 'public' | 'private';

export interface DatabaseSnapshot {
  id: string;
  name: string;
  partition: WNFSPartition;
  cid?: string;
  sizeBytes: number;
  timestamp: number;
  formattedDate: string;
  recordCount: number;
  tableNames: string[];
  description?: string;
}

export interface TableColumn {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: any;
  pk: number;
}

export interface TableSchema {
  name: string;
  sql: string;
  columns: TableColumn[];
  rowCount: number;
}

export interface QueryResult {
  columns: string[];
  values: any[][];
  executionTimeMs: number;
  rowsAffected?: number;
  error?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  isInitializing: boolean;
  username: string | null;
  did: string | null;
  readOnly: boolean;
  error: string | null;
}

export interface PresetDemo {
  id: string;
  title: string;
  description: string;
  sql: string;
  category: string;
}
