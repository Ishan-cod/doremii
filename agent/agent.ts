import { defineAgent } from "eve";
import {cloudflareModel} from "../model/cloudflare"
// import {cloudflareModel} from "../model/cloudflare"

// export default defineAgent({
//   model: "openai/gpt-6-luna-fast",
//   reasoning: "high",
// });

export default defineAgent({
  model: cloudflareModel("qwen2.5:7b"),
  modelContextWindowTokens: 32_768,
});