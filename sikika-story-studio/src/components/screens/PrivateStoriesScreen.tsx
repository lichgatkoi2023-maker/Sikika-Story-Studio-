"use client";

import { useReducer, useState } from "react";
import {
  CHANGE_PASSWORD_INTERRUPTED,
  CHANGE_PASSWORD_SUCCESS,
  CHANGE_PASSWORD_WARNING,
  MAX_USERNAME_LENGTH,
  MIN_CHANGE_PASSWORD_LENGTH,
  attachLegacyVault,
  changeVaultPassword,
  clearChangePasswordDraft,
  clearPendingEdit,
  currentUsername,
  deleteStory,
  getChangePasswordDraft,
  getPendingEdit,
  hasLegacyVault,
  isChangePasswordDraftInterrupted,
  listStories,
  setChangePasswordDraft,
  setPendingEdit,
  unlockVault,
  updateStory,
  useVaultState,
  vaultCount,
  type PrivateStory,
} from "@/lib/session/privateStories";
import { LOCK_RULE_NOTE, VAULT_LOCKED_MESSAGE } from "@/lib/session/autoLock";

function VaultGate() {
  const { autoLocked } = useVaultState();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setChecking(true);
    const result = await unlockVault(username, password);
    setChecking(false);
    if (result.ok) {
      setError(null);
      setPassword("");
      return;
    }
    setError(
      result.retryAfterSeconds
        ? `${result.message} Try again in ${result.retryAfterSeconds} seconds.`
        : result.message,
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
        Enter your username and password to unlock the stories you chose to keep
        private on this device.
      </p>
      {autoLocked ? (
        <p
          role="status"
          className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
        >
          {VAULT_LOCKED_MESSAGE}
        </p>
      ) : null}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-6 max-w-sm rounded-lg border border-stone-300 bg-white p-5"
      >
        <label
          htmlFor="private-username"
          className="block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Your username
        </label>
        <input
          id="private-username"
          type="text"
          autoComplete="username"
          maxLength={MAX_USERNAME_LENGTH}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="mt-2 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />

        <label
          htmlFor="private-password"
          className="mt-3 block text-sm font-semibold text-[var(--sikika-navy)]"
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
          disabled={checking || !username || !password}
          className="mt-4 w-full rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          {checking ? "Checking..." : "Unlock my stories"}
        </button>
      </form>
      <p className="mt-3 max-w-sm text-xs leading-relaxed text-stone-600">
        {LOCK_RULE_NOTE}
      </p>
    </section>
  );
}

/** Shown when this device still holds a pre-username vault. The old vault is
 *  copied, never moved, so it stays readable if this step is abandoned. */
