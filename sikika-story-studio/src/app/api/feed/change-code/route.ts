import { NextResponse } from "next/server";
import {
  currentFeedToken,
  hasFeedUnlock,
  revokeOtherFeedUnlocks,
} from "@/lib/server/feedUnlock";
import {
  MIN_NEWSROOM_CODE_LENGTH,
  isCorrectNewsroomCode,
  setNewsroomCode,
} from "@/lib/server/newsroomCode";
import {
  rateLimitStatus,
  recordFailure,
  recordSuccess,
  retryAfterSeconds,
} from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "newsroom-code-change";

export async function POST(request: Request) {
  if (!(await hasFeedUnlock(false))) {
    return NextResponse.json(
      { error: "Unlock the newsroom feed before changing the code.", locked: true },
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    currentCode?: unknown;
    newCode?: unknown;
    confirmCode?: unknown;
  } | null;

  const currentCode =
    typeof body?.currentCode === "string" ? body.currentCode : "";
  const newCode = typeof body?.newCode === "string" ? body.newCode : "";
  const confirmCode =
    typeof body?.confirmCode === "string" ? body.confirmCode : "";

  if (!currentCode || !newCode || !confirmCode) {
    return NextResponse.json(
      { error: "Fill in all three fields." },
      { status: 400 },
    );
  }

  if (newCode.length < MIN_NEWSROOM_CODE_LENGTH) {
    return NextResponse.json(
      { error: `Use at least ${MIN_NEWSROOM_CODE_LENGTH} characters for the new code.` },
      { status: 400 },
    );
  }

  if (newCode !== confirmCode) {
    return NextResponse.json(
      { error: "The two new codes do not match." },
      { status: 400 },
    );
  }

  if (newCode.trim() === currentCode.trim()) {
    return NextResponse.json(
      { error: "The new code must be different from the current one." },
      { status: 400 },
    );
  }

  const status = rateLimitStatus(BUCKET);
  if (!status.allowed) {
    return NextResponse.json(
      {
        error: "Too many attempts. Please wait a moment and try again.",
        retryAfterSeconds: retryAfterSeconds(status.retryAfterMs),
      },
      { status: 429 },
    );
  }

  if (!isCorrectNewsroomCode(currentCode)) {
    const { retryAfterMs } = recordFailure(BUCKET);
    return NextResponse.json(
      {
        error: "That access code is not correct.",
        retryAfterSeconds: retryAfterSeconds(retryAfterMs),
      },
      { status: 401 },
    );
  }

  recordSuccess(BUCKET);

  const changedAt = setNewsroomCode(newCode);
  const keepToken = await currentFeedToken();
  const revoked = await revokeOtherFeedUnlocks(keepToken);

  // Keep the person who made the change unlocked.
  await hasFeedUnlock(true);

  return NextResponse.json(
    { changed: true, changedAt, otherSessionsEnded: revoked },
    { status: 200 },
  );
}
