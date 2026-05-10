import type { RepoTrendFinding, WebPageFinding } from './daily-brief';

export interface ResearchEnv {
  GITHUB_TOKEN?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_BROWSER_RUN_API_TOKEN?: string;
}

interface GitHubSearchItem {
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
}

export async function fetchRepoTrends(
  topics: string[],
  env: ResearchEnv,
): Promise<{ trends: RepoTrendFinding[]; unavailable: string[] }> {
  const unavailable: string[] = [];
  const trends: RepoTrendFinding[] = [];

  for (const topic of topics) {
    const url = new URL('https://api.github.com/search/repositories');
    url.searchParams.set('q', `${topic} in:name,description,readme`);
    url.searchParams.set('sort', 'stars');
    url.searchParams.set('order', 'desc');
    url.searchParams.set('per_page', '5');

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'flue-trial-daily-brief',
    };
    if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;

    try {
      const response = await fetch(url, { headers });
      if (!response.ok) {
        unavailable.push(`GitHub search failed for "${topic}": ${response.status}`);
        continue;
      }
      const data = (await response.json()) as { items?: GitHubSearchItem[] };
      trends.push({
        topic,
        repositories: (data.items ?? []).map((item) => ({
          fullName: item.full_name,
          url: item.html_url,
          description: item.description ?? undefined,
          stars: item.stargazers_count,
        })),
      });
    } catch (error) {
      unavailable.push(`GitHub search failed for "${topic}": ${formatError(error)}`);
    }
  }

  return { trends, unavailable };
}

export async function fetchBrowserResearch(
  urls: string[],
  env: ResearchEnv,
): Promise<{ pages: WebPageFinding[]; unavailable: string[] }> {
  if (urls.length === 0) return { pages: [], unavailable: [] };
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_BROWSER_RUN_API_TOKEN) {
    return {
      pages: [],
      unavailable: ['Cloudflare Browser Run is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_BROWSER_RUN_API_TOKEN.'],
    };
  }

  const pages: WebPageFinding[] = [];
  const unavailable: string[] = [];
  const browserRunEnv = {
    CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID,
    CLOUDFLARE_BROWSER_RUN_API_TOKEN: env.CLOUDFLARE_BROWSER_RUN_API_TOKEN,
  };

  for (const url of urls) {
    try {
      const markdown = await browserRunQuickAction(browserRunEnv, 'markdown', { url });
      pages.push({
        url,
        markdown: extractText(markdown),
      });
    } catch (error) {
      unavailable.push(`Browser Run markdown extraction failed for "${url}": ${formatError(error)}`);
    }
  }

  return { pages, unavailable };
}

async function browserRunQuickAction(
  env: Required<Pick<ResearchEnv, 'CLOUDFLARE_ACCOUNT_ID' | 'CLOUDFLARE_BROWSER_RUN_API_TOKEN'>>,
  action: 'markdown' | 'links' | 'json' | 'screenshot',
  body: Record<string, unknown>,
): Promise<unknown> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/browser-rendering/${action}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.CLOUDFLARE_BROWSER_RUN_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  );

  if (!response.ok) {
    throw new Error(`${response.status} ${await response.text()}`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) return await response.json();
  return await response.text();
}

function extractText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return JSON.stringify(value);
  const record = value as Record<string, unknown>;
  const result = record.result;
  if (typeof result === 'string') return result;
  if (result && typeof result === 'object') {
    const resultRecord = result as Record<string, unknown>;
    for (const key of ['markdown', 'content', 'text']) {
      if (typeof resultRecord[key] === 'string') return resultRecord[key];
    }
  }
  for (const key of ['markdown', 'content', 'text']) {
    if (typeof record[key] === 'string') return record[key];
  }
  return JSON.stringify(value);
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
