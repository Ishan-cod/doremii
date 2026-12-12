import { createOpenAICompatible } from "@ai-sdk/openai-compatible";



export const cloudflareModel = createOpenAICompatible({
  name: "ollama",
  baseURL: "https://focuses-lucia-blvd-colored.trycloudflare.com/v1",
  includeUsage: true, // report token usage while streaming  
});