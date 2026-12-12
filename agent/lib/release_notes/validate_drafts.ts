import type {
    ProductChangeAssessment,
} from "../analysis/types";

export interface ReleaseNoteDraft {
    unitId: string;
    title: string;
    body: string;
    evidenceRecordIds: string[];
}

export function validateReleaseNoteDrafts(
    approvedAssessments: ProductChangeAssessment[],
    drafts: ReleaseNoteDraft[],
): ReleaseNoteDraft[] {
    const assessmentMap = new Map(
        approvedAssessments.map((assessment) => [
            assessment.unitId,
            assessment,
        ])
    );

    if (assessmentMap.size !== approvedAssessments.length) {
        throw new Error(
            "Duplicate approved assessment IDs."
        );
    }

    const seenUnitIds = new Set<string>();

    for (const draft of drafts) {
        const assessment = assessmentMap.get(draft.unitId);

        if (!assessment) {
            throw new Error(
                `Draft references an unapproved unit: ${draft.unitId}`
            );
        }

        if (seenUnitIds.has(draft.unitId)) {
            throw new Error(
                `Duplicate release note draft: ${draft.unitId}`
            );
        }

        seenUnitIds.add(draft.unitId);

        if (!draft.title.trim() || !draft.body.trim()) {
            throw new Error(
                `Empty release note draft: ${draft.unitId}`
            );
        }

        if (draft.evidenceRecordIds.length === 0) {
            throw new Error(
                `Draft has no evidence references: ${draft.unitId}`
            );
        }

        const approvedEvidenceIds = new Set(
            assessment.evidence.map((item) => item.recordId)
        );

        for (const recordId of draft.evidenceRecordIds) {
            if (!approvedEvidenceIds.has(recordId)) {
                throw new Error(
                    `Draft ${draft.unitId} references unapproved evidence: ${recordId}`
                );
            }
        }
    }

    const missingDrafts = approvedAssessments
        .filter((assessment) => !seenUnitIds.has(assessment.unitId))
        .map((assessment) => assessment.unitId);

    if (missingDrafts.length > 0) {
        throw new Error(
            `Writer omitted approved units: ${missingDrafts.join(", ")}`
        );
    }

    return drafts;
}