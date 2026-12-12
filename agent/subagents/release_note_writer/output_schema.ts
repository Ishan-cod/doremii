import { z } from "zod";

export const ReleaseNoteDraftSchema = z.object({
    drafts: z.array(
        z.object({
            unitId: z.string().min(1),

            title: z.string()
                .min(1)
                .max(120),

            body: z.string()
                .min(1)
                .max(700),

            evidenceRecordIds: z.array(
                z.string().min(1)
            ).min(1).max(12),
        })
    ).max(30),

    warnings: z.array(
        z.string().max(300)
    ).max(20),
});