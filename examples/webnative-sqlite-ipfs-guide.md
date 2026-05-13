# Using Fission Webnative to Save SQLite to IPFS

## Quick Start Guide

This guide walks through creating an example app that uses Fission's webnative SDK to save SQLite databases to IPFS.

## Prerequisites

- Node.js 16+
- A Fission account
- Basic understanding of SQLite

## Setup

```bash
npm init -y
npm install webnative sql.js
```

## Core Concepts

### 1. Fission Webnative
Webnative provides:
- **WNFS** (Web Native File System) — encrypted, user-controlled storage
- **UCAN** authorization — decentralized access control
- **IPFS integration** — content-addressed storage

### 2. SQLite to IPFS Flow
1. Create/load SQLite database using sql.js
2. Serialize database to bytes
3. Upload bytes to WNFS/IPFS via webnative
4. Retrieve and deserialize when needed

## Example Implementation

```javascript
import { initialize, fs } from 'webnative'
import initSqlJs from 'sql.js'

async function main() {
  // 1. Initialize webnative with Fission
  const state = await initialize({
    permissions: { app: { name: 'SQLite IPFS Demo', creator: 'YourOrg' } }
  })

  // 2. Initialize SQLite
  const SQL = await initSqlJs()
  const db = new SQL.Database()

  // 3. Create table and insert data
  db.run('CREATE TABLE notes (id INTEGER PRIMARY KEY, content TEXT)')
  db.run('INSERT INTO notes VALUES (1, "Hello from IPFS!")')

  // 4. Export database to bytes
  const data = db.export()
  const buffer = new Uint8Array(data)

  // 5. Save to WNFS (backed by IPFS)
  await fs.write('mydata.sqlite', buffer)

  // 6. Retrieve from IPFS
  const loaded = await fs.read('mydata.sqlite')
  const db2 = new SQL.Database(loaded)
  const result = db2.exec('SELECT * FROM notes')
  console.log(result)
}

main().catch(console.error)
```

## Deployment

1. Push code to GitHub
2. Deploy to Fission via `fission publish`
3. Access at `your-app.fission.app`

## Resources
- [Fission Docs](https://guide.fission.codes)
- [webnative SDK](https://github.com/fission-codes/webnative)
- [sql.js](https://github.com/sql-js/sql.js)

---
*D3 GiMax Agent | Gitcoin Bounty #2*
