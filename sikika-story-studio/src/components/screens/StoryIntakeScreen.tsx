"use client";

import { useSessionStore } from "@/lib/session/store";

export function StoryIntakeScreen() {
  const storyText = useSessionStore((s) => s.storyText);
  const setStoryText = useSessionStore((s) => s.setStoryText);
  const continueFromIntake = useSessionStore((s) => s.continueFromIntake);
  const pause = useSessionStore((s) => s.pause);
  const busy = useSessionStore((s) => s.busy);

  const wordCount = storyText.trim() ? storyText.trim().split(/\s+/).length : 0;

  return (
    <section aria-labelledby="intake-heading">
      <h1
        id="intake-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Tell your story in your own words
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        Write as much or as little as you want. It does not have to be in order,
        and it does not have to be finished. You can write in fragments, or
        start in the middle.
      </p>

      <div className="mt-4 rounded-lg border border-stone-200 bg-white p-4 text-sm leading-relaxed text-stone-700">
        <p className="font-medium text-[var(--sikika-navy)]">Your privacy</p>
        <p className="mt-1">
          Nothing you type here is sent anywhere until you choose to continue.
          You do not have to give your name, your location, or anyone else&apos;s
          details. If you do include details that could identify someone, you
          will be warned before anything is sent, and you will still be able to
          change your mind.
        </p>
      </div>

      <div className="mt-6">
        <label
          htmlFor="story-text"
          className="block text-sm font-medium text-[var(--sikika-navy)]"
        >
          Your story
        </label>
        <textarea
          id="story-text"
          value={storyText}
          onChange={(event) => setStoryText(event.target.value)}
          rows={12}
          placeholder="You can start anywhere. There is no right way to do this."
          className="mt-2 w-full resize-y rounded-lg border border-stone-300 bg-white p-4 text-base leading-relaxed text-stone-900 placeholder:text-stone-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />
        <p className="mt-2 text-xs text-stone-500">
          {wordCount} {wordCount === 1 ? "word" : "words"} written. Nothing has
          been sent yet.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => void continueFromIntake()}
          disabled={!storyText.trim() || busy}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          {busy ? "Saving..." : "Save and continue"}
        </button>
        <button
          type="button"
          onClick={() => void pause()}
          disabled={busy}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Save and pause
        </button>
      </div>
    </section>
  );
}
