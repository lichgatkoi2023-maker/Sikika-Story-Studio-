"use client";

import { useEffect, useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import type { FeedStory } from "@/lib/session/types";

const NEWSROOM_PIN =
  process.env.NEXT_PUBLIC_NEWSROOM_PIN?.trim() || "SIKIKA2026";
const UNLOCK_KEY = "sikika_newsroom_feed_unlocked";

function NewsroomGate({ onUnlock }: { onUnlock: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (code.trim() === NEWSROOM_PIN) {
      window.sessionStorage.setItem(UNLOCK_KEY, "true");
      setError(null);
      onUnlock();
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

      <form
        onSubmit={handleSubmit}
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
          className="mt-4 w-full rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Unlock feed
        </button>
      </form>
    </section>
  );
}

export function FeedScreen() {
  const feed = useSessionStore((s) => s.feed);
  const loadFeed = useSessionStore((s) => s.loadFeed);
  const [unlocked, setUnlocked] = useState(() =>
    typeof window === "undefined"
      ? false
      : window.sessionStorage.getItem(UNLOCK_KEY) === "true",
  );

  useEffect(() => {
    if (unlocked) void loadFeed();
  }, [unlocked, loadFeed]);

  if (!unlocked) {
    return <NewsroomGate onUnlock={() => setUnlocked(true)} />;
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

      {feed.length === 0 ? (
        <p className="mt-6 rounded-lg border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700">
          No stories have been shared yet. When a storyteller chooses to share,
          their story appears here.
        </p>
      ) : (
        <div className="mt-6 space-y-6">
          <p className="rounded-lg border border-stone-300 bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
            Demo only — these are fictional stories shared during this session.
            This feed is not persisted and resets when the server restarts.
          </p>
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
