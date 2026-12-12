import type {
    ProductChangeAssessment,
} from "../analysis/types";

export type ReleaseAudience =
    | "customer"
    | "internal";

export interface SelectionInput {
    assessments: ProductChangeAssessment[];
    approvedUnitIds: string[];
    audience: ReleaseAudience;
}

export interface SelectionResult {
    audience: ReleaseAudience;

    selected: ProductChangeAssessment[];

    excluded: Array<{
        unitId: string;
        reasons: string[];
    }>;

    notApprovedUnitIds: string[];
}

function getEligibilityProblems(
    assessment: ProductChangeAssessment,
    audience: ReleaseAudience
): string[] {
    const reasons: string[] = [];

    if (assessment.evidence.length === 0) {
        reasons.push("No verified supporting evidence.");
    }

    if (assessment.confidence === "low") {
        reasons.push(
            "Assessment confidence is too low; human review is required."
        );
    }

    if (audience === "customer") {
        if (assessment.recommendation !== "customer_notes") {
            reasons.push(
                "Assessment is not approved for customer-facing notes."
            );
        }

        if (assessment.customerImpact !== "customer_facing") {
            reasons.push(
                "Change is not established as customer-facing."
            );
        }

        if (
            ![
                "confirmed_released",
                "limited_rollout",
            ].includes(assessment.releaseStatus)
        ) {
            reasons.push(
                "Release status is not confirmed or limited rollout."
            );
        }

        if (
            ![
                "all_users",
                "plan_limited",
                "beta_limited",
            ].includes(assessment.availability)
        ) {
            reasons.push(
                "Customer availability is unknown or internal-only."
            );
        }
    }

    if (audience === "internal") {
        if (
            ![
                "customer_notes",
                "internal_briefing",
            ].includes(assessment.recommendation)
        ) {
            reasons.push(
                "Assessment is excluded or requires further review."
            );
        }
    }

    return reasons;
}

export function selectApprovedAssessments({
    assessments,
    approvedUnitIds,
    audience,
}: SelectionInput): SelectionResult {
    const assessmentMap = new Map(
        assessments.map((assessment) => [
            assessment.unitId,
            assessment,
        ])
    );

    if (assessmentMap.size !== assessments.length) {
        throw new Error(
            "Duplicate assessment unit IDs were supplied."
        );
    }

    if (new Set(approvedUnitIds).size !== approvedUnitIds.length) {
        throw new Error(
            "Duplicate approval IDs were supplied."
        );
    }

    const unknownIds = approvedUnitIds.filter(
        (id) => !assessmentMap.has(id)
    );

    if (unknownIds.length > 0) {
        throw new Error(
            `Unknown approval IDs: ${unknownIds.join(", ")}`
        );
    }

    const approvedSet = new Set(approvedUnitIds);

    const selected: ProductChangeAssessment[] = [];

    const excluded: SelectionResult["excluded"] = [];

    for (const assessment of assessments) {
        if (!approvedSet.has(assessment.unitId)) {
            continue;
        }

        const reasons = getEligibilityProblems(
            assessment,
            audience
        );

        if (reasons.length > 0) {
            excluded.push({
                unitId: assessment.unitId,
                reasons,
            });

            continue;
        }

        selected.push(assessment);
    }



    const notApprovedUnitIds = assessments
        .filter(
            (assessment) =>
                !approvedSet.has(assessment.unitId)
        )
        .map((assessment) => assessment.unitId);

    return {
        audience,
        selected,
        excluded,
        notApprovedUnitIds,
    };
}