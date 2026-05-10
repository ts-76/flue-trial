import type { FlueContext } from '@flue/sdk/client';
import {
  DailyBriefResultSchema,
  buildDailyBriefPrompt,
  normalizeDailyBriefPayload,
  summarizeResearchInputs,
} from '@flue-trial/daily-brief-core/daily-brief';
import { resolveOpenAICodexApiKey } from '@flue-trial/daily-brief-core/codex-auth';
import { saveReportToGitHub } from '@flue-trial/daily-brief-core/report-store';
import { fetchBrowserResearch, fetchRepoTrends } from '@flue-trial/daily-brief-core/research';

export const triggers = { webhook: true };

export default async function ({ init, payload, env }: FlueContext) {
  const normalizedPayload = normalizeDailyBriefPayload(payload);

  const [repoResearch, browserResearch] = await Promise.all([
    fetchRepoTrends(normalizedPayload.repoTopics, env),
    fetchBrowserResearch(normalizedPayload.sourceUrls, env),
  ]);

  const researchSummary = summarizeResearchInputs({
    repoTrends: repoResearch.trends,
    webPages: browserResearch.pages,
    unavailable: [...repoResearch.unavailable, ...browserResearch.unavailable],
  });

  const apiKey = await resolveOpenAICodexApiKey(env);
  const agent = await init({
    model: 'openai-codex/gpt-5.4-mini',
    providers: {
      'openai-codex': { apiKey },
    },
  });
  const session = await agent.session();

  const result = await session.prompt(buildDailyBriefPrompt(normalizedPayload, researchSummary), {
    role: 'daily-brief-researcher',
    result: DailyBriefResultSchema,
  });

  const savedReportUrl = await saveReportToGitHub(result, env);
  if (!savedReportUrl) return result;

  return {
    ...result,
    savedReportUrl,
  };
}
