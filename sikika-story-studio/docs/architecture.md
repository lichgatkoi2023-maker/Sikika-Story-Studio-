# Architecture

How the pieces fit together, for whoever maintains the code next.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.3.5, App Router |
| UI | React 19.2.8, Tailwind CSS 4 |
| Client state | Zustand |
| AI | OpenAI SDK pointed at Abacus.AI RouteLLM (`route-llm`) |
| Storage | `node:sqlite`, encrypted with AES-256-GCM |
| Language | TypeScript 5 |

## Folder map

```
sikika-story-studio/
  src/app/                 Routes and pages
    page.tsx               Single page that hosts the flow
    api/session/           Create, read and act on a session
    api/feed/              Newsroom feed: read, share, lock, unlock, change code
    api/private-vault/     Password-change verification for the browser vault
  src/components/          Chrome, layout, and one file per screen
    screens/               Consent, intake, warnings, follow-up, draft, decision...
  src/lib/session/         Shared logic: types, state machine, identifiers, vault
  src/lib/server/          Server-only: database, AI call, engine, cookies, limits
  docs/                    This documentation
  .data/                   Encrypted database (created at runtime, not committed)
```

The `src/lib/server/` folder must never be imported from a client component.
It reads secrets and touches the filesystem.

## The session state machine

A session is always in exactly one state, and only listed transitions are
allowed. The table lives in `src/lib/session/machine.ts`.

```
CONSENT_PENDING
  -> STORY_INTAKE
       -> IDENTIFIER_WARNING_REVIEW  (only when identifiers were found)
       -> FOLLOW_UP_ROUND_1
       -> STRUCTURED_DRAFT_REVIEW    (when no questions are needed)
  FOLLOW_UP_ROUND_1 -> FOLLOW_UP_ROUND_2 | STRUCTURED_DRAFT_REVIEW
  FOLLOW_UP_ROUND_2 -> STRUCTURED_DRAFT_REVIEW
  STRUCTURED_DRAFT_REVIEW -> DECISION_PENDING
  DECISION_PENDING -> PRIVATE_RETAINED | SHARE_CONFIRMATION
  SHARE_CONFIRMATION -> LEAD_SHARED | PRIVATE_RETAINED
```

Every state can also move to `ENDED`, `DISCARDED` or `PAUSED`, and a failed step
moves to `FAILED_SAFELY`. Terminal states have no outgoing transitions.

Illegal transitions throw, so a bug in the UI cannot skip consent or reach
sharing without review.

## Question ceiling

Four constants, in `machine.ts`:

| Constant | Value |
| --- | --- |
| `MAX_QUESTION_ROUNDS` | 2 |
| `MAX_TOTAL_QUESTIONS` | 5 |
| `MAX_ROUND_1_QUESTIONS` | 3 |
| `MAX_ROUND_2_QUESTIONS` | 2 |

The ceiling is enforced on the server in `sessionEngine.ts`, not only requested
in the prompt. The engine trims whatever the AI returns and refuses a sixth
answer outright. See [security-and-guardrails.md](security-and-guardrails.md)
for the one place where the per-round limit is not yet applied.

## Data flow of one AI call

1. The browser posts an action to `/api/session/action`.
2. The route loads the session from the database by its signed cookie id.
3. The engine rebuilds the whole conversation from the stored session, because
   the AI has no memory of its own.
4. `aiStoryIntake.ts` sends the system prompt plus that transcript to RouteLLM.
5. The reply is parsed as JSON, with a fallback that extracts the first balanced
   object if the model wrapped it in prose.
6. The engine applies the result, transitions the state, and saves.

Nothing is saved until the AI call returns successfully. A failure leaves the
session exactly where it was and records the error message.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/session` | Create a session and set the signed cookie |
| `GET` | `/api/session/current` | Return the caller's session, or `null` |
| `POST` | `/api/session/action` | Apply one named action to the session |
| `GET` | `/api/feed` | List shared stories, requires an unlock |
| `POST` | `/api/feed` | Share a previously private story |
| `POST` | `/api/feed/unlock` | Exchange the newsroom code for an unlock |
| `POST` | `/api/feed/lock` | End the caller's unlock |
| `POST` | `/api/feed/touch` | Extend a live unlock |
| `POST` | `/api/feed/change-code` | Change the newsroom code |
| `POST` | `/api/private-vault/verify` | Check a vault password, issue a ticket |
| `POST` | `/api/private-vault/commit` | Store the new vault password hash |

All routes declare `runtime = "nodejs"` and `dynamic = "force-dynamic"`, because
they use Node APIs and must never be cached.

## Storage

One SQLite file, three tables:

| Table | Contents |
| --- | --- |
| `meta` | Salts, password hashes, timestamps. Never story content |
| `sessions` | One row per session, encrypted payload |
| `feed_stories` | One row per shared story, encrypted payload |

Every user-originated value is encrypted with AES-256-GCM before it is written.
Each ciphertext is bound to its own row id as additional authenticated data, so
a payload cannot be moved to a different row. Only ids and timestamps are
plaintext, so rows can be looked up and ordered.

The database is opened once per process and cached on `globalThis`, so a hot
reload does not open a second handle.

## The browser vault

Private stories never reach the server. They live in `localStorage`, encrypted
with a key derived from the storyteller's password using PBKDF2 (200,000
iterations, SHA-256) and AES-GCM. The key exists in memory only while the vault
is unlocked.

The server holds one thing: a salted scrypt hash of the password, used only to
authorise a password change. It cannot decrypt anything.

## Where to change what

| To change | Edit |
| --- | --- |
| Wording of the consent notice | `src/components/screens/ConsentScreen.tsx` and bump `CONSENT_NOTICE_VERSION` |
| AI behaviour and output schema | `src/lib/server/aiStoryIntake.ts` |
| Question limits | `src/lib/session/machine.ts` |
| What counts as an identifier | `src/lib/session/identifiers.ts` |
| Allowed state transitions | `src/lib/session/machine.ts` |
| Encryption and storage | `src/lib/server/db.ts` |
| Auto-lock timing | `src/lib/session/autoLock.ts` |
