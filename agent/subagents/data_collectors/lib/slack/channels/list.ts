import {
  slackPaginate,
} from "../client";

export interface SlackChannel {
  id: string;
  name: string;
  is_private?: boolean;
  is_archived?: boolean;
  is_member?: boolean;
}

export async function listChannels(maxPages = 10) {
  return slackPaginate<SlackChannel>(
    "conversations.list",
    {
      types: "public_channel",
      exclude_archived: "true",
    },
    "channels",
    maxPages,
    200
  );
}

export async function findChannel(channelName: string) {
  const name = channelName
    .replace(/^#/, "")
    .trim()
    .toLowerCase();

  const result = await listChannels();

  const channel = result.items.find(
    (item) => item.name.toLowerCase() === name
  );

  if (!channel) {
    throw new Error(
      `Channel #${name} was not found or is not accessible to the Slack app.`
    );
  }

  if (channel.is_member === false) {
    throw new Error(
      `The Slack bot is not a member of #${name}. Invite it to the channel.`
    );
  }

  return {
    channel,
    pagination: {
      pagesFetched: result.pagesFetched,
      truncated: result.truncated,
    },
  };
}