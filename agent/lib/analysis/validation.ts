import type { EvidenceRecord } from
  "../../subagents/data_collectors/lib/normalization/types";

import type {
  AnalysisUnit,
  ProductChangeAssessment,
} from "./types";

// ==========================================
// Semantic decision validation
// ==========================================

export interface SemanticDecisionForValidation {
  candidateId: string;
  recordAId: string;
  recordBId: string;

  decision: "related" | "not_related" | "uncertain";

  confidence: "low" | "medium";

  rationale: string;

  evidence: {
    recordAQuote: string;
    recordBQuote: string;
  } | null;
}

function getRecordText(record: EvidenceRecord): string {
  return JSON.stringify({
    title: record.title,
    description: record.description,
    content: record.content,
    labels: record.labels,
  });
}

export function validateSemanticDecisions(
  records: EvidenceRecord[],
  decisions: SemanticDecisionForValidation[],
): SemanticDecisionForValidation[] {
  const recordMap = new Map(
    records.map((record) => [
      record.id,
      getRecordText(record),
    ])
  );

  return decisions.map((decision) => {
    if (decision.decision !== "related") {
      return decision;
    }

    const recordA = recordMap.get(decision.recordAId);
    const recordB = recordMap.get(decision.recordBId);

    const quoteA = decision.evidence?.recordAQuote.trim();
    const quoteB = decision.evidence?.recordBQuote.trim();

    const valid =
      Boolean(recordA) &&
      Boolean(recordB) &&
      Boolean(quoteA) &&
      Boolean(quoteB) &&
      recordA!.includes(quoteA!) &&
      recordB!.includes(quoteB!);

    if (valid) {
      return decision;
    }

    return {
      ...decision,
      decision: "uncertain" as const,
      confidence: "low" as const,
      rationale:
        "Supporting quotes could not be verified against the original records.",
    };
  });
}

// ==========================================
// Assessment evidence validation
// ==========================================

function extractStrings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }

  if (Array.isArray(value)) {
    return value.flatMap(extractStrings);
  }

  if (value && typeof value === "object") {
    return Object.values(
      value as Record<string, unknown>
    ).flatMap(extractStrings);
  }

  return [];
}

export interface AssessmentValidationResult {
  assessments: ProductChangeAssessment[];
  unassessedUnitIds: string[];
}

export function validateAnalysisAssessments(
  units: AnalysisUnit[],
  assessments: ProductChangeAssessment[],
): AssessmentValidationResult {
  const unitMap = new Map(
    units.map((unit) => [unit.id, unit])
  );

  const seenUnitIds = new Set<string>();

  const validatedAssessments = assessments.map(
    (assessment) => {
      const unit = unitMap.get(assessment.unitId);

      if (!unit) {
        throw new Error(
          `Analysis Agent referenced unknown unit: ${assessment.unitId}`
        );
      }

      if (seenUnitIds.has(assessment.unitId)) {
        throw new Error(
          `Analysis Agent returned duplicate assessment for: ${assessment.unitId}`
        );
      }

      seenUnitIds.add(assessment.unitId);

      const verifiedEvidence = assessment.evidence.filter(
        (citation) => {
          const record = unit.evidence.find(
            (item) => item.id === citation.recordId
          );

          if (!record) {
            return false;
          }

          const sourceText = extractStrings(record).join("\n");

          return sourceText.includes(citation.quote);
        }
      );

      const needsReview =
        verifiedEvidence.length !== assessment.evidence.length ||
        verifiedEvidence.length === 0;

      return {
        ...assessment,

        evidence: verifiedEvidence,

        ...(needsReview
          ? {
              confidence: "low" as const,
              recommendation: "hold_for_review" as const,

              missingInformation: [
                ...new Set([
                  ...assessment.missingInformation,
                  "Supporting evidence quotes were missing or could not be verified against the source records.",
                ]),
              ].slice(0, 10),
            }
          : {}),
      };
    }
  );

  const unassessedUnitIds = units
    .filter((unit) => !seenUnitIds.has(unit.id))
    .map((unit) => unit.id);

  return {
    assessments: validatedAssessments,
    unassessedUnitIds,
  };
}