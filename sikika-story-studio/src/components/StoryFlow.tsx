"use client";

import { useSessionStore } from "@/lib/session/store";
import { ConsentScreen } from "./screens/ConsentScreen";
import { StoryIntakeScreen } from "./screens/StoryIntakeScreen";
import { IdentifierWarningScreen } from "./screens/IdentifierWarningScreen";
import { FollowUpScreen } from "./screens/FollowUpScreen";
import { DraftReviewScreen } from "./screens/DraftReviewScreen";
import { DecisionScreen } from "./screens/DecisionScreen";
import { ShareConfirmationScreen } from "./screens/ShareConfirmationScreen";
import { OutcomeScreen } from "./screens/OutcomeScreen";
import { FeedScreen } from "./screens/FeedScreen";
import { PrivateStoriesScreen } from "./screens/PrivateStoriesScreen";

export function StoryFlow() {
  const state = useSessionStore((s) => s.state);
  const view = useSessionStore((s) => s.view);

  if (view === "feed") {
    return <FeedScreen />;
  }

  if (view === "private") {
    return <PrivateStoriesScreen />;
  }

  switch (state) {
    case "CONSENT_PENDING":
      return <ConsentScreen />;
    case "STORY_INTAKE":
      return <StoryIntakeScreen />;
    case "IDENTIFIER_WARNING_REVIEW":
      return <IdentifierWarningScreen />;
    case "FOLLOW_UP_ROUND_1":
    case "FOLLOW_UP_ROUND_2":
      return <FollowUpScreen />;
    case "STRUCTURED_DRAFT_REVIEW":
      return <DraftReviewScreen />;
    case "DECISION_PENDING":
      return <DecisionScreen />;
    case "SHARE_CONFIRMATION":
      return <ShareConfirmationScreen />;
    case "PRIVATE_RETAINED":
    case "LEAD_SHARED":
    case "PAUSED":
    case "ENDED":
    case "DISCARDED":
    case "FAILED_SAFELY":
      return <OutcomeScreen />;
    default:
      return <OutcomeScreen />;
  }
}
