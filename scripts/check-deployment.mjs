import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

// Run against a clean local build. Keep the production environment out of the child.
const host = '127.0.0.1';
const listener = createServer().listen(0, host);
await once(listener, 'listening');
const { port } = listener.address();
listener.close();
await once(listener, 'close');
const base = `http://${host}:${port}`;
const child = spawn(process.execPath, ['server.js'], {
  env: { HOST: host, PORT: String(port), NODE_ENV: 'production' },
  stdio: 'inherit'
});

async function check(path, status = 200) {
  const response = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, status, path + ' returned ' + response.status);
  return response;
}

try {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error('Server exited during startup');
    try {
      await check('/');
      break;
    } catch (error) {
      if (error.cause?.code !== 'ECONNREFUSED') throw error;
      await delay(100);
    }
  }
  for (const path of ['/', '/about-us/', '/contact/', '/career/', '/blog/', '/admin/']) {
    const page = await (await check(path)).text();
    assert.match(page, /<title[ >]/i, path);
    assert.match(page, /<\/html>/i, path);
  }
  assert.match(await (await check('/sitemap-index.xml')).text(), /sitemap-blog\.xml/);
  assert.match(await (await check('/sitemap-blog.xml')).text(), /<urlset/);
  assert.equal((await check('/jobs/?ref=test', 301)).headers.get('location'), '/career/?ref=test');
  assert.equal((await (await check('/api/admin/session')).json()).active, false);
  for (const endpoint of ['inquiries', 'applications', 'blogs', 'jobs']) {
    await check('/api/admin/' + endpoint, 401);
  }
  console.log('Hostinger startup, pages, sitemaps, redirect and admin access checks passed.');
} finally {
  child.kill();
}
