"use client";

import { useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import {
  MAX_USERNAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  addStory,
  createVault,
  hasVault,
  isVaultUnlocked,
  unlockVault,
} from "@/lib/session/privateStories";

type KeepPrivateMode = "idle" | "create-password" | "enter-password";

function KeepPrivateFlow() {
  const keepPrivate = useSessionStore((s) => s.keepPrivate);
  const fullStory = useSessionStore((s) => s.fullStory);
  const aiDraftTitle = useSessionStore((s) => s.aiDraftTitle);

  const [mode, setMode] = useState<KeepPrivateMode>("idle");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function saveAndAdvance() {
    addStory({ title: aiDraftTitle?.trim() || "Untitled story", fullStory });
    void keepPrivate();
  }

  function handleKeepPrivateClick() {
    setError(null);
    if (isVaultUnlocked()) {
      saveAndAdvance();
      return;
    }
    setMode(hasVault() ? "enter-password" : "create-password");
  }

  async function handleCreatePassword(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const result = await createVault(username, password);
    setBusy(false);
    if (!result.ok) {
      if (result.reason === "username_taken") {
        setMode("enter-password");
        setConfirmPassword("");
      }
      setError(result.message);
      return;
    }
    saveAndAdvance();
  }

  async function handleEnterPassword(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const result = await unlockVault(username, password);
    setBusy(false);
    if (!result.ok) {
      setError(
        result.retryAfterSeconds
          ? `${result.message} Try again in ${result.retryAfterSeconds} seconds.`
          : result.message,
      );
      return;
    }
    saveAndAdvance();
  }

  if (mode === "create-password") {
    return (
      <form
        onSubmit={(event) => void handleCreatePassword(event)}
        className="mt-4 rounded-lg border border-stone-300 bg-white p-5"
      >
        <p className="text-sm font-semibold text-[var(--sikika-navy)]">
          Create a password to lock your private story.
        </p>
        <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
          Choose a username and a password to lock your private story. You will
          need both to open it again, so keep them safe. If you forget the
          password, we cannot recover your story — there is no reset option. If
          someone else learns both, they can access your saved stories.
        </p>

        <label
          htmlFor="new-private-username"
          className="mt-4 block text-sm font-medium text-stone-800"
        >
          Your username (1–{MAX_USERNAME_LENGTH} characters)
        </label>
        <input
          id="new-private-username"
          type="text"
          autoComplete="username"
          maxLength={MAX_USERNAME_LENGTH}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />

        <label
          htmlFor="new-private-password"
          className="mt-3 block text-sm font-medium text-stone-800"
        >
          New password ({MIN_PASSWORD_LENGTH}+ characters)
        </label>
        <input
          id="new-private-password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />

        <label
          htmlFor="confirm-private-password"
          className="mt-3 block text-sm font-medium text-stone-800"
        >
          Confirm password
        </label>
        <input
          id="confirm-private-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />

        {error ? (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy || !username || !password || !confirmPassword}
            className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Saving..." : "Set password and save privately"}
          </button>
          <button
            type="button"
            onClick={() => setMode("idle")}
            className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (mode === "enter-password") {
    return (
      <form
        onSubmit={(event) => void handleEnterPassword(event)}
        className="mt-4 rounded-lg border border-stone-300 bg-white p-5"
      >
        <label
          htmlFor="unlock-private-username"
          className="block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Your username
        </label>
        <input
          id="unlock-private-username"
          type="text"
          autoComplete="username"
          maxLength={MAX_USERNAME_LENGTH}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="mt-2 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />

        <label
          htmlFor="unlock-private-password"
          className="mt-3 block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Enter your private stories password to save this story
        </label>
        <input
          id="unlock-private-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />
        {error ? (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy || !username || !password}
            className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Checking..." : "Unlock and save"}
          </button>
          <button
            type="button"
            onClick={() => setMode("idle")}
            className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={handleKeepPrivateClick}
      className="mt-4 w-full rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] sm:w-auto"
    >
      Keep my story private
    </button>
  );
}

export function DecisionScreen() {
  const openShareConfirmation = useSessionStore((s) => s.openShareConfirmation);
  const pause = useSessionStore((s) => s.pause);

  return (
    <section aria-labelledby="decision-heading">
      <h1
        id="decision-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        What would you like to do with your story?
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        There is no wrong choice here, and you can change your mind later. If you
        do nothing, your story stays private.
      </p>

      <div className="mt-6 rounded-lg border-2 border-stone-900 bg-white p-5">
        <h2 className="text-base font-semibold text-[var(--sikika-navy)]">
          Keep it private
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          Your story stays with you. It is not sent to any journalist, and it is
          not published anywhere. You will lock it with a password of your own
          choosing and can find it later under &quot;My Private Stories&quot;.
        </p>
        <KeepPrivateFlow />
      </div>

      <div className="mt-4 rounded-lg border border-stone-300 bg-white p-5">
        <h2 className="text-base font-semibold text-[var(--sikika-navy)]">
          Share a lead with verified journalists
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          This is a separate, deliberate step. It sends a short, sanitised lead
          sheet — not your full draft — to journalists who have been verified by
          Sikika. You will be asked to confirm again before anything is sent.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-stone-700">
          <li>Your private draft is not shared.</li>
          <li>Your name and contact details are not shared by default.</li>
          <li>
            The lead is marked unverified and requires independent reporting.
          </li>
          <li>Nothing is published by this tool.</li>
        </ul>
        <button
          type="button"
          onClick={() => void openShareConfirmation()}
          className="mt-4 w-full rounded-md border border-stone-400 bg-white px-5 py-3 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] sm:w-auto"
        >
          Review sharing options
        </button>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => void pause()}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Decide later — save and pause
        </button>
      </div>
    </section>
  );
}
