import { createOpenAICompatible } from "@ai-sdk/openai-compatible";



export const cloudflareModel = createOpenAICompatible({
  name: "ollama",
  baseURL: "http://localhost:11434/v1",
  includeUsage: true, // report token usage while streaming  
});
