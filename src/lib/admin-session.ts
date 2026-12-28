import type { APIContext, APIRoute } from 'astro';
import { timingSafeEqual } from 'node:crypto';

export function reply(status: number, data: unknown) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function isLocalRequest(request: Request) {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch { return false; }
}

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

export function matches(value: string, expected: string) {
  const a = Buffer.from(value);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a,b);
}

export async function authenticated(context: APIContext) {
  if (!process.env.ADMIN_PASSKEY || !adminEmail() || !context.session) return false;
  return (await context.session.get('admin')) === adminEmail();
}

export function adminOnly(handler: APIRoute): APIRoute {
  return async (context) => {
    if (!isLocalRequest(context.request) || !(await authenticated(context))) {
      return reply(401, { error: 'Please sign in.' });
    }
    if (!process.env.PUBLIC_SUPABASE_URL || !process.env.PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return reply(503, { error: 'Database connection is not configured.' });
    }
    const response = await handler(context);
    response.headers.set('Cache-Control','private, no-store');
    return response;
  };
}
