import * as v from 'valibot';

export const trendWriterResultSchema = v.object({
  title: v.string(),
  summary: v.string(),
  trends: v.array(v.string()),
  draft: v.string(),
  followUpResearch: v.array(v.string()),
});

export type TrendWriterResult = v.InferOutput<typeof trendWriterResultSchema>;

const fencedJsonPattern = /```json\s*([\s\S]*?)\s*```/i;
const firstObjectPattern = /\{[\s\S]*\}/;

export function parseTrendWriterResult(text: string): TrendWriterResult {
  const candidate = extractJsonCandidate(text);

  if (!candidate) {
    throw new Error('Response did not contain valid result JSON.');
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(candidate);
  } catch {
    throw new Error('Response did not contain valid result JSON.');
  }

  return v.parse(trendWriterResultSchema, parsed);
}

function extractJsonCandidate(text: string): string | null {
  const fencedMatch = text.match(fencedJsonPattern);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const objectMatch = text.match(firstObjectPattern);
  if (objectMatch) {
    return objectMatch[0].trim();
  }

  const trimmed = text.trim();
  return trimmed.startsWith('{') && trimmed.endsWith('}') ? trimmed : null;
}
