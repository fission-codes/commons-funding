import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { SqlStudio } from './components/SqlStudio';
import { StorageManager } from './components/StorageManager';
import { SchemaBrowser } from './components/SchemaBrowser';
import { VersionHistory } from './components/VersionHistory';
import { DemoScenarios } from './components/DemoScenarios';
import {
  createDatabase,
  executeQuery,
  exportDatabase,
  getDatabaseSchemas,
  seedDefaultDatabase
} from './lib/sqliteEngine';
import {
  initWebnative,
  loginWithLobby,
  logoutWebnative,
  saveDatabaseToWNFS,
  loadDatabaseFromWNFS,
  getSnapshotsList,
  WebnativeManager
} from './lib/webnativeStorage';
import { AuthState, DatabaseSnapshot, QueryResult, TableSchema, WNFSPartition } from './types';
import { Database as SqlDatabase } from 'sql.js';

export const App: React.FC = () => {
  const [db, setDb] = useState<SqlDatabase | null>(null);
  const [dbName, setDbName] = useState<string>('fission_demo');
  const [storageType, setStorageType] = useState<WNFSPartition>('public');
  const [schemas, setSchemas] = useState<TableSchema[]>([]);
  const [lastResult, setLastResult] = useState<QueryResult | null>(null);
  const [snapshots, setSnapshots] = useState<DatabaseSnapshot[]>([]);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [wnManager, setWnManager] = useState<WebnativeManager | null>(null);
  const [auth, setAuth] = useState<AuthState>({
    isAuthenticated: false,
    isInitializing: true,
    username: null,
    did: null,
    readOnly: false,
    error: null
  });

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Refresh schema listings and snapshot history
  const refreshMetadata = useCallback((currentDb: SqlDatabase, partition: WNFSPartition, manager: WebnativeManager | null) => {
    try {
      const s = getDatabaseSchemas(currentDb);
      setSchemas(s);
      getSnapshotsList(manager?.fs || null, partition).then(setSnapshots);
    } catch (e) {
      console.error('Error refreshing metadata:', e);
    }
  }, []);

  // Initialize SQLite and Webnative SDK
  useEffect(() => {
    let isMounted = true;

    async function setup() {
      try {
        const initialDb = await createDatabase();
        seedDefaultDatabase(initialDb);

        if (isMounted) {
          setDb(initialDb);
          const initialSchemas = getDatabaseSchemas(initialDb);
          setSchemas(initialSchemas);
        }

        const manager = await initWebnative();
        if (isMounted) {
          setWnManager(manager);
          setAuth({
            isAuthenticated: manager.isAuthenticated,
            isInitializing: false,
            username: manager.username,
            did: manager.did,
            readOnly: false,
            error: null
          });
          refreshMetadata(initialDb, storageType, manager);
        }
      } catch (err: any) {
        console.error('Initialization error:', err);
        if (isMounted) {
          setAuth((prev) => ({
            ...prev,
            isInitializing: false,
            error: err?.message || 'Failed to initialize'
          }));
        }
      }
    }

    setup();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handle partition toggle
  const handleToggleStorageType = (type: WNFSPartition) => {
    setStorageType(type);
    if (db) {
      refreshMetadata(db, type, wnManager);
    }
  };

  // Handle SQL execution
  const handleExecuteQuery = (sql: string): QueryResult => {
    if (!db) {
      const errRes: QueryResult = {
        columns: ['error'],
        values: [['Database engine is initializing...']],
        executionTimeMs: 0,
        error: 'Database engine is initializing'
      };
      setLastResult(errRes);
      return errRes;
    }

    const result = executeQuery(db, sql);
    setLastResult(result);
    refreshMetadata(db, storageType, wnManager);
    return result;
  };

  // Save database snapshot to WNFS & IPFS
  const handleSaveToIPFS = async () => {
    if (!db) return;
    setIsSaving(true);
    try {
      const binary = exportDatabase(db);
      const currentSchemas = getDatabaseSchemas(db);
      const totalRows = currentSchemas.reduce((acc, s) => acc + s.rowCount, 0);
      const tableNames = currentSchemas.map((s) => s.name);

      const snapshot = await saveDatabaseToWNFS(
        wnManager?.fs || null,
        dbName,
        binary,
        storageType,
        {
          recordCount: totalRows,
          tableNames,
          description: `Snapshot containing ${tableNames.length} tables and ${totalRows} rows.`
        }
      );

      const updatedSnapshots = await getSnapshotsList(wnManager?.fs || null, storageType);
      setSnapshots(updatedSnapshots);
      showToast(`Snapshot saved to ${storageType} WNFS! Root CID: ${snapshot.cid?.slice(0, 18)}...`, 'success');
    } catch (err: any) {
      console.error('Save to IPFS failed:', err);
      showToast(`Save failed: ${err.message}`, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Load database from WNFS & IPFS
  const handleLoadFromIPFS = async () => {
    setIsLoading(true);
    try {
      const binary = await loadDatabaseFromWNFS(wnManager?.fs || null, dbName, storageType);
      if (!binary) {
        showToast(`No database named "${dbName}.sqlite" found in ${storageType} WNFS.`, 'info');
        return;
      }

      const restoredDb = await createDatabase(binary);
      setDb(restoredDb);
      refreshMetadata(restoredDb, storageType, wnManager);
      showToast(`Successfully loaded "${dbName}.sqlite" from ${storageType} WNFS.`, 'success');
    } catch (err: any) {
      console.error('Load from IPFS failed:', err);
      showToast(`Load failed: ${err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Restore specific snapshot from history
  const handleRestoreSnapshot = async (snapshot: DatabaseSnapshot) => {
    try {
      const binary = await loadDatabaseFromWNFS(wnManager?.fs || null, snapshot.name, snapshot.partition);
      if (binary) {
        const restoredDb = await createDatabase(binary);
        setDb(restoredDb);
        setDbName(snapshot.name);
        setStorageType(snapshot.partition);
        refreshMetadata(restoredDb, snapshot.partition, wnManager);
        showToast(`Restored snapshot from ${new Date(snapshot.timestamp).toLocaleTimeString()}`, 'success');
      } else {
        showToast('Snapshot binary could not be retrieved from WNFS.', 'error');
      }
    } catch (err: any) {
      showToast(`Restore failed: ${err.message}`, 'error');
    }
  };

  // Export .sqlite binary file to user's disk
  const handleExportFile = () => {
    if (!db) return;
    try {
      const binary = exportDatabase(db);
      const arrayBuffer = binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength);
      const blob = new Blob([arrayBuffer as ArrayBuffer], { type: 'application/x-sqlite3' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${dbName}.sqlite`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported ${dbName}.sqlite`, 'success');
    } catch (e: any) {
      showToast(`Export failed: ${e.message}`, 'error');
    }
  };

  // Import .sqlite binary from user's disk
  const handleImportFile = async (data: Uint8Array) => {
    try {
      const importedDb = await createDatabase(data);
      setDb(importedDb);
      refreshMetadata(importedDb, storageType, wnManager);
      showToast(`Imported custom SQLite database file (${data.byteLength} bytes)`, 'success');
    } catch (e: any) {
      showToast(`Import failed: ${e.message}`, 'error');
    }
  };

  // Reset to demo schema
  const handleResetDatabase = async () => {
    try {
      const newDb = await createDatabase();
      seedDefaultDatabase(newDb);
      setDb(newDb);
      refreshMetadata(newDb, storageType, wnManager);
      showToast('Database reset to default demo schema', 'info');
    } catch (e: any) {
      showToast(`Reset failed: ${e.message}`, 'error');
    }
  };

  // Auth actions
  const handleLogin = async () => {
    if (!wnManager?.program) {
      showToast('Fission Webnative is initializing...', 'info');
      return;
    }
    try {
      await loginWithLobby(wnManager.program);
    } catch (e: any) {
      showToast(`Lobby Auth error: ${e.message}`, 'error');
    }
  };

  const handleLogout = async () => {
    if (wnManager?.session) {
      await logoutWebnative(wnManager.session);
      setAuth({
        isAuthenticated: false,
        isInitializing: false,
        username: null,
        did: null,
        readOnly: false,
        error: null
      });
      showToast('Disconnected from Fission session', 'info');
    }
  };

  // Calculate current DB metrics
  const dbBinary = db ? exportDatabase(db) : new Uint8Array();
  const totalRows = schemas.reduce((acc, s) => acc + s.rowCount, 0);
  const latestSnapshot = snapshots.find((s) => s.partition === storageType);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Header
        auth={auth}
        onLogin={handleLogin}
        onLogout={handleLogout}
        storageType={storageType}
        onToggleStorageType={handleToggleStorageType}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        {/* Toast alert */}
        {toastMessage && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg shadow-xl text-xs font-medium border flex items-center gap-2 transition-all animate-bounce ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950 border-emerald-700 text-emerald-200'
                : toastMessage.type === 'error'
                ? 'bg-red-950 border-red-700 text-red-200'
                : 'bg-slate-900 border-slate-700 text-slate-200'
            }`}
          >
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* WNFS & IPFS Synchronization Manager */}
        <StorageManager
          storageType={storageType}
          dbName={dbName}
          onDbNameChange={setDbName}
          onSaveToIPFS={handleSaveToIPFS}
          onLoadFromIPFS={handleLoadFromIPFS}
          onResetDatabase={handleResetDatabase}
          onExportFile={handleExportFile}
          onImportFile={handleImportFile}
          isSaving={isSaving}
          isLoading={isLoading}
          dbSizeBytes={dbBinary.byteLength}
          totalTables={schemas.length}
          totalRows={totalRows}
          lastSavedCid={latestSnapshot?.cid}
        />

        {/* SQL Interactive Studio */}
        <SqlStudio
          onExecuteQuery={handleExecuteQuery}
          lastResult={lastResult}
          tableNames={schemas.map((s) => s.name)}
        />

        {/* Schema Browser & Version History Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SchemaBrowser
            schemas={schemas}
            onSelectTable={(tableName) => handleExecuteQuery(`SELECT * FROM "${tableName}" LIMIT 50;`)}
          />
          <VersionHistory
            snapshots={snapshots}
            onRestoreSnapshot={handleRestoreSnapshot}
            storageType={storageType}
          />
        </div>

        {/* Pre-built Demo Scenarios */}
        <DemoScenarios onLoadScenario={handleExecuteQuery} />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <p>
          Fission Webnative SQLite Demo &bull; Built with{' '}
          <span className="text-blue-400">Webnative SDK</span>,{' '}
          <span className="text-indigo-400">WNFS</span>, and{' '}
          <span className="text-emerald-400">SQL.js (WASM)</span>
        </p>
      </footer>
    </div>
  );
};
