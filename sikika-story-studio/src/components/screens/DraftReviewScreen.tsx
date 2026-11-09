"use client";

import { useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import { detectIdentifiers } from "@/lib/session/identifiers";

export function DraftReviewScreen() {
  const fullStory = useSessionStore((s) => s.fullStory);
  const draftEdited = useSessionStore((s) => s.draftEdited);
  const aiDraftTitle = useSessionStore((s) => s.aiDraftTitle);
  const aiClosingMessage = useSessionStore((s) => s.aiClosingMessage);
  const aiRequiresHumanReview = useSessionStore((s) => s.aiRequiresHumanReview);
  const aiReviewReason = useSessionStore((s) => s.aiReviewReason);
  const aiIdentifiableInfoDetected = useSessionStore(
    (s) => s.aiIdentifiableInfoDetected,
  );
  const locationChoice = useSessionStore((s) => s.locationChoice);
  const contactPreference = useSessionStore((s) => s.contactPreference);
  const contactInfo = useSessionStore((s) => s.contactInfo);
  const updateFullStory = useSessionStore((s) => s.updateFullStory);
  const setPrivacyChoices = useSessionStore((s) => s.setPrivacyChoices);
  const goToDecision = useSessionStore((s) => s.goToDecision);
  const pause = useSessionStore((s) => s.pause);

  const [contactDraft, setContactDraft] = useState(contactInfo ?? "");

  const title = aiDraftTitle || "Your story";
  const identifiersFlagged =
    aiIdentifiableInfoDetected || detectIdentifiers(fullStory).length > 0;

  return (
    <section aria-labelledby="draft-heading">
      <h1
        id="draft-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Your draft, arranged by AI
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        This is your writing, brought together as one story. It is not a
        finished article and it has not been checked by an editor. Edit it
        however you like — change anything that does not sound like you.
      </p>

      <h2 className="mt-4 text-lg font-semibold text-[var(--sikika-navy)]">
        {title}
      </h2>

      <div className="mt-4 rounded-lg border border-stone-400 bg-white p-4">
        <p className="text-sm font-semibold text-[var(--sikika-navy)]">
          AI-structured draft — not verified
        </p>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          The AI may have grouped or reordered your words. It has not added
          facts, and it has not been fact-checked. If a section is empty, that
          is allowed — some stories have no resolution.
        </p>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          This draft was written by the AI from your own words. It has not been
          checked by an editor.
        </p>
      </div>

      {aiClosingMessage ? (
        <div className="mt-4 rounded-lg border border-stone-300 bg-stone-50 p-4">
          <p className="text-sm leading-relaxed text-stone-700">
            {aiClosingMessage}
          </p>
        </div>
      ) : null}

      {aiRequiresHumanReview ? (
        <div className="mt-4 rounded-lg border border-stone-300 bg-white p-4">
          <p className="text-sm font-semibold text-[var(--sikika-navy)]">
            A human reviewer would look at this in the real platform
          </p>
          <p className="mt-1 text-sm leading-relaxed text-stone-700">
            {aiReviewReason ? `${aiReviewReason} ` : ""}Nothing is shared
            automatically.
          </p>
        </div>
      ) : null}

      <div className="mt-6">
        <label
          htmlFor="draft-full-story"
          className="block text-sm font-semibold text-[var(--sikika-navy)]"
        >
          Your story
        </label>
        <p className="mt-1 text-xs leading-relaxed text-stone-500">
          This is your whole story in one place. Edit it however you like — it
          is your writing.
        </p>
        <textarea
          id="draft-full-story"
          value={fullStory}
          onChange={(event) => updateFullStory(event.target.value)}
          rows={16}
          className="mt-2 w-full resize-y rounded-lg border border-stone-300 bg-white p-4 text-base leading-relaxed text-stone-900 placeholder:text-stone-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        />
      </div>

      <p className="mt-4 text-xs text-stone-500">
        {draftEdited
          ? "You have edited this draft. Your changes are kept."
          : "You have not edited this draft yet."}
      </p>

      {identifiersFlagged ? (
        <div className="mt-6 rounded-lg border border-stone-400 bg-white p-5">
          <p className="text-sm font-semibold text-[var(--sikika-navy)]">
            Some details in your story could identify you or a place
          </p>
          <p className="mt-1 text-sm leading-relaxed text-stone-700">
            Nothing is removed automatically. You decide what stays in your
            story and whether journalists can contact you.
          </p>

          <fieldset className="mt-4">
            <legend className="text-sm font-semibold text-[var(--sikika-navy)]">
              Location details
            </legend>
            <div className="mt-2 flex flex-col gap-2">
              <label className="flex items-start gap-3 text-sm text-stone-800">
                <input
                  type="radio"
                  name="location-choice"
                  checked={locationChoice === "keep"}
                  onChange={() => void setPrivacyChoices({ locationChoice: "keep" })}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--sikika-teal)]"
                />
                <span>
                  Keep location (so SIKIKA journalists know where the issue is
                  happening)
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm text-stone-800">
                <input
                  type="radio"
                  name="location-choice"
                  checked={locationChoice === "generalize"}
                  onChange={() =>
                    void setPrivacyChoices({ locationChoice: "generalize" })
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--sikika-teal)]"
                />
                <span>Make location general / remove exact block</span>
              </label>
            </div>
          </fieldset>
        </div>
      ) : null}

      <div className="mt-6 rounded-lg border border-stone-400 bg-white p-5">
        <p className="text-sm font-semibold text-[var(--sikika-navy)]">
          Contact permission
        </p>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          This is your choice, and it is separate from sharing a lead. You
          decide whether journalists can contact you.
        </p>

        <fieldset className="mt-4">
          <legend className="sr-only">Contact permission</legend>
          <div className="mt-2 flex flex-col gap-2">
            <label className="flex items-start gap-3 text-sm text-stone-800">
              <input
                type="radio"
                name="contact-preference"
                checked={contactPreference === "share_contact"}
                onChange={() =>
                  void setPrivacyChoices({ contactPreference: "share_contact" })
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--sikika-teal)]"
              />
              <span>
                I want SIKIKA journalists to contact me for an interview
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm text-stone-800">
              <input
                type="radio"
                name="contact-preference"
                checked={contactPreference === "anonymous"}
                onChange={() =>
                  void setPrivacyChoices({ contactPreference: "anonymous" })
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--sikika-teal)]"
              />
              <span>Submit completely anonymously</span>
            </label>
          </div>

          {contactPreference === "share_contact" ? (
            <div className="mt-3">
              <label
                htmlFor="contact-info"
                className="block text-xs font-medium text-stone-600"
              >
                How should a journalist reach you? (phone or email, optional)
              </label>
              <input
                id="contact-info"
                type="text"
                value={contactDraft}
                onChange={(event) => setContactDraft(event.target.value)}
                onBlur={() =>
                  void setPrivacyChoices({
                    contactPreference: "share_contact",
                    contactInfo: contactDraft,
                  })
                }
                className="mt-1 w-full rounded-md border border-stone-300 bg-white p-2 text-sm text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
              />
            </div>
          ) : null}
        </fieldset>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => void goToDecision()}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Continue to your decision
        </button>
        <button
          type="button"
          onClick={() => void pause()}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Save and pause
        </button>
      </div>
    </section>
  );
}
