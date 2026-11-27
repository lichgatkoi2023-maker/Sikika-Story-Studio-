"use client";

import { useEffect, useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import { MIN_NEWSROOM_CODE_LENGTH, type FeedStory } from "@/lib/session/types";
import { FEED_LOCKED_MESSAGE, LOCK_RULE_NOTE } from "@/lib/session/autoLock";

const CHANGE_CODE_NOTE =
  "Everyone on the Sikika team will need the new code. Share it only through a safe channel, not in notes, chats shared with others, or during demos.";

const CHANGE_CODE_SUCCESS =
  "The newsroom code was changed. The old code no longer works.";

function NewsroomGate() {
  const unlockFeed = useSessionStore((s) => s.unlockFeed);
  const autoLocked = useSessionStore((s) => s.feedAutoLocked);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setChecking(true);
    const ok = await unlockFeed(code);
    setChecking(false);
    if (ok) {
      setError(null);
      setCode("");
    } else {
      setError("That access code is not correct.");
    }
  }

  return (
    <section aria-labelledby="newsroom-gate-heading">
      <h1
        id="newsroom-gate-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Newsroom access required
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        The Community Stories Feed is an internal tool for SIKIKA Community
        Radio journalists, used during morning editorial meetings. Enter the
        newsroom access code to continue.
      </p>
      {autoLocked ? (
        <p
          role="status"
          className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
        >
          {FEED_LOCKED_MESSAGE}
        </p>
      ) : null}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-6 max-w-sm rounded-lg border border-stone-300 bg-white p-5"
      >
        <label
          htmlFor="newsroom-code"
          className="block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Newsroom access code
        </label>
        <input
          id="newsroom-code"
          type="password"
          autoComplete="off"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="mt-2 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />
        {error ? (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={checking || !code}
          className="mt-4 w-full rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          {checking ? "Checking..." : "Unlock feed"}
        </button>
      </form>
      <p className="mt-3 max-w-sm text-xs leading-relaxed text-stone-600">
        {LOCK_RULE_NOTE}
      </p>
    </section>
  );
}

function ChangeCodePanel() {
  const draft = useSessionStore((s) => s.newsroomCodeDraft);
  const interrupted = useSessionStore((s) => s.newsroomCodeDraftInterrupted);
  const setDraft = useSessionStore((s) => s.setNewsroomCodeDraft);
  const clearDraft = useSessionStore((s) => s.clearNewsroomCodeDraft);
  const changeNewsroomCode = useSessionStore((s) => s.changeNewsroomCode);

  const [open, setOpen] = useState(draft !== null);
  const [currentCode, setCurrentCode] = useState(draft?.currentCode ?? "");
  const [newCode, setNewCode] = useState(draft?.newCode ?? "");
  const [confirmCode, setConfirmCode] = useState(draft?.confirmCode ?? "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  function remember(next: {
    currentCode: string;
    newCode: string;
    confirmCode: string;
  }) {
    setDraft(next);
  }

  function close() {
    clearDraft();
    setOpen(false);
    setError(null);
    setSuccess(false);
    setCurrentCode("");
    setNewCode("");
    setConfirmCode("");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    if (newCode.length < MIN_NEWSROOM_CODE_LENGTH) {
      setError(`Use at least ${MIN_NEWSROOM_CODE_LENGTH} characters.`);
      return;
    }
    if (newCode !== confirmCode) {
      setError("The two new codes do not match.");
      return;
    }
    if (newCode === currentCode) {
      setError("The new code must be different from the current one.");
      return;
    }

    setBusy(true);
    const result = await changeNewsroomCode({
      currentCode,
      newCode,
      confirmCode,
    });
    setBusy(false);

    if (!result.ok) {
      setError(
        result.retryAfterSeconds
          ? `${result.error ?? "That code could not be changed."} Try again in ${result.retryAfterSeconds} seconds.`
          : result.error ?? "That code could not be changed.",
      );
      return;
    }

    setCurrentCode("");
    setNewCode("");
    setConfirmCode("");
    setSuccess(true);
  }

  if (!open) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Change newsroom code
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="mt-4 rounded-lg border border-stone-300 bg-white p-5"
    >
      <p className="text-sm font-semibold text-[var(--sikika-navy)]">
        Change the newsroom access code
      </p>

      {interrupted ? (
        <p
          role="status"
          className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
        >
          The feed was locked while you were filling this in. What you typed
          was kept in this tab only, and nothing was changed yet.
        </p>
      ) : null}

      <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
        {CHANGE_CODE_NOTE}
      </p>

      <label
        htmlFor="change-current-code"
        className="mt-4 block text-sm font-medium text-stone-800"
      >
        Current code
      </label>
      <input
        id="change-current-code"
        type="password"
        autoComplete="off"
        value={currentCode}
        onChange={(event) => {
          setCurrentCode(event.target.value);
          remember({
            currentCode: event.target.value,
            newCode,
            confirmCode,
          });
        }}
        className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
      />

      <label
        htmlFor="change-new-code"
        className="mt-3 block text-sm font-medium text-stone-800"
      >
        New code ({MIN_NEWSROOM_CODE_LENGTH}+ characters)
      </label>
      <input
        id="change-new-code"
        type="password"
        autoComplete="off"
        minLength={MIN_NEWSROOM_CODE_LENGTH}
        value={newCode}
        onChange={(event) => {
          setNewCode(event.target.value);
          remember({
            currentCode,
            newCode: event.target.value,
            confirmCode,
          });
        }}
        className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
      />

      <label
        htmlFor="change-confirm-code"
        className="mt-3 block text-sm font-medium text-stone-800"
      >
        Confirm new code
      </label>
      <input
        id="change-confirm-code"
        type="password"
        autoComplete="off"
        value={confirmCode}
        onChange={(event) => {
          setConfirmCode(event.target.value);
          remember({
            currentCode,
            newCode,
            confirmCode: event.target.value,
          });
        }}
        className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
      />

      {error ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      {success ? (
        <p
          role="status"
          className="mt-2 rounded-md border border-[var(--sikika-border-teal)] bg-[var(--sikika-mint)] p-3 text-sm leading-relaxed text-[var(--sikika-navy)]"
        >
          {CHANGE_CODE_SUCCESS}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy || !currentCode || !newCode || !confirmCode}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Changing..." : "Change code"}
        </button>
        <button
          type="button"
          onClick={close}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function FeedScreen() {
  const feed = useSessionStore((s) => s.feed);
  const loadFeed = useSessionStore((s) => s.loadFeed);
  const unlocked = useSessionStore((s) => s.feedUnlocked);

  useEffect(() => {
    if (unlocked) void loadFeed();
  }, [unlocked, loadFeed]);

  if (!unlocked) {
    return <NewsroomGate />;
  }

  return (
    <section aria-labelledby="feed-heading">
      <h1
        id="feed-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Community Stories Feed
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        Internal newsroom tool — story leads for SIKIKA journalists&apos;
        morning editorial meetings. Stories that storytellers chose to share
        in this demo. Nothing here was published automatically.
      </p>

      <ChangeCodePanel />

      {feed.length === 0 ? (
        <p className="mt-6 rounded-lg border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700">
          No stories have been shared yet. When a storyteller chooses to share,
          their story appears here.
        </p>
      ) : (
        <div className="mt-6 space-y-6">
          
          {feed.map((story) => (
            <FeedStoryCard key={story.id} story={story} />
          ))}
        </div>
      )}
    </section>
  );
}

function FeedStoryCard({ story }: { story: FeedStory }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-lg font-bold text-[var(--sikika-navy)]">
        {story.title}
      </h2>
      <p className="mt-1 text-xs text-stone-500">
        {new Date(story.sharedAt).toLocaleDateString()} ·{" "}
        {story.readingMinutes} min read
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <span className="inline-block rounded-full border border-stone-300 px-3 py-1 text-xs font-medium text-stone-600">
          {story.label}
        </span>
        {story.isAnonymous ? (
          <span className="inline-block rounded-full border border-stone-400 bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
            Anonymous lead — no contact permitted
          </span>
        ) : (
          <span className="inline-block rounded-full border border-[var(--sikika-teal-dark)] bg-[color:var(--sikika-teal)]/10 px-3 py-1 text-xs font-semibold text-[var(--sikika-teal-dark)]">
            Storyteller open to follow-up contact
          </span>
        )}
      </div>

      {!expanded ? (
        <p className="mt-3 text-sm leading-relaxed text-stone-700">
          {story.excerpt || "No preview available."}
        </p>
      ) : (
        <>
          {story.contactRequested && story.contactInfo ? (
            <p className="mt-3 text-xs font-medium text-stone-700">
              Contact provided by storyteller: {story.contactInfo}
            </p>
          ) : null}
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
            {story.body}
          </p>
        </>
      )}

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        className="mt-3 text-sm font-semibold text-[var(--sikika-teal-dark)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
      >
        {expanded ? "Show less" : "Read Full Story"}
      </button>
    </article>
  );
}
