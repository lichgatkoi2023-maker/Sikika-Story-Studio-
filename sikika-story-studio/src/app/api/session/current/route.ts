import { NextResponse } from "next/server";
import { readSessionId } from "@/lib/server/sessionCookie";
import { getSession } from "@/lib/server/sessionStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const id = await readSessionId();
  if (!id) {
    return NextResponse.json({ session: null }, { status: 200 });
  }

  const session = await getSession(id);
  if (!session) {
    return NextResponse.json({ session: null }, { status: 200 });
  }

  return NextResponse.json({ session }, { status: 200 });
}
