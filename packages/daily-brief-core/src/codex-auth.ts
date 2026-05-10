export interface CodexAuthEnv {
  OPENAI_CODEX_API_KEY?: string;
  OPENAI_CODEX_AUTH_FILE?: string;
}

export async function resolveOpenAICodexApiKey(env: CodexAuthEnv): Promise<string> {
  if (env.OPENAI_CODEX_API_KEY) return env.OPENAI_CODEX_API_KEY;
  if (!env.OPENAI_CODEX_AUTH_FILE) {
    throw new Error('OpenAI Codex auth is not configured. Set OPENAI_CODEX_API_KEY or OPENAI_CODEX_AUTH_FILE.');
  }

  const [{ readFile, writeFile }, path, { getOAuthApiKey }] = await Promise.all([
    import('node:fs/promises'),
    import('node:path'),
    import('@earendil-works/pi-ai/oauth'),
  ]);

  const authFile = await resolveExistingAuthFile(env.OPENAI_CODEX_AUTH_FILE, readFile, path);
  const auth = JSON.parse(await readFile(authFile, 'utf-8')) as Record<string, unknown>;
  const result = await getOAuthApiKey('openai-codex', auth as Parameters<typeof getOAuthApiKey>[1]);
  if (!result) {
    throw new Error('OpenAI Codex OAuth credentials were not found in OPENAI_CODEX_AUTH_FILE.');
  }

  auth['openai-codex'] = { type: 'oauth', ...result.newCredentials };
  await writeFile(authFile, `${JSON.stringify(auth, null, 2)}\n`);

  return result.apiKey;
}

async function resolveExistingAuthFile(
  authFile: string,
  readFile: typeof import('node:fs/promises').readFile,
  path: typeof import('node:path'),
): Promise<string> {
  const candidates = path.isAbsolute(authFile)
    ? [authFile]
    : [path.resolve(authFile), path.resolve(process.cwd(), '../..', authFile)];

  for (const candidate of candidates) {
    try {
      await readFile(candidate, 'utf-8');
      return candidate;
    } catch {
      // Try the next candidate.
    }
  }

  return candidates[0] ?? authFile;
}
