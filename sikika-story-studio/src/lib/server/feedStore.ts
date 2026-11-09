/**
 * Community Stories Feed — persisted in the encrypted SQLite store.
 *
 * Stories are written to .data/sikika.db with all user content encrypted at
 * rest (AES-256-GCM). Only stories a storyteller explicitly shared are ever
 * added — nothing is published automatically. The exported API is unchanged,
 * so API routes and the frontend need no modifications.
 */

import { randomUUID } from "node:crypto";
import type { FeedStory } from "@/lib/session/types";
import { excerptFor, readingMinutesFor } from "@/lib/session/draft";
import { getStore } from "@/lib/server/db";

export async function addFeedStory(input: {
  title: string;
  body: string;
  isAnonymous: boolean;
  contactRequested: boolean;
  contactInfo?: string | null;
}): Promise<FeedStory> {
  const id = randomUUID();
  const story: FeedStory = {
    id,
    title: input.title,
    body: input.body,
    excerpt: excerptFor(input.body),
    sharedAt: new Date().toISOString(),
    readingMinutes: readingMinutesFor(input.body),
    label: "Unverified Story Lead — Requires Independent Reporting",
    isAnonymous: input.isAnonymous,
    contactRequested: input.contactRequested,
    contactInfo: input.contactRequested ? input.contactInfo ?? null : null,
  };

  const { title, body, excerpt, sharedAt, readingMinutes, label, isAnonymous, contactRequested, contactInfo } = story;
  const payload = JSON.stringify({
    title,
    body,
    excerpt,
    sharedAt,
    readingMinutes,
    label,
    isAnonymous,
    contactRequested,
    contactInfo,
  });
  getStore().insertFeedStory(id, payload, Date.now());
  return story;
}

export async function listFeedStories(): Promise<FeedStory[]> {
  return getStore().listFeedStories().map((row) => ({
    ...(JSON.parse(row.payload) as Omit<FeedStory, "id">),
    id: row.id,
  }));
}
