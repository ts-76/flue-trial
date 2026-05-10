import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';

interface DailyBriefPayload {
  date: string;
  repoTopics?: string[];
  webTopics?: string[];
  sourceUrls?: string[];
  documentItems?: Array<{
    title: string;
    location?: string;
    notes?: string;
  }>;
  reportLanguage?: 'ja' | 'en';
}

interface Env {
  DAILY_BRIEF_WORKFLOW: Workflow;
  FLUE_WORKER_URL: string;
  FLUE_INTERNAL_TOKEN?: string;
  DAILY_BRIEF_PAYLOAD?: string;
}

export class DailyBriefWorkflow extends WorkflowEntrypoint<Env, DailyBriefPayload> {
  async run(event: WorkflowEvent<DailyBriefPayload>, step: WorkflowStep) {
    const response = await step.do('run daily brief agent', async () => {
      const url = new URL(`/agents/daily-brief/${event.payload.date}`, this.env.FLUE_WORKER_URL);
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (this.env.FLUE_INTERNAL_TOKEN) {
        headers.set('Authorization', `Bearer ${this.env.FLUE_INTERNAL_TOKEN}`);
      }

      const result = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(event.payload),
      });

      if (!result.ok) {
        throw new Error(`daily-brief agent failed: ${result.status} ${await result.text()}`);
      }

      return await result.text();
    });

    return response;
  }
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    const payload = buildPayload(env);
    await env.DAILY_BRIEF_WORKFLOW.create({
      id: `daily-brief-${payload.date}`,
      params: payload,
    });
  },
};

function buildPayload(env: Env): DailyBriefPayload {
  const date = new Date().toISOString().slice(0, 10);
  const base = env.DAILY_BRIEF_PAYLOAD ? (JSON.parse(env.DAILY_BRIEF_PAYLOAD) as Partial<DailyBriefPayload>) : {};
  return {
    date,
    repoTopics: base.repoTopics ?? ['astro', 'agent frameworks'],
    webTopics: base.webTopics ?? ['Cloudflare Browser Run'],
    sourceUrls: base.sourceUrls ?? ['https://developers.cloudflare.com/browser-run/'],
    documentItems: base.documentItems ?? [],
    reportLanguage: base.reportLanguage ?? 'ja',
  };
}
