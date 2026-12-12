import { defineAgent } from "eve";
import { MODEL } from "../../../model/ollama"
import { cloudflareModel } from "../../../model/cloudflare";

// Import the SAME model instance used by your root agent.
// Adjust this import to the location of your existing model export.

// export default defineAgent({
//   description: `
//     Data collection coordinator.

//     Responsible for collecting information from external sources
//     such as GitHub, Slack, ticket trackers and deployment systems.

//     Delegate source-specific collection to the appropriate tools.
//     Never invent missing data.

//     Return collected evidence in structured form, preserving
//     source URLs, timestamps and collection completeness.
//   `,

//   model,
// });

export default defineAgent({
  description: `
    Data collection coordinator.

    Responsible for collecting information from external sources
    such as GitHub, Slack, ticket trackers and deployment systems.

    Delegate source-specific collection to the appropriate tools.
    Never invent missing data
    Return collected evidence in structured form, preserving
    source URLs, timestamps and collection completeness.
  `,

  model: cloudflareModel("qwen2.5:7b"),
  modelContextWindowTokens: 32_768,
  defaultTools: false,
});