import { NextResponse } from "next/server";
import { hasFeedUnlock } from "@/lib/server/feedUnlock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  if (!(await hasFeedUnlock(true))) {
    return NextResponse.json({ locked: true }, { status: 401 });
  }
  return NextResponse.json({ locked: false }, { status: 200 });
}
