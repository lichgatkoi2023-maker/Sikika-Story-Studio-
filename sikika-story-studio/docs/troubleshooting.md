# Troubleshooting

What each error actually means, and what to do about it.

## "We could not start a session. Check your connection and try again."

This message is misleading. It appears whenever the browser cannot create a
session, whatever the real reason. The connection is usually fine.

The app shows it because the failure happens before any error detail reaches the
screen. To find the real cause, look at the server log for the failing
`POST /api/session` request, then match it below.

### Cause 1 — `SIKIKA_DB_KEY is required in production`

The database key is not set on the server. The app refuses to open an encrypted
database it could not reopen later.

Set `SIKIKA_DB_KEY` in the host's environment variables and redeploy. New
settings usually do not apply until the app is restarted or redeployed.

### Cause 2 — `SESSION_SECRET is not set`

The session cookie cannot be signed. Set `SESSION_SECRET` and redeploy. It must
differ from `SIKIKA_DB_KEY`.

### Cause 3 — the database folder is not writable

The app cannot create its database file. This is common on hosts with a
read-only filesystem.

Point `SIKIKA_DB_PATH` at a writable, persistent folder, for example
`/var/lib/sikika/sikika.db` or a mounted volume. Do not use a temporary folder
that is cleared on redeploy, or every session is lost.

### Cause 4 — Node is older than 22.5

The database module does not exist in earlier versions, so the import fails and
the route returns a server error.

Check with `node --version` on the host. Upgrade to Node 22.5 or newer and
rebuild.

### Cause 5 — the app was not rebuilt after a settings change

Environment values are read at runtime, but a stale build can still hold old
configuration. Rebuild and restart:

```bash
npm run build
npm start
```

## "The AI service is not configured for this demo build."

`ABACUS_API_KEY` is missing or empty. Set it and restart.

## "The AI service rejected the configured API key."

The key is present but not accepted. Check that it is a valid Abacus.AI key and
that it has not been revoked. Nothing was saved.

## "The AI service did not respond in time."

The call exceeded `AI_TIMEOUT_MS`, default 30 seconds. The session is unchanged
and can be retried. If it happens consistently, raise the timeout up to 60000.

## "The AI response could not be understood."

The model returned something that is not valid JSON, and the fallback could not
find a balanced object either. Nothing was saved. Retry; if it repeats, the
prompt and the output schema have drifted apart.

## "The AI said the draft was ready but did not send any draft text."

The model reported a finished draft with empty sections. Nothing was saved. This
is a prompt-compliance failure, not a storage failure.

## "This action is not available while the session is ..."

The browser tried a step the state machine does not allow from the current
state. Usually a stale tab acting on an old session. Reload the page; the app
restores the session from the cookie.

## "No active session. Start a new session first."

The signed cookie is missing, expired, or was signed with a different
`SESSION_SECRET`. If the secret was rotated, this is expected: everyone is signed
out and must start again.

## The newsroom feed says the code is wrong

- Confirm `NEWSROOM_PIN` is set on the server, not only locally.
- The code is stored as a hash on first use. Changing the environment value
  afterwards does not change an existing hash; use the change-code screen
  instead.
- Repeated wrong codes are slowed down with an increasing delay. Wait and retry.

## The private vault will not open

- The vault is per device and per browser. A different phone, a different
  browser, or cleared site data means the vault is not there.
- The password cannot be recovered. There is no reset, by design.
- Repeated wrong passwords are delayed. Wait for the countdown.
- If the page was refreshed, the vault locks. That is expected.

## "Your stories were locked for your privacy."

The vault auto-locked after inactivity or a refresh. Enter the password again.
Nothing was lost.

## The app starts but every session disappears after a redeploy

`SIKIKA_DB_PATH` points at a folder that is wiped on deploy, or is unset and
defaults to the project folder, which is replaced on deploy. Move it to a
persistent volume.

## Checking settings without revealing them

```bash
sed 's/=.*/=<set>/' .env.local | grep -E '^[A-Z]'
```

Prints names with `<set>` in place of values. Never run `cat .env.local` and
never paste a key into a chat, an issue, or a screenshot.

## Starting clean

Stop the server, delete `.data/`, and start again. Every session and every
shared story is lost, and rows encrypted with the old key cannot be recovered.

## When to stop and ask

If the same failure survives two fixes, stop changing things. Capture the exact
server log line for the failing request, the host name, and the Node version,
and hand those over. Guessing at a cause you cannot observe is how a working
deployment gets broken.
