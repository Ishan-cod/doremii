import { defineAgent } from "eve";

// Use the exact same model import/configuration
// that your data_collector subagent currently uses.
import { cloudflareModel } from "../../../model/cloudflare";

export default defineAgent({
    description: `
    Evaluates candidate pairs of GitHub, Slack and Jira evidence
    to determine whether they describe the same underlying
    product change.

    Uses contextual reasoning, not just keyword overlap.

    Returns structured relationship decisions with exact
    supporting quotations from both source records.

    Cannot collect external data or modify source records.
  `,

    model: cloudflareModel("qwen2.5:7b"),
    modelContextWindowTokens: 32_768,
    defaultTools: false,

    // Only the authored correlation workflow can invoke this agent.
    tool: false,
});