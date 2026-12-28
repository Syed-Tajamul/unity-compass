import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';

// Keep the existing Vercel integration isolated from the production Node build.
const onVercel = process.env.VERCEL === '1';
const adapter = onVercel
  ? (await import('@astrojs/vercel')).default()
  : node({ mode: 'standalone' });

export default defineConfig({
  site: 'https://unitycompass.com',
  output: 'server',
  server: { host: true },
  security: {
    checkOrigin: true,
    allowedDomains: [
      { hostname: 'unitycompass.com' },
      { hostname: 'www.unitycompass.com' },
      ...(onVercel
        ? [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean).map(hostname => ({ hostname }))
        : [{ hostname: process.env.HOSTINGER_PREVIEW_HOST || '*.hostingersite.com' }]),
      { hostname: '127.0.0.1', protocol: 'http' },
      { hostname: 'localhost', protocol: 'http' }
    ]
  },
  adapter,
  redirects: { '/careers': '/career/' },
  session: {
    ...(onVercel ? { driver: 'memory' } : {}),
    ttl: 28800,
    cookie: { name: '__Host-uc_admin', path: '/', sameSite: 'lax', secure: true, httpOnly: true }
  },
  integrations: [
    tailwind(),
    sitemap({
      filter: url => !/^\/(admin|api)(?:\/|$)/.test(new URL(url).pathname),
      customPages: ['https://unitycompass.com/blog/'],
      customSitemaps: ['https://unitycompass.com/sitemap-blog.xml']
    })
  ],
});
