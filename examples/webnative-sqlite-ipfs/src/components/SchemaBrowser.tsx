import React from 'react';
import { Table, Key, Hash, Code, Play } from 'lucide-react';
import { TableSchema } from '../types';

interface SchemaBrowserProps {
  schemas: TableSchema[];
  onSelectTable: (tableName: string) => void;
}

export const SchemaBrowser: React.FC<SchemaBrowserProps> = ({ schemas, onSelectTable }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Table className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">Database Schema Browser</h2>
        </div>
        <span className="text-xs text-slate-400 font-mono">
          {schemas.length} {schemas.length === 1 ? 'table' : 'tables'}
        </span>
      </div>

      {schemas.length === 0 ? (
        <div className="bg-slate-950/50 border border-dashed border-slate-800 rounded-lg p-6 text-center text-slate-500 text-xs">
          No tables found in this SQLite database. Create tables using the SQL Studio above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
          {schemas.map((schema) => (
            <div
              key={schema.name}
              className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 text-xs"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-white font-mono">
                    <Table className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{schema.name}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                    {schema.rowCount} {schema.rowCount === 1 ? 'row' : 'rows'}
                  </span>
                </div>

                <div className="flex flex-col gap-1 mt-1">
                  {schema.columns.map((col) => (
                    <div
                      key={col.name}
                      className="flex items-center justify-between py-0.5 px-1.5 rounded bg-slate-900/60 font-mono text-[11px]"
                    >
                      <div className="flex items-center gap-1 text-slate-300">
                        {col.pk ? <Key className="w-2.5 h-2.5 text-amber-400" /> : <Hash className="w-2.5 h-2.5 text-slate-500" />}
                        <span className={col.pk ? 'text-amber-300 font-semibold' : ''}>{col.name}</span>
                      </div>
                      <span className="text-slate-500">{col.type || 'ANY'}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-slate-900">
                <button
                  onClick={() => onSelectTable(schema.name)}
                  className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <Play className="w-3 h-3" />
                  <span>Query Table</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
