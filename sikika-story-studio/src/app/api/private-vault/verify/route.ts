import { NextResponse } from "next/server";
import { readSessionId } from "@/lib/server/sessionCookie";
import {
  hasVaultVerifier,
  isValidVaultId,
  issueVaultTicket,
  verifyVaultPassword,
} from "@/lib/server/vaultVerifier";
import {
  rateLimitStatus,
  recordFailure,
  recordSuccess,
  retryAfterSeconds,
} from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const sessionId = await readSessionId();
  if (!sessionId) {
    return NextResponse.json(
      { error: "No active session. Start a new session first." },
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    vaultId?: unknown;
    currentPassword?: unknown;
  } | null;

  if (!isValidVaultId(body?.vaultId)) {
    return NextResponse.json({ error: "Unknown vault." }, { status: 400 });
  }

  if (typeof body?.currentPassword !== "string" || !body.currentPassword) {
    return NextResponse.json(
      { error: "Enter your current password." },
      { status: 400 },
    );
  }

  const vaultId = body.vaultId;
  const bucket = `vault-change:${sessionId}:${vaultId}`;

  const status = rateLimitStatus(bucket);
  if (!status.allowed) {
    return NextResponse.json(
      {
        error: "Too many attempts. Please wait a moment and try again.",
        retryAfterSeconds: retryAfterSeconds(status.retryAfterMs),
      },
      { status: 429 },
    );
  }

  // A vault created before this feature has no server-side hash yet. The
  // browser still has to decrypt it with the current password before it can
  // re-encrypt, so the first change bootstraps the hash instead of failing.
  const bootstrap = !hasVaultVerifier(vaultId);

  if (!bootstrap && !verifyVaultPassword(vaultId, body.currentPassword)) {
    const { retryAfterMs } = recordFailure(bucket);
    return NextResponse.json(
      {
        error: "That password is not correct.",
        retryAfterSeconds: retryAfterSeconds(retryAfterMs),
      },
      { status: 401 },
    );
  }

  recordSuccess(bucket);

  const ticket = issueVaultTicket(vaultId, sessionId, bootstrap);
  return NextResponse.json({ ticket, bootstrap }, { status: 200 });
}
