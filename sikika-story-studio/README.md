# Sikika Story Studio

A private, trauma-informed space where adults can develop their own story in
their own words. The app helps a storyteller structure a narrative, notice
details that could identify them, and decide what to keep, save privately, or
share as an unverified lead.

Built for SIKIKA Community Radio, Kakuma.

## Quick start

Requires Node 22.5 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the four required values
npm run dev
```

Open <http://localhost:3000>.

## Documentation

Full manual in [`docs/`](docs/README.md):

| Document | Covers |
| --- | --- |
| [Installation](docs/installation.md) | Prerequisites, install, first run, production build |
| [Configuration](docs/configuration.md) | Every environment variable and what it does |
| [Usage](docs/usage.md) | The storyteller journey, the vault, the newsroom feed |
| [Deployment](docs/deployment.md) | Host requirements, deploying, checking, rolling back |
| [Architecture](docs/architecture.md) | States, routes, storage, where to change what |
| [Security and guardrails](docs/security-and-guardrails.md) | Safety rules, what is enforced, what is open |
| [Troubleshooting](docs/troubleshooting.md) | Known errors and what they mean |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## What it does

- A consent and safety notice before anything is collected.
- Free-text story intake in the storyteller's own words.
- Identifier warnings for phone numbers, addresses, case numbers, camp zones,
  named facilities and possible names. Nothing is changed without consent.
- At most two rounds and five follow-up questions, then a hard stop.
- A structured draft the storyteller edits before anything else happens.
- Two outcomes: keep it private in a password-locked browser vault, or share a
  sanitised lead sheet marked "Unverified Story Lead — Requires Independent
  Reporting".

## What it is not

Not a publisher, not a journalist, not a therapist, not a lawyer, not an
emergency service. It does not guarantee anonymity, and it does not verify
anything. See
[security-and-guardrails.md](docs/security-and-guardrails.md) before any live
community deployment.

## Status

Prototype. The storyteller flow, private vault and newsroom feed work end to
end. The journalist portal, accounts, multilingual support and production-grade
de-identification are not built.
