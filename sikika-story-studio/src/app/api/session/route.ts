import { NextResponse } from "next/server";
import { createSession } from "@/lib/server/sessionEngine";
import { saveSession } from "@/lib/server/sessionStore";
import { createSessionToken, writeSessionCookie } from "@/lib/server/sessionCookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const token = createSessionToken();
  const id = token.slice(0, token.lastIndexOf("."));
  const session = createSession();

  await saveSession(id, session);
  await writeSessionCookie(id);

  return NextResponse.json({ session }, { status: 201 });
}
