import * as v from 'valibot';

export const DailyBriefPayloadSchema = v.object({
  date: v.optional(v.string()),
  repoTopics: v.optional(v.array(v.string())),
  webTopics: v.optional(v.array(v.string())),
  sourceUrls: v.optional(v.array(v.string())),
  documentItems: v.optional(
    v.array(
      v.object({
        title: v.string(),
        location: v.optional(v.string()),
        notes: v.optional(v.string()),
      }),
    ),
  ),
  reportLanguage: v.optional(v.picklist(['ja', 'en'])),
});

export const DailyBriefResultSchema = v.object({
  date: v.string(),
  title: v.string(),
  executiveSummary: v.string(),
  repoTrends: v.array(
    v.object({
      topic: v.string(),
      summary: v.string(),
      repositories: v.array(v.string()),
    }),
  ),
  webFindings: v.array(
    v.object({
      topic: v.string(),
      summary: v.string(),
      sources: v.array(v.string()),
    }),
  ),
  documentNotes: v.array(
    v.object({
      title: v.string(),
      action: v.string(),
      reason: v.string(),
    }),
  ),
  recommendedActions: v.array(v.string()),
  risks: v.array(v.string()),
  sourceNotes: v.array(v.string()),
  markdown: v.string(),
});

export type DailyBriefPayload = v.InferOutput<typeof DailyBriefPayloadSchema>;
export type DailyBriefResult = v.InferOutput<typeof DailyBriefResultSchema>;

export interface RepositoryFinding {
  fullName: string;
  url: string;
  description?: string;
  stars?: number;
}

export interface RepoTrendFinding {
  topic: string;
  repositories: RepositoryFinding[];
}

export interface WebPageFinding {
  url: string;
  title?: string;
  markdown?: string;
  links?: string[];
}

export interface ResearchSummaryInput {
  repoTrends: RepoTrendFinding[];
  webPages: WebPageFinding[];
  unavailable: string[];
}

export function normalizeDailyBriefPayload(input: unknown): Required<DailyBriefPayload> {
  const parsed = v.parse(DailyBriefPayloadSchema, input ?? {});
  return {
    date: parsed.date ?? new Date().toISOString().slice(0, 10),
    repoTopics: parsed.repoTopics ?? [],
    webTopics: parsed.webTopics ?? [],
    sourceUrls: parsed.sourceUrls ?? [],
    documentItems: parsed.documentItems ?? [],
    reportLanguage: parsed.reportLanguage ?? 'ja',
  };
}

export function summarizeResearchInputs(input: ResearchSummaryInput): string {
  const sections: string[] = [];

  if (input.repoTrends.length > 0) {
    sections.push(
      [
        'Repository trends:',
        ...input.repoTrends.flatMap((trend) => [
          `- Topic: ${trend.topic}`,
          ...trend.repositories.map((repo) => {
            const stars = typeof repo.stars === 'number' ? ` (${repo.stars} stars)` : '';
            const description = repo.description ? ` - ${repo.description}` : '';
            return `  - ${repo.fullName}${stars}: ${repo.url}${description}`;
          }),
        ]),
      ].join('\n'),
    );
  }

  if (input.webPages.length > 0) {
    sections.push(
      [
        'Browser research:',
        ...input.webPages.map((page) => {
          const title = page.title ? `${page.title} - ` : '';
          const excerpt = page.markdown ? page.markdown.slice(0, 1200) : 'No extracted markdown.';
          return `- ${title}${page.url}\n${excerpt}`;
        }),
      ].join('\n'),
    );
  }

  if (input.unavailable.length > 0) {
    sections.push(['Unavailable integrations:', ...input.unavailable.map((note) => `- ${note}`)].join('\n'));
  }

  return sections.join('\n\n') || 'No external research inputs were available.';
}

export function buildDailyBriefPrompt(
  payload: Required<DailyBriefPayload>,
  researchSummary: string,
): string {
  const documents =
    payload.documentItems.length > 0
      ? payload.documentItems
          .map((item) => `- ${item.title}${item.location ? ` (${item.location})` : ''}${item.notes ? `: ${item.notes}` : ''}`)
          .join('\n')
      : '- No document items were provided.';

  return `あなたは日次の調査レポートを作成するエージェントです。

日付: ${payload.date}
出力言語: ${payload.reportLanguage}

今回の対象:
- Repository topics: ${payload.repoTopics.join(', ') || 'none'}
- Web topics: ${payload.webTopics.join(', ') || 'none'}
- Source URLs: ${payload.sourceUrls.join(', ') || 'none'}

Gmail / email整理は今回の実装対象外です。メール送信、返信、アーカイブ、ラベル変更などは行わず、レポートにも「対象外」と明記してください。

Document items:
${documents}

Collected research:
${researchSummary}

以下の形式で、読みやすい日次ブリーフを作成してください。
1. 重要な変化の要約
2. 注目repoと理由
3. Web調査の発見
4. 資料整理メモ
5. 今日の推奨アクション
6. 不確実な点と追加調査

根拠が不足しているものは推測として分け、ソースがない断定は避けてください。`;
}
