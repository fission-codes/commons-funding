import React, { useState } from 'react';
import { Play, RotateCcw, Clock, AlertCircle, CheckCircle, Database as DbIcon, Sparkles } from 'lucide-react';
import { QueryResult } from '../types';

interface SqlStudioProps {
  onExecuteQuery: (sql: string) => QueryResult;
  lastResult: QueryResult | null;
  tableNames: string[];
}

export const SqlStudio: React.FC<SqlStudioProps> = ({
  onExecuteQuery,
  lastResult,
  tableNames
}) => {
  const [query, setQuery] = useState<string>(
    `-- Query or mutate SQLite tables stored on IPFS\nSELECT * FROM notes ORDER BY id DESC;`
  );

  const handleRun = () => {
    onExecuteQuery(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  };

  const sampleQueries = [
    {
      label: 'View Notes',
      sql: `SELECT id, title, content, tags, created_at FROM notes ORDER BY id DESC;`
    },
    {
      label: 'Insert Note',
      sql: `INSERT INTO notes (title, content, tags)\nVALUES ('New Decentralized Record', 'Written at ' || datetime('now'), 'ipfs,wnfs,sqlite');\n\nSELECT * FROM notes ORDER BY id DESC LIMIT 1;`
    },
    {
      label: 'Sync Events',
      sql: `SELECT * FROM ipfs_sync_events ORDER BY id DESC;`
    },
    {
      label: 'Key-Value Vault',
      sql: `SELECT * FROM key_value_vault;`
    },
    {
      label: 'Custom Table',
      sql: `CREATE TABLE IF NOT EXISTS user_bookmarks (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  url TEXT NOT NULL,\n  title TEXT NOT NULL,\n  created_at DATETIME DEFAULT CURRENT_TIMESTAMP\n);\n\nINSERT INTO user_bookmarks (url, title)\nVALUES ('https://fission.codes', 'Fission Codes Website');\n\nSELECT * FROM user_bookmarks;`
    }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col gap-4">
      {/* Studio Header & Sample Query Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <DbIcon className="w-5 h-5 text-blue-400" />
          <h2 className="text-base font-semibold text-white">Interactive SQL Query Studio</h2>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-400 mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" /> Presets:
          </span>
          {sampleQueries.map((sample, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(sample.sql);
                onExecuteQuery(sample.sql);
              }}
              className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Editor Area */}
      <div className="relative">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={6}
          className="w-full bg-slate-950 text-emerald-400 font-mono text-sm p-4 rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 transition-colors resize-y leading-relaxed"
          placeholder="Enter SQL statements (e.g., SELECT * FROM notes;)..."
        />
        <div className="absolute right-3 bottom-3 text-xs text-slate-500 font-mono pointer-events-none">
          Cmd / Ctrl + Enter to run
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={handleRun}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium text-sm transition-all shadow-md shadow-blue-600/20 active:scale-95"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Execute Query</span>
          </button>
          <button
            onClick={() => setQuery('')}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg font-medium text-sm transition-all"
            title="Clear editor"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear</span>
          </button>
        </div>

        {lastResult && (
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{lastResult.executionTimeMs} ms</span>
            </div>
            {lastResult.error ? (
              <span className="flex items-center gap-1 text-red-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Error
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <CheckCircle className="w-3.5 h-3.5" />
                {lastResult.values.length} {lastResult.values.length === 1 ? 'row' : 'rows'} returned
              </span>
            )}
          </div>
        )}
      </div>

      {/* Results View */}
      {lastResult && (
        <div className="mt-2">
          {lastResult.error ? (
            <div className="bg-red-950/30 border border-red-800/60 p-3 rounded-lg text-red-300 text-xs font-mono">
              <div className="font-semibold mb-1 flex items-center gap-1.5 text-red-400">
                <AlertCircle className="w-4 h-4" /> SQLite Execution Error:
              </div>
              {lastResult.error}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
              {lastResult.columns.length > 0 ? (
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-900/90 text-slate-300 border-b border-slate-800">
                    <tr>
                      {lastResult.columns.map((col, idx) => (
                        <th key={idx} className="px-3 py-2.5 font-semibold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {lastResult.values.length === 0 ? (
                      <tr>
                        <td
                          colSpan={lastResult.columns.length}
                          className="px-3 py-4 text-center text-slate-500 italic"
                        >
                          Query executed successfully (0 rows returned)
                        </td>
                      </tr>
                    ) : (
                      lastResult.values.map((row, rowIdx) => (
                        <tr key={rowIdx} className="hover:bg-slate-900/50 transition-colors">
                          {row.map((cell, cellIdx) => (
                            <td key={cellIdx} className="px-3 py-2 whitespace-nowrap text-slate-200">
                              {cell === null ? (
                                <span className="text-slate-600 italic">NULL</span>
                              ) : typeof cell === 'object' ? (
                                JSON.stringify(cell)
                              ) : (
                                String(cell)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  No columns to display.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
