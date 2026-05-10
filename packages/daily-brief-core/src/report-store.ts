import type { DailyBriefResult } from './daily-brief';

export interface ReportStoreEnv {
  GITHUB_TOKEN?: string;
  GITHUB_REPORT_REPO?: string;
  GITHUB_REPORT_BRANCH?: string;
}

export async function saveReportToGitHub(
  result: DailyBriefResult,
  env: ReportStoreEnv,
): Promise<string | null> {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPORT_REPO) return null;

  const branch = env.GITHUB_REPORT_BRANCH ?? 'main';
  const githubEnv = {
    GITHUB_TOKEN: env.GITHUB_TOKEN,
    GITHUB_REPORT_REPO: env.GITHUB_REPORT_REPO,
  };
  const markdownPath = `reports/${result.date}.md`;
  const jsonPath = `data/${result.date}.json`;

  await putGitHubFile(githubEnv, branch, markdownPath, result.markdown, `Add daily brief for ${result.date}`);
  await putGitHubFile(githubEnv, branch, jsonPath, JSON.stringify(result, null, 2), `Add daily brief data for ${result.date}`);

  return `https://github.com/${env.GITHUB_REPORT_REPO}/tree/${branch}/reports/${result.date}.md`;
}

async function putGitHubFile(
  env: Required<Pick<ReportStoreEnv, 'GITHUB_TOKEN' | 'GITHUB_REPORT_REPO'>>,
  branch: string,
  path: string,
  content: string,
  message: string,
): Promise<void> {
  const existing = await fetch(
    `https://api.github.com/repos/${env.GITHUB_REPORT_REPO}/contents/${path}?ref=${branch}`,
    {
      headers: githubHeaders(env.GITHUB_TOKEN),
    },
  );
  const existingJson = existing.ok ? ((await existing.json()) as { sha?: string }) : {};

  const response = await fetch(`https://api.github.com/repos/${env.GITHUB_REPORT_REPO}/contents/${path}`, {
    method: 'PUT',
    headers: githubHeaders(env.GITHUB_TOKEN),
    body: JSON.stringify({
      branch,
      message,
      content: Buffer.from(content, 'utf-8').toString('base64'),
      sha: existingJson.sha,
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub report write failed for ${path}: ${response.status} ${await response.text()}`);
  }
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'flue-trial-daily-brief',
  };
}
