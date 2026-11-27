# Using the app

This is the screen-by-screen guide. It is written for whoever trains
storytellers, facilitators and journalists.

## The three kinds of user

| User | What they do | Where |
| --- | --- | --- |
| Storyteller | Writes their own story, answers or skips questions, reviews the draft, decides what happens to it | The main flow |
| Facilitator | Types on a storyteller's behalf and reads every prompt back aloud. Never decides anything for them | The main flow, shared screen |
| Journalist | Reads unverified leads in the newsroom feed | The feed, behind the newsroom code |

## The storyteller journey

The app moves through a fixed sequence of states. A storyteller cannot skip
ahead, and cannot reach a sharing step without passing the review step.

### 1. Consent

Two checkboxes: the notice, and a confirmation of 18 or older. Both are
required. The notice states plainly that the AI organises rather than writes,
that nothing is shared unless chosen, that every question can be skipped, that
nothing auto-publishes, and that identifier warnings are limited and do not
guarantee anonymity.

The notice version is recorded with the acknowledgement, so you can prove later
which wording a person agreed to.

**Cancel / exit** is available here and ends the session without collecting
anything.

### 2. Your story

One free-text box. No prompts about what to include. The storyteller leads.

They can pause here and come back. Nothing is sent to the AI until they press
continue.

### 3. Identifier warning

If the text contains something that looks like a phone number, an email
address, a case number, a camp block or zone, an exact address, a named clinic
or school, a named location, or a possible person's name, the app lists what it
found and asks what to do.

Three choices:

- **Go back and edit** — return to the text and change it themselves.
- **Continue without changing anything** — send the words exactly as written.
- **Pause** — come back later.

Nothing is ever removed or altered automatically. The screen also says, in
plain words, that a single detail removed is not enough, because several small
details together can still identify a person.

If the AI separately noticed something identifying, that is shown here too, as
a note rather than an action.

### 4. Follow-up questions

At most two rounds, and at most five questions in total.

- Round 1: one to three questions.
- Round 2: one or two questions, only if gaps remain.
- After that, questioning stops automatically and the draft is written.

Every question can be **skipped**, and skipping is recorded as a skip rather
than as an answer. Skipping never blocks progress and never asks the question
again.

If the AI decides the story is already complete, it goes straight to the draft
and asks nothing.

### 5. Draft review

The story is returned as one editable narrative, in the storyteller's own
voice, organised across five parts: orientation, complication, response,
resolution, reflection.

The storyteller edits it directly in the box. This is the primary quality gate:
they are the only authority on whether the draft represents their experience.

If the AI flagged the story for human review — a crisis disclosure, a named
third-party allegation, or a stated minor — a note appears here saying a human
reviewer would look at it and that nothing is shared automatically.

### 6. Decision

Two routes, and doing nothing keeps the story private.

**Keep it private** — saved to the storyteller's own vault, locked with a
password they choose. It is not sent to any journalist and not published.

**Share a lead with verified journalists** — a separate, deliberate step. It
sends a short sanitised lead sheet, not the full draft, and asks for a second
confirmation.

**Decide later — save and pause** is also available.

### 7. Share confirmation

A second checkbox, listing exactly what will be sent and what will not.

Sent: a short lead sheet, the label "Unverified Story Lead — Requires
Independent Reporting", and a note that it is AI-assisted and not editorially
verified.

Not sent: the private draft, the storyteller's name or contact details unless
they add them, and any promise that a journalist will report on it.

The screen also states that sharing does not guarantee follow-up and does not
guarantee anonymity, and that keeping it private is a complete outcome.

### 8. Outcome

One of: private, lead shared, paused, ended, discarded, or stopped safely.

A paused session can be resumed from where it stopped. A stopped-safely session
explains that the step could not be completed and that nothing was shared.

## The private vault

Stories kept private live in the storyteller's own browser, not on the server.
The vault is encrypted with a key derived from their password.

- A username identifies the vault on that device. Several vaults can exist on
  one device, and the app never lists who has one.
- The password cannot be recovered. There is no reset, because a reset would
  mean the app could read the stories without the password.
- The vault locks after a short period of inactivity and whenever the page is
  refreshed. Unlocking requires the password again.
- Repeated wrong passwords are slowed down with an increasing delay.
- Changing the password re-encrypts the vault and requires the current password
  twice: once in the browser, once against a server-side hash.

Because the vault is per device and per browser, clearing site data or switching
phones loses access. Tell storytellers this before they rely on it.

## The newsroom feed

The feed holds stories a storyteller chose to share. It is locked behind the
newsroom code.

- The code is checked on the server and stored as a hash, never as text.
- An unlock lasts a short time and then expires, and the feed re-locks.
- Changing the code signs out every other unlocked session.
- Every entry carries the "Unverified Story Lead — Requires Independent
  Reporting" label.

Journalists must treat every entry as a lead to verify, not as reporting. The
app does not check whether a claim is true, and it does not contact anyone on
the storyteller's behalf.

## What the app will not do

- It will not publish anything by itself.
- It will not share a draft, only a lead sheet.
- It will not remove a storyteller's words without their explicit choice.
- It will not promise anonymity, safety, publication, or follow-up.
- It will not give legal, medical, psychological, or migration advice.
- It will not provide emergency help.

## Facilitated sessions

When a facilitator types for a storyteller:

1. Read every prompt and every AI output aloud, in the storyteller's own words.
2. Let the storyteller decide every skip, every edit, and every sharing choice.
3. Never make the sharing decision for them.
4. Keep no offline notes, no recordings, and no identifiers from the session.

The account and the final consent belong to the storyteller at all times.
