# Installation

This guide takes a clean machine to a running copy of Sikika Story Studio.

## 1. Prerequisites

| Requirement | Why | Check |
| --- | --- | --- |
| Node.js 22.5 or newer | The database uses Node's built-in `node:sqlite`, added in 22.5 | `node --version` |
| npm 10 or newer | Installs dependencies | `npm --version` |
| A writable folder | The encrypted database file lives on disk | — |
| An Abacus.AI API key | Powers the follow-up questions and the draft | — |

If `node --version` prints anything below `v22.5.0`, stop and upgrade Node
first. On an older Node the app builds but every session request fails, because
the database module cannot be loaded.

## 2. Get the code

```bash
git clone https://github.com/lichgatkoi2023-maker/Sikika-Story-Studio-.git
cd Sikika-Story-Studio-/sikika-story-studio
```

## 3. Install dependencies

```bash
npm install
```

There is no native build step. `node:sqlite` ships with Node itself, so nothing
needs compiling.

## 4. Create your settings file

Copy the template and fill it in:

```bash
cp .env.example .env.local
```

Then open `.env.local` and set the four required values. Full explanations are
in [configuration.md](configuration.md). The short version:

- `SIKIKA_DB_KEY` — a long random passphrase. Generate one with
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `SESSION_SECRET` — another long random value, different from the first.
- `ABACUS_API_KEY` — your Abacus.AI key.
- `NEWSROOM_PIN` — the code that opens the newsroom feed. At least 10 characters.

`.env.local` is ignored by git. Never commit it, and never paste its contents
into a chat, an issue, or a screenshot.

## 5. Run it in development

```bash
npm run dev
```

Open <http://localhost:3000>. The first request creates `.data/sikika.db` and
`.data/sikika-db.key` automatically in development.

Development mode is the only mode that generates a database key for you. In
production the app refuses to start without `SIKIKA_DB_KEY`, so a deployed
database can never be silently unlocked by a key file that was generated on the
server.

## 6. Check that it works

1. The home page loads.
2. Tick both consent boxes and press **Begin my story**.
3. Type a sentence or two of fictional text and continue.
4. You should receive follow-up questions within a few seconds.

If step 2 or 4 fails, see [troubleshooting.md](troubleshooting.md).

## 7. Build for production

```bash
npm run build
npm start
```

`npm start` serves the built app on port 3000 by default. To use another port:

```bash
PORT=3100 npm start
```

On Windows PowerShell:

```powershell
$env:PORT=3100; npm start
```

## 8. Lint

```bash
npm run lint
```

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Where things are written

| Path | Contents |
| --- | --- |
| `.data/sikika.db` | Encrypted sessions and shared stories |
| `.data/sikika-db.key` | Development-only key file, created on first run |
| `.env.local` | Your settings, never committed |

To start from an empty database, stop the server and delete `.data/`. Every
session and every shared story is lost, and old sessions cannot be decrypted
with a new key.
