import React from 'react';
import { Database, ShieldCheck, HardDrive, User, LogIn, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthState } from '../types';

interface HeaderProps {
  auth: AuthState;
  onLogin: () => void;
  onLogout: () => void;
  storageType: 'public' | 'private';
  onToggleStorageType: (type: 'public' | 'private') => void;
}

export const Header: React.FC<HeaderProps> = ({
  auth,
  onLogin,
  onLogout,
  storageType,
  onToggleStorageType
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Logo and title */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white font-bold">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">Webnative SQLite</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                IPFS Powered
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Relational SQL Engine running in WASM with Fission WNFS Persistence
            </p>
          </div>
        </div>

        {/* Partition Selector and Auth Controls */}
        <div className="flex items-center flex-wrap gap-3">
          {/* Storage Partition Toggle */}
          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => onToggleStorageType('public')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-all ${
                storageType === 'public'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Public WNFS</span>
            </button>
            <button
              onClick={() => onToggleStorageType('private')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-all ${
                storageType === 'private'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Private WNFS (Encrypted)</span>
            </button>
          </div>

          {/* Webnative Authentication Status */}
          {auth.isAuthenticated ? (
            <div className="flex items-center gap-2 bg-emerald-950/40 border border-emerald-800/50 px-3 py-1.5 rounded-lg text-xs">
              <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{auth.username || 'Fission User'}</span>
              </div>
              <button
                onClick={onLogout}
                title="Disconnect session"
                className="text-slate-400 hover:text-red-400 p-1 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={onLogin}
                className="flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Connect Fission Auth</span>
              </button>
              <div className="flex items-center gap-1 text-slate-400 text-xs px-2 py-1 bg-slate-800/40 rounded border border-slate-800">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                <span>Offline / Local Mode</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
