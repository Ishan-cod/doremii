import { defineTool } from "eve/tools";
import { z } from "zod";

import { getRepository } from "../../lib/github/repository";

import { listPullRequests } from "../../lib/github/pull_requests/list";
import { getPullRequest } from "../../lib/github/pull_requests/details";
import { getPRFiles } from "../lib/../github/pull_requests/files";
import { getPRCommits } from "../../lib/github/pull_requests/commits";
import { getPRReviews } from "../../lib/github/pull_requests/reviews";
import { getPRReviewComments } from "../../lib/github/pull_requests/review_comments";
import { getPRDiscussionComments } from "../../lib/github/pull_requests/discussion_comments";

import { listCommits } from "../../lib/github/commits/list";
import { listIssues } from "../../lib/github/issues/list";
import { normalizeGitHubCollection } from "../../lib/normalization/github";

async function mapLimit<T, R>(
    items: T[],
    limit: number,
    fn: (item: T) => Promise<R>
): Promise<R[]> {
    const results = new Array<R>(items.length);
    let index = 0;

    await Promise.all(
        Array.from(
            { length: Math.min(limit, items.length) },
            async () => {
                while (index < items.length) {
                    const current = index++;
                    results[current] = await fn(items[current]);
                }
            }
        )
    );

    return results;
}

export interface GitHubCollectionInput {
    repository: string;
    since: string;
    until: string;
    maxPages?: number;
    maxDetailedPullRequests?: number;
}

export async function collectGitHubRepository({
    repository,
    since,
    until,
    maxPages = 2,
    maxDetailedPullRequests = 3,
}: GitHubCollectionInput) {
    const parts = repository
        .replace(/^https?:\/\/github\.com\//, "")
        .replace(/\.git$/, "")
        .replace(/\/$/, "")
        .split("/");

    if (parts.length !== 2 || !parts[0] || !parts[1]) {
        throw new Error("Invalid GitHub repository.");
    }

    const [owner, repo] = parts;

    const start = Date.parse(since);
    const end = Date.parse(until);

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start > end
    ) {
        throw new Error("Invalid date range.");
    }

    // Collect independent resources in parallel.
    const [
        repositoryInfo,
        pullRequests,
        commits,
        issues,
    ] = await Promise.all([
        getRepository(owner, repo),

        listPullRequests(
            owner, repo, since, until, maxPages
        ),

        listCommits(
            owner, repo, since, until, maxPages
        ),

        listIssues(
            owner, repo, since, maxPages
        ),
    ]);

    // Enrich selected PRs.
    const selectedPRs = pullRequests.items.slice(
        0,
        maxDetailedPullRequests
    );

    const pullRequestDetails = await mapLimit(
        selectedPRs,
        2,
        async (pr: any) => {
            try {
                const number = pr.number;

                const [
                    details,
                    files,
                    prCommits,
                    reviews,
                    reviewComments,
                    discussionComments,
                ] = await Promise.all([
                    getPullRequest(owner, repo, number),
                    getPRFiles(owner, repo, number, maxPages),
                    getPRCommits(owner, repo, number, maxPages),
                    getPRReviews(owner, repo, number, maxPages),
                    getPRReviewComments(owner, repo, number, maxPages),
                    getPRDiscussionComments(owner, repo, number, maxPages),
                ]);

                return {
                    number,
                    details,
                    files,
                    commits: prCommits,
                    reviews,
                    reviewComments,
                    discussionComments,
                };
            } catch (error) {
                return {
                    number: pr.number,
                    error: error instanceof Error
                        ? error.message
                        : String(error),
                };
            }
        }
    );

    const warnings: string[] = [];

    if (
        pullRequests.truncated ||
        commits.truncated ||
        issues.truncated
    ) {
        warnings.push("One or more repository listings are truncated.");
    }

    if (pullRequests.items.length > selectedPRs.length) {
        warnings.push(
            "Not all pull requests have been enriched with details."
        );
    }

    const rawCollection = {
        repository: repositoryInfo,

        dateRange: {
            since,
            until,
        },

        pullRequests: {
            total: pullRequests.items.length,
            items: pullRequests.items,
            details: pullRequestDetails,
            pagination: {
                pagesFetched: pullRequests.pagesFetched,
                truncated: pullRequests.truncated,
            },
        },

        commits: {
            total: commits.items.length,
            items: commits.items,
            pagination: {
                pagesFetched: commits.pagesFetched,
                truncated: commits.truncated,
            },
        },

        issues: {
            total: issues.items.length,
            items: issues.items,
            pagination: {
                pagesFetched: issues.pagesFetched,
                truncated: issues.truncated,
            },
        },

        collection: {
            collectedAt: new Date().toISOString(),
            warnings,
        },
    };

    return normalizeGitHubCollection(rawCollection);

}