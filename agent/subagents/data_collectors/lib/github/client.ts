const BASE_URL = "https://api.github.com";

export interface PageResult<T> {
  items: T[];
  pagesFetched: number;
  truncated: boolean;
}

export function repoPath(owner: string, repo: string) {
  return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

async function request<T>(url: URL): Promise<{
  data: T;
  hasNext: boolean;
}> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(url, { headers });

  if (!response.ok) {
    const message = await response.text();

    throw new Error(
      `GitHub API ${response.status}: ${message.slice(0, 300)}`
    );
  }

  const data = await response.json() as T;

  const link = response.headers.get("link") ?? "";

  return {
    data,
    hasNext: /<[^>]+>;\s*rel="next"/.test(link),
  };
}

export async function githubGet<T>(
  path: string,
  params: Record<string, string> = {}
): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const result = await request<T>(url);

  return result.data;
}

export async function githubPaginate<T>(
  path: string,
  params: Record<string, string> = {},
  maxPages = 2
): Promise<PageResult<T>> {
  const items: T[] = [];

  let pagesFetched = 0;
  let truncated = false;

  for (let page = 1; page <= maxPages; page++) {
    const url = new URL(`${BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(page));

    const result = await request<T[]>(url);

    if (!Array.isArray(result.data)) {
      throw new Error(`Invalid array response: ${path}`);
    }

    items.push(...result.data);
    pagesFetched = page;

    truncated = result.hasNext;

    if (!truncated) break;
  }

  return {
    items,
    pagesFetched,
    truncated,
  };
}