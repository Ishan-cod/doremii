import { defineAgent } from "eve";

// Reuse the same model configuration as evidence_correlator.
import { cloudflareModel } from "../../../model/cloudflare";

export default defineAgent({
  description: `
  Writes customer-facing release notes and internal product
  change briefings from approved product-change assessments.

  Produces concise, accurate and audience-appropriate drafts.

  Does not collect evidence, analyze product changes,
  determine release eligibility or approve publication.
`,

  model: cloudflareModel("qwen2.5:7b"),
  modelContextWindowTokens: 32_768,

  tool: false,
});