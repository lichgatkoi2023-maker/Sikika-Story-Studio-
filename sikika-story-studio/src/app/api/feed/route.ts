import { NextResponse } from "next/server";
import { addFeedStory, listFeedStories } from "@/lib/server/feedStore";
import { hasFeedUnlock } from "@/lib/server/feedUnlock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await hasFeedUnlock(true))) {
    return NextResponse.json({ locked: true }, { status: 401 });
  }
  const stories = await listFeedStories();
  return NextResponse.json({ stories }, { status: 200 });
}

// Lets a storyteller share a story they had previously kept private, after
// re-reviewing it, without re-running the full intake flow. Same shape and
// "unverified lead" labeling as sharing straight from the draft review step.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    title?: string;
    body?: string;
  } | null;

  const title = body?.title?.trim();
  const text = body?.body?.trim();
  if (!title || !text) {
    return NextResponse.json(
      { error: "A title and story text are required." },
      { status: 400 },
    );
  }

  const story = await addFeedStory({
    title,
    body: text,
    isAnonymous: true,
    contactRequested: false,
    contactInfo: null,
  });

  return NextResponse.json({ story }, { status: 201 });
}
