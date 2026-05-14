import { describe, expect, it } from 'vitest';
import { parseTrendWriterResult } from './trend-writer-result';

describe('parseTrendWriterResult', () => {
  it('parses valid raw JSON', () => {
    const result = parseTrendWriterResult(
      JSON.stringify({
        title: 'AI coding agents in 2026',
        summary: 'A concise summary.',
        trends: ['tooling', 'agents'],
        draft: 'Draft body',
        followUpResearch: ['pricing'],
      }),
    );

    expect(result.title).toBe('AI coding agents in 2026');
    expect(result.trends).toEqual(['tooling', 'agents']);
  });

  it('extracts JSON from a fenced code block', () => {
    const result = parseTrendWriterResult(`Here is the result:

\`\`\`json
{
  "title": "AI coding agents in 2026",
  "summary": "A concise summary.",
  "trends": ["tooling", "agents"],
  "draft": "Draft body",
  "followUpResearch": ["pricing"]
}
\`\`\`
`);

    expect(result.followUpResearch).toEqual(['pricing']);
  });

  it('throws when the response does not contain valid result JSON', () => {
    expect(() => parseTrendWriterResult('not json at all')).toThrow(
      /valid result JSON/i,
    );
  });
});
