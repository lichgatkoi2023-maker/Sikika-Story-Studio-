"use client";

import { useState } from "react";
import {
  deleteStory,
  hasVault,
  isVaultUnlockedThisSession,
  listStories,
  markVaultUnlocked,
  updateStory,
  verifyPassword,
  type PrivateStory,
} from "@/lib/session/privateStories";

function VaultGate({ onUnlock }: { onUnlock: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setChecking(true);
    const ok = await verifyPassword(password);
    setChecking(false);
    if (ok) {
      markVaultUnlocked();
      setError(null);
      onUnlock();
      return;
    }
    setError(
      "Password not recognized. If you forgot your password, we're unable to recover this story — you may need to start a new one.",
    );
  }

  return (
    <section aria-labelledby="private-gate-heading">
      <h1
        id="private-gate-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        My Private Stories
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        Enter your password to unlock the stories you chose to keep private on
        this device.
      </p>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-6 max-w-sm rounded-lg border border-stone-300 bg-white p-5"
      >
        <label
          htmlFor="private-password"
          className="block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Private stories password
        </label>
        <input
          id="private-password"
          type="password"
          autoComplete="off"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />
        {error ? (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={checking || !password}
          className="mt-4 w-full rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          {checking ? "Checking..." : "Unlock my stories"}
        </button>
      </form>
    </section>
  );
}

function EmptyVault() {
  return (
    <section aria-labelledby="private-empty-heading">
      <h1
        id="private-empty-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        My Private Stories
      </h1>
      <p className="mt-3 rounded-lg border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700">
        You have no private stories saved on this device yet. When you choose
        &quot;Keep it private&quot; for a draft, you will be asked to create a
        password, and the story will appear here.
      </p>
    </section>
  );
}

export function PrivateStoriesScreen() {
  const [vaultExists] = useState(() => hasVault());
  const [unlocked, setUnlocked] = useState(() => isVaultUnlockedThisSession());
  const [stories, setStories] = useState<PrivateStory[]>(() =>
    isVaultUnlockedThisSession() ? listStories() : [],
  );

  if (!vaultExists) return <EmptyVault />;
  if (!unlocked) {
    return (
      <VaultGate
        onUnlock={() => {
          setUnlocked(true);
          setStories(listStories());
        }}
      />
    );
  }

  return (
    <section aria-labelledby="private-list-heading">
      <h1
        id="private-list-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        My Private Stories
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        Saved only on this device. Nothing here has been shared with anyone
        unless you chose to share it below.
      </p>

      {stories.length === 0 ? (
        <p className="mt-6 rounded-lg border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700">
          No private stories saved yet.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {stories.map((story) => (
            <PrivateStoryCard
              key={story.id}
              story={story}
              onChange={() => setStories(listStories())}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function PrivateStoryCard({
  story,
  onChange,
}: {
  story: PrivateStory;
  onChange: () => void;
}) {
  const [mode, setMode] = useState<"collapsed" | "reading" | "editing">(
    "collapsed",
  );
  const [draftText, setDraftText] = useState(story.fullStory);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shared, setShared] = useState(Boolean(story.sharedAt));

  function handleSaveEdit() {
    updateStory(story.id, { fullStory: draftText });
    setMode("reading");
    onChange();
  }

  function handleDelete() {
    deleteStory(story.id);
    onChange();
  }

  async function handleShare() {
    setSharing(true);
    setShareError(null);
    try {
      const response = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: story.title, body: story.fullStory }),
      });
      if (!response.ok) {
        setShareError("We could not share this story. Please try again.");
        return;
      }
      updateStory(story.id, { sharedAt: new Date().toISOString() });
      setShared(true);
      onChange();
    } catch {
      setShareError(
        "We could not reach the server, so nothing was shared.",
      );
    } finally {
      setSharing(false);
    }
  }

  return (
    <article className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-lg font-bold text-[var(--sikika-navy)]">
        {story.title}
      </h2>
      <p className="mt-1 text-xs text-stone-500">
        Saved {new Date(story.createdAt).toLocaleDateString()}
        {story.updatedAt !== story.createdAt
          ? ` · Updated ${new Date(story.updatedAt).toLocaleDateString()}`
          : ""}
        {shared ? " · Shared with SIKIKA newsroom" : ""}
      </p>

      {mode === "editing" ? (
        <div className="mt-3">
          <textarea
            value={draftText}
            onChange={(event) => setDraftText(event.target.value)}
            rows={8}
            className="w-full rounded-md border border-stone-300 bg-white p-3 text-sm leading-relaxed text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSaveEdit}
              className="rounded-md bg-[var(--sikika-teal-dark)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftText(story.fullStory);
                setMode("reading");
              }}
              className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : mode === "reading" ? (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
          {story.fullStory || "—"}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-3">
        {mode === "collapsed" ? (
          <button
            type="button"
            onClick={() => setMode("reading")}
            className="text-sm font-semibold text-[var(--sikika-teal-dark)] hover:underline"
          >
            Open
          </button>
        ) : null}
        {mode !== "editing" ? (
          <button
            type="button"
            onClick={() => {
              setDraftText(story.fullStory);
              setMode("editing");
            }}
            className="text-sm font-semibold text-[var(--sikika-teal-dark)] hover:underline"
          >
            Continue editing
          </button>
        ) : null}
        {mode !== "collapsed" ? (
          <button
            type="button"
            onClick={() => setMode("collapsed")}
            className="text-sm font-medium text-stone-600 hover:underline"
          >
            Collapse
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void handleShare()}
          disabled={sharing || shared}
          className="text-sm font-semibold text-[var(--sikika-teal-dark)] hover:underline disabled:cursor-not-allowed disabled:text-stone-400 disabled:no-underline"
        >
          {shared ? "Already shared" : sharing ? "Sharing..." : "Share to SIKIKA feed"}
        </button>
        {confirmingDelete ? (
          <>
            <span className="text-sm text-stone-700">Delete this story?</span>
            <button
              type="button"
              onClick={handleDelete}
              className="text-sm font-semibold text-red-700 hover:underline"
            >
              Yes, delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="text-sm font-medium text-stone-600 hover:underline"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            Delete
          </button>
        )}
      </div>

      {shareError ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {shareError}
        </p>
      ) : null}
    </article>
  );
}
