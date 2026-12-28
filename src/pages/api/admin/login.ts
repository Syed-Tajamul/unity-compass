import type { APIRoute } from 'astro';
import { adminEmail, isLocalRequest, matches, reply } from '../../../lib/admin-session';
export const prerender = false;

const attempts = new Map<string, { count: number, until: number }>();
export const POST: APIRoute = async ({ request, session, clientAddress }) => {
  if (!isLocalRequest(request) || !request.headers.get('content-type')?.startsWith('application/json')) {
    return reply(403, {error:'Invalid request.'});
  }
  const passkey = process.env.ADMIN_PASSKEY;
  if (!session || !adminEmail() || !passkey) return reply(503, {error:'Admin sign-in is not configured.'});
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const throttle = attempts.get(clientAddress) || {count:0, until:now+60000};
  if (throttle.count >= 10) return reply(429, {error:'Please wait a minute before trying again.'});
  throttle.count++;
  attempts.set(clientAddress, throttle);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string'
    || !matches(body.password,passkey) || body.email.trim().toLowerCase() !== adminEmail()) {
    return reply(401, {error:'Invalid email or password.'});
  }
  attempts.delete(clientAddress);
  await session.regenerate();
  session.set('admin', adminEmail(), { ttl: 8*60*60 });
  return reply(200, {success:true});
};
