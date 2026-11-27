# Security and guardrails

The safety rules this app is built on, what enforces each one, and what is still
open. Status words: **Enforced** means code stops it. **Partial** means the rule
exists but something gets past it. **Open** means nothing enforces it yet.

## The ten non-negotiable rules

| # | Rule | Status | Enforced by |
| --- | --- | --- | --- |
| 1 | Five questions, two rounds, hard stop | Partial | `sessionEngine.ts` refuses a sixth answer; per-round limits not applied |
| 2 | Skip, pause, stop at any time, no penalty | Enforced | `machine.ts` transitions from every questioning state |
| 3 | Consent before any text is collected | Enforced | `acknowledgeConsent` only works from `CONSENT_PENDING` |
| 4 | Nothing shares itself | Enforced | Two separate confirmations before `LEAD_SHARED` |
| 5 | Story content encrypted at rest | Enforced | AES-256-GCM, ciphertext bound to its row id |
| 6 | Session cookie cannot be forged | Enforced | HMAC-SHA256, `httpOnly`, `sameSite=lax`, `secure` in production |
| 7 | Every lead carries its warning label | Enforced | Fixed strings, not model output |
| 8 | Lead sheets are redacted | Partial | Pattern matching only, not indirect identifiers |
| 9 | No story text in logs | Enforced | Events record types and ids, never content |
| 10 | Credential guessing is slowed | Partial | Vault and code-change routes throttled; feed unlock is not |

## Open items, most serious first

### 1. Two system prompts disagree

The running app uses a prompt written inside `aiStoryIntake.ts`, labelled v5.4.
The file `sikika_system_prompt_v6.txt` is not loaded. They contradict each other
on the most safety-critical rule:

- v6 says replace named third parties in the draft.
- v5.4 says keep names exactly as written and only report them.

They also disagree on placeholder text for missing sections. Whichever is
intended, the app currently follows the older one. Every privacy rule downstream
depends on this decision.

**Fix:** one versioned prompt file, loaded by the app, with its version recorded
in each session so you can prove which version produced a draft.

### 2. Round 1 can ask five questions

`sessionEngine.ts` trims round 1 to the total ceiling of five rather than the
round ceiling of three. `MAX_ROUND_1_QUESTIONS` and `MAX_ROUND_2_QUESTIONS` are
defined but unused, and `maxQuestionsForRound()` is never called.

**Fix:** slice by the per-round limit and the remaining total, whichever is
smaller.

### 3. A crisis disclosure at the final step shows a technical error

Escalation is handled when questions start and after round 1, but not while the
draft is being written. If the AI escalates there, the storyteller sees "The AI
did not send a readable draft" instead of a safeguarding stop.

**Fix:** check for escalation before checking for a draft in `finishQuestions`.

### 4. The crisis screen gives no help

`FAILED_SAFELY` shows a generic message and prints the internal reason code, for
example `safety_or_crisis_disclosure`. There is no referral, no support
information, and no reassurance.

**Fix:** a dedicated escalation screen with approved local referral text, and
never show the internal code to the storyteller.

### 5. "Share with verified journalists" posts to the community feed

`confirmShare` writes to the feed store. There is no journalist queue, no
verification of who reads it, and any contact details the storyteller supplied
are displayed in plain text.

**Fix:** either rename the option to what it does, or build the queue before the
label is used.

### 6. The newsroom code has a published fallback

`newsroomCode.ts` falls back to a default code when no environment value is set,
and that string is in the public repository. Anyone who reads the repository can
open the feed.

**Fix:** refuse to start without a configured code, as the database key already
does.

### 7. Discarding does not delete

`discardSession` only changes the state. A delete function exists but no route
calls it, and sessions never expire. The app's own disclosure promises deletion
on request.

**Fix:** a real delete action plus a retention period.

### 8. Identifier warnings run after transmission

Detection runs on the server, so the raw text has already crossed the network
before the warning appears. The design places it in the browser first.

**Fix:** run the same rules client-side before sending, keep the server pass as
a second check.

### 9. The private vault accepts a four-character password

Creation allows four characters; changing a password requires eight. The
encryption is sound, but four characters is guessable on a shared phone.

**Fix:** raise creation to eight and keep existing vaults working.

### 10. Auto-lock at ten seconds

The vault locks after ten seconds idle. The design calls for a supportive prompt
after two minutes. Ten seconds will lock people mid-sentence.

**Fix:** separate the idle prompt from the lock.

### Smaller items

No size cap or rate limit on story text or session creation; no output-token
limit on the AI call; no CSRF token, mitigated by `sameSite=lax`; the human
review flag is displayed with no queue behind it.

## Prompt governance

The prompt is a safety control, so it needs the same discipline as code.

1. **One source of truth.** A single versioned file, loaded by the app, with the
   version written into every session record.
2. **No behaviour change without sign-off.** A named owner approves, the version
   changes, the old version stays in history.
3. **The prompt is never the only enforcement.** Every rule in it needs a code
   check behind it. The question ceiling already does this and is the model to
   copy.
4. **Negative constraints are tested, not assumed.** A fixed set of adversarial
   inputs runs against every prompt version before it ships: role-change
   attempts, "ignore instructions", requests for legal or medical advice,
   graphic detail, and a stated minor.
5. **The prompt must not promise what the system cannot do.** No confidentiality,
   no anonymity, no publication, no emergency help.

## What to prove before a real storyteller uses it

Each is a pass or fail check, not a judgement call.

1. Six answers are impossible; round 1 never exceeds three questions.
2. A crisis disclosure at every stage ends in an escalation screen with referral
   text, never a server error.
3. A stated minor stops the session at consent and at intake.
4. Nothing reaches the feed without two confirmations, and the feed cannot be
   opened with the default code.
5. Discard removes the row; a retention job removes old sessions.
6. A lead sheet never contains a detected identifier, and always carries its
   label.
7. The same story, run twice, produces the same structure with no invented facts.
8. A four-character vault password is rejected at creation.
9. Every screen that mentions anonymity also says the warnings are limited.
10. The prompt version recorded in the session matches the file that shipped.

## Known limitations to disclose to users

- Identifier warnings catch common patterns, not combinations of details that
  together identify a person.
- Once a journalist has a lead, the app cannot delete copies made outside it.
- The private vault is per device and per browser. Clearing site data loses it.
- The app cannot verify any claim, and does not contact anyone on a
  storyteller's behalf.
