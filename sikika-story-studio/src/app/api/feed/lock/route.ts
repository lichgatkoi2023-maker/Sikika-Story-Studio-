import { NextResponse } from "next/server";
import { endFeedUnlock } from "@/lib/server/feedUnlock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  await endFeedUnlock();
  return NextResponse.json({ locked: true }, { status: 200 });
}
