import { NextResponse } from "next/server";
import { readSessionId } from "@/lib/server/sessionCookie";
import {
  consumeVaultTicket,
  hasVaultVerifier,
  isValidVaultId,
  storeVaultVerifier,
  verifyVaultPassword,
} from "@/lib/server/vaultVerifier";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const MIN_VAULT_PASSWORD_LENGTH = 8;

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
    ticket?: unknown;
    newPassword?: unknown;
  } | null;

  if (!isValidVaultId(body?.vaultId)) {
    return NextResponse.json({ error: "Unknown vault." }, { status: 400 });
  }

  if (typeof body?.ticket !== "string" || !body.ticket) {
    return NextResponse.json(
      { error: "That password change could not be confirmed. Nothing was changed." },
      { status: 401 },
    );
  }

  if (
    typeof body?.newPassword !== "string" ||
    body.newPassword.length < MIN_VAULT_PASSWORD_LENGTH
  ) {
    return NextResponse.json(
      { error: `Use at least ${MIN_VAULT_PASSWORD_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const vaultId = body.vaultId;

  if (!consumeVaultTicket(body.ticket, vaultId, sessionId)) {
    return NextResponse.json(
      { error: "That password change could not be confirmed. Nothing was changed." },
      { status: 401 },
    );
  }

  if (
    hasVaultVerifier(vaultId) &&
    verifyVaultPassword(vaultId, body.newPassword)
  ) {
    return NextResponse.json(
      { error: "The new password must be different from the current one." },
      { status: 400 },
    );
  }

  storeVaultVerifier(vaultId, body.newPassword);
  return NextResponse.json({ changed: true }, { status: 200 });
}
