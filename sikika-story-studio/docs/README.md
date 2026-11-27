# Sikika Story Studio — Documentation

Sikika Story Studio is a private, trauma-informed space where adults can develop
their own story in their own words. The app helps a storyteller structure a
narrative, notice details that could identify them, and decide what to keep,
save privately, or share as an unverified lead.

This folder is the full manual: how to install it, how to configure it, how to
use it, how to deploy it, and what protects the people using it.

## Read in this order

| Document | What it covers | Read it if you are |
| --- | --- | --- |
| [installation.md](installation.md) | Prerequisites, install, first run, production build | Setting the app up for the first time |
| [configuration.md](configuration.md) | Every environment variable and what it does | Preparing a machine or a server |
| [usage.md](usage.md) | The storyteller journey, screen by screen, plus the newsroom feed and private vault | Training facilitators or journalists |
| [deployment.md](deployment.md) | Choosing a host, deploying, checking it worked, rolling back | Putting the app online |
| [architecture.md](architecture.md) | How the pieces fit together: states, routes, storage | Maintaining or extending the code |
| [security-and-guardrails.md](security-and-guardrails.md) | The safety rules, what is enforced in code, and what is still open | Reviewing safety before a pilot |
| [troubleshooting.md](troubleshooting.md) | Known errors and what each one actually means | Something is broken |

## The one-paragraph version

The app is a Next.js 16 application. It stores sessions and shared stories in an
encrypted SQLite file on the server, keeps the storyteller's private vault
encrypted in their own browser, and calls an AI model through the Abacus.AI
RouteLLM endpoint to ask follow-up questions and structure a draft. It needs
Node 22.5 or newer, a writable disk, and four settings: a database key, a
session secret, an AI key, and a newsroom code.

## What this app is not

- It is not a publisher. Nothing is published automatically.
- It is not a journalist, a therapist, a lawyer, or an emergency service.
- It does not guarantee anonymity. Its identifier warnings are a prototype
  safeguard that catches common patterns, not every way a person can be
  recognised.
- It does not verify anything. Every lead it produces is marked
  "Unverified Story Lead — Requires Independent Reporting".

## Status

Prototype. The storyteller flow, private vault, and newsroom feed work end to
end. The journalist portal, accounts, multilingual support, and production-grade
de-identification are not built. See
[security-and-guardrails.md](security-and-guardrails.md) for the open items
before any live community deployment.