function LegacyAttach() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await attachLegacyVault(username, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setPassword("");
  }

  return (
    <section aria-labelledby="private-legacy-heading">
      <h1
        id="private-legacy-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        My Private Stories
      </h1>
      <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
        This device has a private vault from before usernames were added. Enter
        its password and choose a username to keep using it. A copy is made —
        your existing vault is left exactly as it is.
      </p>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-6 max-w-sm rounded-lg border border-stone-300 bg-white p-5"
      >
        <label
          htmlFor="legacy-username"
          className="block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Choose a username for this vault
        </label>
        <input
          id="legacy-username"
          type="text"
          autoComplete="username"
          maxLength={MAX_USERNAME_LENGTH}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="mt-2 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />

        <label
          htmlFor="legacy-password"
          className="mt-3 block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Existing password
        </label>
        <input
          id="legacy-password"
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
          disabled={busy || !username || !password}
          className="mt-4 w-full rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          {busy ? "Copying..." : "Keep using this vault"}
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

function ChangePasswordPanel() {
  const restored = getChangePasswordDraft();
  const [open, setOpen] = useState(restored !== null);
  const [currentPassword, setCurrentPassword] = useState(
    restored?.currentPassword ?? "",
  );
  const [newPassword, setNewPassword] = useState(restored?.newPassword ?? "");
  const [confirmPassword, setConfirmPassword] = useState(
    restored?.confirmPassword ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const interrupted = isChangePasswordDraftInterrupted();

  function remember(next: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    setChangePasswordDraft(next);
  }

  function close() {
    clearChangePasswordDraft();
    setOpen(false);
    setError(null);
    setSuccess(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword.length < MIN_CHANGE_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_CHANGE_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two new passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("The new password must be different from the current one.");
      return;
    }

    setBusy(true);
    const result = await changeVaultPassword({
      currentPassword,
      newPassword,
    });
    setBusy(false);

    if (!result.ok) {
      setError(
        result.retryAfterSeconds
          ? `${result.message} Try again in ${result.retryAfterSeconds} seconds.`
          : result.message,
      );
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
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
          Change password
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
        Change your private stories password
      </p>

      {interrupted ? (
        <p
          role="status"
          className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
        >
          {CHANGE_PASSWORD_INTERRUPTED}
        </p>
      ) : null}

      <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
        {CHANGE_PASSWORD_WARNING}
      </p>

      <label
        htmlFor="change-current-password"
        className="mt-4 block text-sm font-medium text-stone-800"
      >
        Current password
      </label>
      <input
        id="change-current-password"
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(event) => {
          setCurrentPassword(event.target.value);
          remember({
            currentPassword: event.target.value,
            newPassword,
            confirmPassword,
          });
        }}
        className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
      />

      <label
        htmlFor="change-new-password"
        className="mt-3 block text-sm font-medium text-stone-800"
      >
        New password ({MIN_CHANGE_PASSWORD_LENGTH}+ characters)
      </label>
      <input
        id="change-new-password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_CHANGE_PASSWORD_LENGTH}
        value={newPassword}
        onChange={(event) => {
          setNewPassword(event.target.value);
          remember({
            currentPassword,
            newPassword: event.target.value,
            confirmPassword,
          });
        }}
        className="mt-1 w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
      />

      <label
        htmlFor="change-confirm-password"
        className="mt-3 block text-sm font-medium text-stone-800"
      >
        Confirm new password
      </label>
      <input
        id="change-confirm-password"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(event) => {
          setConfirmPassword(event.target.value);
          remember({
            currentPassword,
            newPassword,
            confirmPassword: event.target.value,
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
          {CHANGE_PASSWORD_SUCCESS}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy || !currentPassword || !newPassword || !confirmPassword}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Changing..." : "Change password"}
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

export function PrivateStoriesScreen() {
  const { unlocked } = useVaultState();
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  const count = vaultCount();
  const legacy = hasLegacyVault();

  if (count === 0 && legacy) return <LegacyAttach />;
  if (count === 0) return <EmptyVault />;
  if (!unlocked) return <VaultGate />;

  const stories = listStories();
  const username = currentUsername();

  return (
    <section aria-labelledby="private-list-heading">
      <h1
        id="private-list-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        My Private Stories
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        {username ? `Unlocked as ${username}. ` : ""}
        Saved only on this device. Nothing here has been shared with anyone
        unless you chose to share it below.
      </p>

      <ChangePasswordPanel />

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
              onChange={refresh}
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
  const restoredEdit = getPendingEdit(story.id);
  const [mode, setMode] = useState<"collapsed" | "reading" | "editing">(
    restoredEdit !== undefined ? "editing" : "collapsed",
  );
  const [draftText, setDraftText] = useState(restoredEdit ?? story.fullStory);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shared, setShared] = useState(Boolean(story.sharedAt));

  function handleSaveEdit() {
    updateStory(story.id, { fullStory: draftText });
    clearPendingEdit(story.id);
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
            onChange={(event) => {
              setDraftText(event.target.value);
              setPendingEdit(story.id, event.target.value);
            }}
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
                clearPendingEdit(story.id);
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
