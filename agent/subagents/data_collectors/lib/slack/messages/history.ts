import {
  slackPaginate,
} from "../client";

export interface SlackMessage {
  type?: string;
  user?: string;
  text?: string;
  ts: string;
  thread_ts?: string;
  reply_count?: number;
  reply_users?: string[];
  files?: unknown[];
  attachments?: unknown[];
  blocks?: unknown[];
  subtype?: string;
}

function toSlackTimestamp(date: string): string {
  const milliseconds = Date.parse(date);

  if (!Number.isFinite(milliseconds)) {
    throw new Error(`Invalid date: ${date}`);
  }

  return (milliseconds / 1000).toFixed(6);
}

export async function getChannelHistory(
  channelId: string,
  since: string,
  until: string,
  maxPages = 5,
) {
  const oldest = toSlackTimestamp(since);
  const latest = toSlackTimestamp(until);

  const result = await slackPaginate<SlackMessage>(
    "conversations.history",
    {
      channel: channelId,
      oldest,
      latest,
      inclusive: "true",
    },
    "messages",
    maxPages
  );

  const start = Date.parse(since);
  const end = Date.parse(until);

  const items = result.items.filter((message) => {
    const timestamp = Number(message.ts) * 1000;

    return (
      Number.isFinite(timestamp) &&
      timestamp >= start &&
      timestamp <= end
    );
  });

  // Keep messages chronologically ordered.
  items.sort((a, b) => Number(a.ts) - Number(b.ts));

  return {
    ...result,
    items,
  };
}