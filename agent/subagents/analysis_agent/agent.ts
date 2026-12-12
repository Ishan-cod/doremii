import { defineAgent } from "eve";

// Reuse the same model configuration as evidence_correlator.
import { cloudflareModel } from "../../../model/cloudflare";

export default defineAgent({
    description: `
    Analyzes correlated GitHub, Slack and Jira evidence
    to determine what product changes actually mean.

    Evaluates customer impact, implementation status,
    release status, customer availability and required actions.

    Returns structured product change assessments with
    supporting evidence, contradictions and missing information.

    Does not collect data or write release notes.
  `,

    model: cloudflareModel("qwen2.5:7b"),
    modelContextWindowTokens: 32_768,

    tool: false,
});