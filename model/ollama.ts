import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/** OpenAI-compatible local model shared by the root agent and subagents. */
export const MODEL = createOpenAICompatible({
  name: "ollama",
  baseURL: "http://localhost:11434/v1",
  includeUsage: true, // report token usage while streaming
  
});

// export const MODEL = createOpenAICompatible({
//   name: "ollama",
//   baseURL: "https://daily-economies-basin-chamber.trycloudflare.com/v1",
//   includeUsage: true, // report token usage while streaming  
// });
