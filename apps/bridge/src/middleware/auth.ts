import type { MiddlewareHandler } from 'hono';

export function createAuthMiddleware(authToken: string): MiddlewareHandler {
  return async (c, next) => {
    const header = c.req.header('authorization');
    if (header !== `Bearer ${authToken}`) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    await next();
  };
}
