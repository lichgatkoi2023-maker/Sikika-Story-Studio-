import { NextResponse } from "next/server";
import { isCorrectNewsroomCode, startFeedUnlock } from "@/lib/server/feedUnlock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    code?: unknown;
  } | null;

  if (typeof body?.code !== "string" || !isCorrectNewsroomCode(body.code)) {
    return NextResponse.json(
      { error: "That access code is not correct." },
      { status: 401 },
    );
  }

  await startFeedUnlock();
  return NextResponse.json({ unlocked: true }, { status: 200 });
}
