import type { APIRoute } from 'astro';
import { authenticated, isLocalRequest, reply } from '../../../lib/admin-session';
export const prerender = false;

export const GET: APIRoute = async (context) => reply(200, { active: await authenticated(context) });
export const DELETE: APIRoute = async ({session, request}) => {
  if (!isLocalRequest(request)) return reply(403, {error: 'Origin not allowed.'});
  await session?.destroy();
  return reply(200, {success:true});
};
