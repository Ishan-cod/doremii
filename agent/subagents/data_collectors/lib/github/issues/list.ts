import {
  githubPaginate,
  repoPath,
} from "../client";

export async function listIssues(
  owner: string,
  repo: string,
  since: string,
  maxPages: number
) {
  const result = await githubPaginate<any>(
    `${repoPath(owner, repo)}/issues`,
    {
      state: "all",
      since,
      sort: "updated",
      direction: "desc",
    },
    maxPages
  );

  // The GitHub issues endpoint also returns PRs.
  const items = result.items.filter(
    (issue) => !issue.pull_request
  );

  return {
    ...result,
    items,
  };
}