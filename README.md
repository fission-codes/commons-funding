![](https://github.com/fission-suite/PROJECTNAME/raw/master/assets/logo.png?sanitize=true)

# Funding the Commons, Grants, and Bounties @ FissionCodes

[![Discord](https://img.shields.io/discord/478735028319158273.svg)](https://discord.gg/zAQBDEq)
[![Discourse](https://img.shields.io/discourse/https://talk.fission.codes/topics)](https://talk.fission.codes)

## Open Collective

Fission is a [fiscal host on Open Collective](https://opencollective.com/fission). We host a number of collectives, and will be posting special projects to the [Fission Platform](https://opencollective.com/fissionplatform). Best for recurring funding and custom tiers of donations and services.

## Gitcoin

Gitcoin is used to attach bounties directly to issues on Github. It's best for one off, code centric bounties where you want to use tokens to pay.

---

# Example App: SQLite over IPFS with Webnative

This repository now contains a minimal demo application that shows how to:

1. Authenticate a user with **Fission Webnative**.
2. Create or open a SQLite database using **sql.js**.
3. Persist the database file to the user's public (or private) IPFS‑backed file system via Webnative.

The demo is intentionally small – it runs in Node.js, performs a couple of simple SQL statements, writes the resulting database file to IPFS, and prints the resulting CID.

## Getting Started

```bash
# Clone the repo
git clone https://github.com/fission-suite/PROJECTNAME.git
cd PROJECTNAME

# Install dependencies
npm install

# Run the demo (will open a browser window for Webnative auth)
npm start
```

When the script finishes you should see output similar to:

```
Database saved to /sqlite-demo.db on IPFS. CID: bafybeih... 
```

The CID points to the SQLite file stored on the public IPFS network. You can retrieve it with any IPFS gateway.

## Project Structure

- `package.json` – basic Node.js project metadata and dependencies.
- `src/app.js` – the demo application source.
- `README.md` – this documentation.

## License

The code in this repository is released under the MIT License.
