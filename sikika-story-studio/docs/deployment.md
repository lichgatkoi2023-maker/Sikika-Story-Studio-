# Deployment

How to put Sikika Story Studio online, and how to check it actually works.

## What the host must provide

Three requirements decide everything else:

1. **Node.js 22.5 or newer.** The database uses `node:sqlite`, which does not
   exist in earlier versions. On an older runtime the app builds and then fails
   on every session request.
2. **A writable disk that persists across restarts.** Sessions and shared
   stories live in an encrypted SQLite file. If the disk is wiped on redeploy,
   every session and every shared story is lost.
3. **Long-running server processes.** The app keeps small in-memory maps for
   feed unlocks, vault tickets and rate limits. They are rebuilt on restart, but
   the app expects a normal server, not a function that is frozen between
   requests.

Because of requirement 2, a serverless platform with a read-only filesystem is
not a suitable host for this build. A virtual server, a container with a volume,
or a platform with an attached persistent disk is.

## Option A — a virtual server (recommended)

Any Ubuntu 24.04 server with Node 22 works.

```bash
# 1. Install Node 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version   # must be v22.5.0 or newer

# 2. Get the code
sudo mkdir -p /srv/sikika && sudo chown "$USER" /srv/sikika
git clone https://github.com/lichgatkoi2023-maker/Sikika-Story-Studio-.git /srv/sikika
cd /srv/sikika/sikika-story-studio

# 3. Install and build
npm ci
npm run build
```

Create `/srv/sikika/sikika-story-studio/.env.local` with the four required
settings from [configuration.md](configuration.md), and set
`SIKIKA_DB_PATH=/srv/sikika/data/sikika.db` so the database sits outside the
code folder and survives a redeploy.

```bash
mkdir -p /srv/sikika/data
```

Run it under a process manager so it restarts after a reboot:

```bash
sudo npm install -g pm2
cd /srv/sikika/sikika-story-studio
pm2 start npm --name sikika -- start
pm2 save
pm2 startup
```

Put a reverse proxy in front of it for TLS. Caddy is the shortest path:

```
sikika.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

TLS is not optional. Story text crosses the network, and the session cookie is
marked `secure` in production, so it will not be sent over plain HTTP.

## Option B — a container with a volume

Build from the project folder:

```dockerfile
FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
ENV SIKIKA_DB_PATH=/data/sikika.db
EXPOSE 3000
CMD ["npm", "start"]
```

Run it with a named volume mounted at `/data`, and pass the four required
settings as environment variables. Without the volume, every redeploy starts
from an empty database.

## Option C — a platform with a persistent disk

Render, Railway and similar platforms work if you attach a disk and point
`SIKIKA_DB_PATH` at it. Set the Node version to 22 or newer in the platform's
settings, because the default may be older.

Do not use a temporary path such as `/tmp` for the database on a platform that
clears it. The app will start and appear healthy, then lose everything.

## Deploy checklist

Before the first deploy:

- [ ] `node --version` on the host is 22.5 or newer
- [ ] `SIKIKA_DB_KEY` is set and backed up somewhere separate
- [ ] `SESSION_SECRET` is set and differs from `SIKIKA_DB_KEY`
- [ ] `ABACUS_API_KEY` is set
- [ ] `NEWSROOM_PIN` is set to at least 10 characters
- [ ] `SIKIKA_DB_PATH` points at a persistent, writable folder
- [ ] TLS is terminated in front of the app
- [ ] `.env.local` is not in the repository

After every deploy:

- [ ] The home page loads over HTTPS
- [ ] **Begin my story** works and follow-up questions arrive
- [ ] The newsroom feed rejects a wrong code and accepts the right one
- [ ] A restart of the app does not lose an existing session
- [ ] The server log shows no `SIKIKA_DB_KEY is required` or
      `SESSION_SECRET is not set`

The second and third checks are the ones that catch a broken deployment. A page
that loads proves only that the process started.

## Verifying a deployment from the command line

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://sikika.example.org
curl -s -X POST https://sikika.example.org/api/session -w '\nHTTP:%{http_code}\n'
```

The first should print `200`. The second should print `201` and a session
object. A `500` on the second call means the server cannot open its database or
sign a cookie — see [troubleshooting.md](troubleshooting.md).

## Rolling back

```bash
cd /srv/sikika/sikika-story-studio
git log --oneline -5
git checkout <previous-commit>
npm ci && npm run build
pm2 restart sikika
```

The database file is not touched by a rollback, so existing sessions survive as
long as `SIKIKA_DB_KEY` is unchanged.

## Backups

Back up two things together, or neither is useful:

1. The database file at `SIKIKA_DB_PATH`.
2. The value of `SIKIKA_DB_KEY`.

A copy of the database without the key is unreadable. A copy of the key without
the database is useless. Store them separately, and never in the repository.

## What is not covered here

There is no `vercel.json`, `Dockerfile` or CI pipeline in the repository yet.
The container recipe above is a starting point, not a tested artefact. Nothing
in this document has been run against a live host from this machine.
