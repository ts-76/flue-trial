import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildDailyBriefPrompt,
  normalizeDailyBriefPayload,
  summarizeResearchInputs,
} from '../src/daily-brief';

test('normalizes a minimal daily brief payload without Gmail fields', () => {
  const payload = normalizeDailyBriefPayload({
    date: '2026-05-10',
    repoTopics: ['astro', 'agent frameworks'],
    webTopics: ['Cloudflare Browser Run'],
  });

  assert.deepEqual(payload, {
    date: '2026-05-10',
    repoTopics: ['astro', 'agent frameworks'],
    webTopics: ['Cloudflare Browser Run'],
    sourceUrls: [],
    documentItems: [],
    reportLanguage: 'ja',
  });
});

test('summarizes research inputs and marks unavailable integrations', () => {
  const summary = summarizeResearchInputs({
    repoTrends: [
      {
        topic: 'astro',
        repositories: [
          {
            fullName: 'withastro/astro',
            url: 'https://github.com/withastro/astro',
            description: 'Web framework',
            stars: 90000,
          },
        ],
      },
    ],
    webPages: [],
    unavailable: ['Cloudflare Browser Run is not configured.'],
  });

  assert.match(summary, /withastro\/astro/);
  assert.match(summary, /Cloudflare Browser Run is not configured/);
});

test('builds a prompt that explicitly excludes Gmail work', () => {
  const prompt = buildDailyBriefPrompt(
    normalizeDailyBriefPayload({
      date: '2026-05-10',
      repoTopics: ['astro'],
      webTopics: ['Browser Run'],
    }),
    'Repository trends:\n- withastro/astro',
  );

  assert.match(prompt, /Gmail/);
  assert.match(prompt, /対象外/);
  assert.match(prompt, /2026-05-10/);
});
