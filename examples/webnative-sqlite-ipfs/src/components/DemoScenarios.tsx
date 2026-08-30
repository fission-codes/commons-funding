import React from 'react';
import { Sparkles, ShoppingBag, BookOpen, Key, Activity } from 'lucide-react';
import { PresetDemo } from '../types';

interface DemoScenariosProps {
  onLoadScenario: (sql: string) => void;
}

export const DemoScenarios: React.FC<DemoScenariosProps> = ({ onLoadScenario }) => {
  const scenarios: PresetDemo[] = [
    {
      id: 'ecommerce',
      title: 'E-Commerce Storefront',
      category: 'Commerce',
      description: 'Products, inventory tracking, customer orders, and line items schema.',
      sql: `DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  price_usd DECIMAL(10, 2) NOT NULL,
  inventory_count INTEGER NOT NULL,
  category TEXT
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT UNIQUE NOT NULL,
  customer_did TEXT NOT NULL,
  total_usd DECIMAL(10, 2) NOT NULL,
  status TEXT DEFAULT 'PENDING',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO products (sku, title, price_usd, inventory_count, category) VALUES
  ('PROD-001', 'Fission Mesh Node v2', 299.00, 45, 'Hardware'),
  ('PROD-002', 'Encrypted WNFS Drive 1TB', 49.99, 120, 'Storage'),
  ('PROD-003', 'IPFS Peer Relay Key', 15.00, 500, 'Subscriptions');

INSERT INTO orders (order_number, customer_did, total_usd, status) VALUES
  ('ORD-2026-001', 'did:key:z6MkuV8s7Zq312', 348.99, 'CONFIRMED'),
  ('ORD-2026-002', 'did:key:z6Mkw4A8109311', 49.99, 'SHIPPED');

SELECT * FROM products;
SELECT * FROM orders;`
    },
    {
      id: 'notes',
      title: 'Encrypted Note Vault',
      category: 'Productivity',
      description: 'Personal notes, tags, full-text content, and revision timestamps.',
      sql: `CREATE TABLE IF NOT EXISTS secure_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  notebook TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_pinned INTEGER DEFAULT 0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO secure_notes (notebook, title, body, is_pinned) VALUES
  ('Personal', 'Project Ideas 2026', 'Build decentralized SQLite with Fission WNFS.', 1),
  ('Work', 'Sprint Retrospective', 'WASM SQL performance is sub-millisecond.', 0),
  ('Research', 'UCAN Delegation', 'Exploring user-controlled authorization networks.', 0);

SELECT * FROM secure_notes ORDER BY is_pinned DESC, id DESC;`
    },
    {
      id: 'vault',
      title: 'Decentralized Identity Vault',
      category: 'Identity & Security',
      description: 'DIDs, public keys, cryptographic credentials, and access policies.',
      sql: `CREATE TABLE IF NOT EXISTS did_registry (
  did TEXT PRIMARY KEY,
  alias TEXT NOT NULL,
  public_key_multibase TEXT NOT NULL,
  key_type TEXT NOT NULL,
  role TEXT DEFAULT 'USER',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR REPLACE INTO did_registry (did, alias, public_key_multibase, key_type, role) VALUES
  ('did:key:z6Mkq9fP128A', 'alice.fission', 'z6Mkq9fP128Akjs91823jk', 'ed25519-pub', 'ADMIN'),
  ('did:key:z6MkwZ7b5592', 'bob.fission', 'z6MkwZ7b5592kkL0192837', 'ed25519-pub', 'MEMBER');

SELECT * FROM did_registry;`
    },
    {
      id: 'audit',
      title: 'Immutable Audit Trail',
      category: 'Compliance',
      description: 'High-throughput event logging with hash chain verification.',
      sql: `CREATE TABLE IF NOT EXISTS audit_logs (
  sequence_id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  prev_hash TEXT,
  signature TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO audit_logs (actor, action, resource, prev_hash, signature) VALUES
  ('agent:universal_engineer', 'COMMIT_WNFS', 'databases/app.sqlite', '00000000000000000000000000000000', 'sig:ed25519:398410298301'),
  ('agent:universal_auditor', 'VERIFY_CID', 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf', '1a82f019b88273619283018273645192', 'sig:ed25519:783610928374');

SELECT * FROM audit_logs;`
    }
  ];

  const getIcon = (id: string) => {
    switch (id) {
      case 'ecommerce':
        return <ShoppingBag className="w-4 h-4 text-emerald-400" />;
      case 'notes':
        return <BookOpen className="w-4 h-4 text-blue-400" />;
      case 'vault':
        return <Key className="w-4 h-4 text-amber-400" />;
      default:
        return <Activity className="w-4 h-4 text-indigo-400" />;
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-amber-400" />
        <h2 className="text-base font-semibold text-white">Pre-Built Database Scenarios</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {scenarios.map((sc) => (
          <div
            key={sc.id}
            className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 text-xs"
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                {getIcon(sc.id)}
                <span className="font-semibold text-white">{sc.title}</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono uppercase">{sc.category}</span>
              <p className="text-slate-400 text-[11px] leading-relaxed">{sc.description}</p>
            </div>

            <button
              onClick={() => onLoadScenario(sc.sql)}
              className="w-full mt-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-1.5 px-2.5 rounded font-medium text-xs border border-slate-700 transition-all flex items-center justify-center gap-1.5"
            >
              <span>Load Scenario</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
