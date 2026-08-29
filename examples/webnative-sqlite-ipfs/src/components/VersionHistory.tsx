import React from 'react';
import { History, RotateCcw, Copy, Check, ExternalLink, HardDrive, ShieldCheck } from 'lucide-react';
import { DatabaseSnapshot } from '../types';

interface VersionHistoryProps {
  snapshots: DatabaseSnapshot[];
  onRestoreSnapshot: (snapshot: DatabaseSnapshot) => void;
  storageType: 'public' | 'private';
}

export const VersionHistory: React.FC<VersionHistoryProps> = ({
  snapshots,
  onRestoreSnapshot,
  storageType
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopyCid = (cid: string) => {
    navigator.clipboard.writeText(cid);
    setCopiedId(cid);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSnapshots = snapshots.filter((s) => s.partition === storageType);

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-cyan-400" />
          <h2 className="text-base font-semibold text-white">WNFS Version History & IPFS CIDs</h2>
        </div>
        <span className="text-xs text-slate-400 font-mono">
          {filteredSnapshots.length} {filteredSnapshots.length === 1 ? 'snapshot' : 'snapshots'}
        </span>
      </div>

      {filteredSnapshots.length === 0 ? (
        <div className="bg-slate-950/50 border border-dashed border-slate-800 rounded-lg p-6 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
          <History className="w-8 h-8 text-slate-600" />
          <p>No snapshots found for current partition ({storageType}).</p>
          <p className="text-slate-600">
            Click &quot;Save &amp; Publish to IPFS&quot; in the Storage Manager above to create your first version snapshot.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto pr-1">
          {filteredSnapshots.map((snap) => (
            <div
              key={snap.id}
              className="bg-slate-950 border border-slate-800/90 rounded-lg p-3.5 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              {/* Snapshot Info */}
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-white">{snap.name}.sqlite</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                    snap.partition === 'public'
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  }`}>
                    {snap.partition}
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-400 font-mono">
                    {new Date(snap.timestamp).toLocaleTimeString()} — {new Date(snap.timestamp).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-slate-400 text-[11px] font-mono">
                  <span>Size: {formatBytes(snap.sizeBytes)}</span>
                  <span>Records: {snap.recordCount}</span>
                  {snap.tableNames.length > 0 && (
                    <span className="truncate max-w-[200px]">Tables: {snap.tableNames.join(', ')}</span>
                  )}
                </div>

                {snap.cid && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-slate-500 text-[11px]">CID:</span>
                    <span className="font-mono text-amber-300/90 text-[11px] truncate max-w-xs sm:max-w-md">
                      {snap.cid}
                    </span>
                    <button
                      onClick={() => handleCopyCid(snap.cid!)}
                      className="p-1 hover:text-white text-slate-400 transition-colors"
                      title="Copy CID"
                    >
                      {copiedId === snap.cid ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onRestoreSnapshot(snap)}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-md font-medium text-xs border border-slate-700 transition-all active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Restore</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
