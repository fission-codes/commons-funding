# Webnative SQLite on IPFS

An example application demonstrating how to execute full relational **SQLite databases in WebAssembly (WASM)** and persist, sync, and version them over **IPFS** using **Fission's Webnative SDK (WNFS)**.

![Webnative SQLite](https://img.shields.io/badge/Fission-Webnative-blue.svg)
![SQLite](https://img.shields.io/badge/SQLite-WASM-emerald.svg)
![IPFS](https://img.shields.io/badge/IPFS-WNFS-cyan.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

---

## Overview & Architecture

This application bridges high-performance client-side relational SQL queries with decentralized, user-controlled IPFS storage via Fission's Webnative File System (WNFS).

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser Client (React UI)                │
│                                                             │
│   ┌──────────────────────┐      ┌────────────────────────┐  │
│   │   Interactive SQL    │      │    Database Schema     │  │
│   │    Query Studio      │      │     & Table Browser    │  │
│   └──────────┬───────────┘      └───────────┬────────────┘  │
│              │                              │               │
│              ▼                              ▼               │
│   ┌──────────────────────────────────────────────────────┐  │
│   │              SQLite WebAssembly Engine               │  │
│   │                   (sql.js / WASM)                    │  │
│   └──────────────────────────┬───────────────────────────┘  │
│                              │ db.export() (Uint8Array)     │
│                              ▼                              │
│   ┌──────────────────────────────────────────────────────┐  │
│   │               Fission Webnative Layer                │  │
│   │          (Auth, UCANs, DIDs, WNFS Client)            │  │
│   └──────────┬───────────────────────────────┬───────────┘  │
└──────────────┼───────────────────────────────┼──────────────┘
               │                               │
       Public Partition                Private Partition
     (Public WNFS / IPFS)            (Encrypted WNFS / IPFS)
               │                               │
               ▼                               ▼
      ┌────────────────────────────────────────────────┐
      │             IPFS Network & Fission Node        │
      │         (Decentralized Storage & CIDs)         │
      └────────────────────────────────────────────────┘
```

### Key Features

1. **Full Relational SQLite in WebAssembly:**
   - Powered by `sql.js` (WebAssembly SQLite compiled from official SQLite source).
   - In-memory execution with sub-millisecond query latency.
   - Full SQL syntax support: tables, indexes, transactions, triggers, and foreign keys.

2. **Decentralized Storage via Fission Webnative (WNFS):**
   - Saves binary SQLite database snapshots directly to the user's WebNative File System.
   - Automatically commits changes and publishes root CIDs to the IPFS network.

3. **Public & Private Encrypted Partitions:**
   - **Public Partition (`public/databases/`):** Openly inspectable IPFS CIDs for decentralized sharing and public dataset distribution.
   - **Private Partition (`private/databases/`):** Client-side encrypted via WNFS key exchange, ensuring only authorized user DIDs can decrypt and query.

4. **Fission Auth & Decentralized Identity (DID):**
   - Seamless authentication with Fission Lobby.
   - UCAN delegation and cryptographic DID verification.
   - Offline fallback mode: works locally immediately and syncs to IPFS when connected.

5. **WNFS Versioning & Snapshot History:**
   - Inspect historical snapshots, timestamps, record counts, and IPFS CIDs.
   - 1-click database restoration to any previous snapshot in history.

6. **Import & Export:**
   - Download `.sqlite` database files to disk at any time.
   - Upload existing SQLite database files to sync directly to IPFS.

---

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0 (or pnpm / yarn)

### Installation

Clone the repository and install dependencies:

```bash
cd examples/webnative-sqlite-ipfs
npm install
```

### Development Server

Run the local Vite development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Automated Testing

Run the automated Vitest test suite verifying SQLite operations, binary serialization, WNFS persistence, and end-to-end integration:

```bash
npm run test
```

### Production Build

Build optimized static production assets:

```bash
npm run build
```

The output files will be generated in `dist/`.

---

## How It Works (Code Tour)

### 1. Initializing Webnative Program

```typescript
import * as webnative from 'webnative';

const program = await webnative.program({
  namespace: { creator: 'FissionCodes', name: 'SQLiteIPFSDemo' },
  debug: false,
  permissions: {
    app: { name: 'SQLite-IPFS-Demo', creator: 'FissionCodes' },
    fs: {
      public: [webnative.path.directory('databases')],
      private: [webnative.path.directory('databases')]
    }
  }
});
```

### 2. Saving SQLite Database to WNFS / IPFS

```typescript
import { Database } from 'sql.js';
import * as webnative from 'webnative';

// 1. Export in-memory database to binary bytes
const data: Uint8Array = db.export();

// 2. Define WNFS path
const path = webnative.path.file('public', 'databases', 'app.sqlite');

// 3. Write binary to WNFS and publish to IPFS
await fs.write(path, data);
await fs.publish();
```

### 3. Loading SQLite Database from WNFS / IPFS

```typescript
import initSqlJs from 'sql.js';

// 1. Read binary bytes from WNFS
const path = webnative.path.file('public', 'databases', 'app.sqlite');
const data = await fs.read(path);

// 2. Rehydrate SQLite database instance in WebAssembly
const SQL = await initSqlJs();
const db = new SQL.Database(data as Uint8Array);

// 3. Query tables immediately
const res = db.exec("SELECT * FROM notes;");
```

---

## Deployment

### Deploying to Fission Publishing Stack

You can publish this static web application directly to Fission's decentralized hosting:

1. Install the Fission CLI:
   ```bash
   npm install -g fission-cli
   ```
2. Authenticate:
   ```bash
   fission setup
   ```
3. Initialize and publish:
   ```bash
   npm run build
   fission app register
   fission app publish
   ```

### Deploying with GitHub Actions

The repository includes CI/CD workflows under `.github/workflows/`:
- `.github/workflows/ci.yml`: Runs type checking, linting, and automated tests.
- `.github/workflows/deploy.yml`: Builds static artifacts and publishes to decentralized hosting or GitHub Pages.

---

## License

This project is licensed under the [MIT License](LICENSE).
