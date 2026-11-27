# Configuration

Every setting the app reads, what it does, and what happens when it is missing.

Settings live in `.env.local` during development and in the hosting provider's
environment variables in production. The template is `.env.example`.

## Required settings

### `SIKIKA_DB_KEY`

The passphrase that unlocks the encrypted database. Every story, draft, answer
and session is encrypted with a key derived from it.

- **If missing in production:** the app throws
  `SIKIKA_DB_KEY is required in production` and every session request fails.
- **If missing in development:** a random key is generated once and written to
  `.data/sikika-db.key`. This never happens in production, by design.
- **If changed:** existing rows can no longer be decrypted. Treat it as
  permanent. Back it up somewhere safe and separate from the database file.

The passphrase is not used directly. It is stretched with scrypt against a
random salt stored in the database's `meta` table, so the same passphrase
produces a different key in a different database.

### `SESSION_SECRET`

Signs the session cookie so a browser cannot invent or alter a session id.

- **If missing:** `SESSION_SECRET is not set` and session creation fails.
- **If changed:** every existing cookie stops verifying, which signs everyone
  out. That is the correct response to a suspected leak.

Must be different from `SIKIKA_DB_KEY`. Reusing one value for both means a
single leak compromises both the cookie signatures and the database.

### `ABACUS_API_KEY`

The key for the AI service. Server-side only.

- **If missing:** the storyteller sees "The AI service is not configured for
  this demo build." Nothing is saved.
- **If wrong:** the storyteller sees "The AI service rejected the configured
  API key." Nothing is saved.

The app calls `https://routellm.abacus.ai/v1` with the model name `route-llm`.
The key is read inside a server-only module and is never sent to the browser.

### `NEWSROOM_PIN`

The code that opens the community feed. Minimum 10 characters.

- **If missing:** the app falls back to a published default code. This is a
  known gap, listed in [security-and-guardrails.md](security-and-guardrails.md).
  Always set it.
- **Changing it:** the new code is stored as a salted scrypt hash in the
  database and becomes authoritative. The code itself is never stored, returned
  by an API, or logged. Changing it also signs out every other unlocked
  newsroom session.

`NEXT_PUBLIC_NEWSROOM_PIN` is also read, for older installs. Prefer
`NEWSROOM_PIN`; the `NEXT_PUBLIC_` prefix implies the value is exposed to the
browser, which is misleading here.

## Optional settings

### `SIKIKA_DB_PATH`

Where the encrypted SQLite file lives. Defaults to `.data/sikika.db` inside the
project folder.

Set this when the project folder is not writable, or when you want the database
on a mounted volume. The parent folder must exist or be creatable, and it must
persist across restarts.

Do not point this at a temporary folder on a host that wipes it. The app will
start, but every session and shared story disappears on the next deploy.

### `AI_TIMEOUT_MS`

How long to wait for the AI before giving up, in milliseconds. Default `30000`.
Values outside 5000–60000 are clamped into that range.

A timeout produces "The AI service did not respond in time. Nothing was saved
and nothing was shared." The session stays where it was, so the storyteller can
try again.

### `NODE_ENV`

Set automatically by `next dev`, `next build` and `next start`. Do not set it by
hand. It controls whether the app generates a development key file and whether
cookies are marked `secure`.

## Settings by environment

| Setting | Development | Production |
| --- | --- | --- |
| `SIKIKA_DB_KEY` | Optional, auto-generated | **Required** |
| `SESSION_SECRET` | Required | **Required** |
| `ABACUS_API_KEY` | Required for AI steps | **Required** |
| `NEWSROOM_PIN` | Recommended | **Required in practice** |
| `SIKIKA_DB_PATH` | Optional | Recommended |
| `AI_TIMEOUT_MS` | Optional | Optional |

## Checking your settings without printing them

To confirm a value is present without revealing it:

```bash
sed 's/=.*/=<set>/' .env.local | grep -E '^[A-Z]'
```

This prints the names with `<set>` in place of every value. Never run
`cat .env.local`, and never echo a key into a terminal, a log, or a chat.

## Rotating a setting

| Setting | Effect of changing it | Safe to rotate? |
| --- | --- | --- |
| `SESSION_SECRET` | Everyone is signed out | Yes, any time |
| `NEWSROOM_PIN` | Other newsroom sessions are signed out | Yes, any time |
| `ABACUS_API_KEY` | Nothing is lost | Yes, any time |
| `SIKIKA_DB_KEY` | Existing data becomes unreadable | Only with a migration |

To rotate `SIKIKA_DB_KEY` without losing data you must decrypt every row with
the old key and re-encrypt it with the new one. There is no built-in command for
this yet. Until there is, treat the key as permanent.
