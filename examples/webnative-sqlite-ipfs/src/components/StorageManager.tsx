import React, { useRef } from 'react';
import { UploadCloud, DownloadCloud, FileDown, FileUp, RefreshCw, Layers, ShieldCheck, Globe, Database } from 'lucide-react';
import { WNFSPartition } from '../types';

interface StorageManagerProps {
  storageType: WNFSPartition;
  dbName: string;
  onDbNameChange: (name: string) => void;
  onSaveToIPFS: () => Promise<void>;
  onLoadFromIPFS: () => Promise<void>;
  onResetDatabase: () => void;
  onExportFile: () => void;
  onImportFile: (data: Uint8Array) => void;
  isSaving: boolean;
  isLoading: boolean;
  dbSizeBytes: number;
  totalTables: number;
  totalRows: number;
  lastSavedCid?: string;
}

export const StorageManager: React.FC<StorageManagerProps> = ({
  storageType,
  dbName,
  onDbNameChange,
  onSaveToIPFS,
  onLoadFromIPFS,
  onResetDatabase,
  onExportFile,
  onImportFile,
  isSaving,
  isLoading,
  dbSizeBytes,
  totalTables,
  totalRows,
  lastSavedCid
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const buffer = event.target?.result as ArrayBuffer;
      if (buffer) {
        onImportFile(new Uint8Array(buffer));
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-semibold text-white">WNFS & IPFS Synchronization</h2>
        </div>
        <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
          {storageType === 'public' ? (
            <>
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span>Public WNFS Partition</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Private Encrypted WNFS</span>
            </>
          )}
        </div>
      </div>

      {/* Target Database Name & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex flex-col justify-center">
          <span className="text-xs text-slate-400 font-medium">Database Name</span>
          <div className="flex items-center gap-2 mt-1">
            <input
              type="text"
              value={dbName}
              onChange={(e) => onDbNameChange(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
              className="bg-slate-900 text-white text-sm font-mono px-2.5 py-1 rounded border border-slate-700 focus:outline-none focus:border-indigo-500 w-full"
              placeholder="database_name"
            />
            <span className="text-xs text-slate-500 font-mono">.sqlite</span>
          </div>
        </div>

        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex flex-col justify-center">
          <span className="text-xs text-slate-400 font-medium">In-Memory Engine Stats</span>
          <div className="flex items-center gap-4 mt-1 text-sm font-semibold text-white">
            <div>
              <span className="text-indigo-400">{totalTables}</span> <span className="text-xs text-slate-400 font-normal">tables</span>
            </div>
            <div>
              <span className="text-emerald-400">{totalRows}</span> <span className="text-xs text-slate-400 font-normal">rows</span>
            </div>
            <div>
              <span className="text-cyan-400">{formatBytes(dbSizeBytes)}</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex flex-col justify-center">
          <span className="text-xs text-slate-400 font-medium">Latest IPFS Root CID</span>
          <div className="mt-1 font-mono text-xs text-amber-300 truncate" title={lastSavedCid || 'Not committed yet'}>
            {lastSavedCid || 'None (commit to generate)'}
          </div>
        </div>
      </div>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
        <button
          onClick={onSaveToIPFS}
          disabled={isSaving}
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg font-medium text-xs transition-all shadow-md shadow-indigo-600/20 active:scale-95"
        >
          <UploadCloud className="w-4 h-4" />
          <span>{isSaving ? 'Publishing to IPFS...' : 'Save & Publish to IPFS'}</span>
        </button>

        <button
          onClick={onLoadFromIPFS}
          disabled={isLoading}
          className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 px-4 py-2.5 rounded-lg font-medium text-xs border border-slate-700 transition-all active:scale-95"
        >
          <DownloadCloud className="w-4 h-4 text-cyan-400" />
          <span>{isLoading ? 'Fetching WNFS...' : 'Load from IPFS / WNFS'}</span>
        </button>

        <button
          onClick={onExportFile}
          className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-lg font-medium text-xs border border-slate-700 transition-all"
        >
          <FileDown className="w-4 h-4 text-emerald-400" />
          <span>Download .sqlite</span>
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-lg font-medium text-xs border border-slate-700 transition-all"
        >
          <FileUp className="w-4 h-4 text-amber-400" />
          <span>Import .sqlite File</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".sqlite,.db,.sqlite3"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {/* Sub-actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs text-slate-400">
        <span>Filesystem Path: <code className="text-slate-300 font-mono">{storageType}/databases/{dbName}.sqlite</code></span>
        <button
          onClick={onResetDatabase}
          className="flex items-center gap-1 text-slate-400 hover:text-amber-400 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reset to Demo Schema</span>
        </button>
      </div>
    </div>
  );
};
