import type { APIRoute } from 'astro';
export const prerender = false;
const moved: Record<string, string> = {
  "/unity-compass-year-in-review-how-we-empower-businesses-to-scale": "/blog/unity-compass-year-in-review-how-we-empower-businesses-to-scale",
  "/the-2026-cybersecurity-checklist-for-small-to-mid-sized-businesses": "/blog/the-2026-cybersecurity-checklist-for-small-to-mid-sized-businesses",
  "/the-roi-of-business-consulting-why-every-startup-needs-a-mentor": "/blog/the-roi-of-business-consulting-why-every-startup-needs-a-mentor",
  "/digital-transformation-is-your-it-infrastructure-ready-for-ai": "/blog/digital-transformation-is-your-it-infrastructure-ready-for-ai",
  "/5-common-mistakes-in-federal-proposals-and-how-to-avoid-them": "/blog/5-common-mistakes-in-federal-proposals-and-how-to-avoid-them",
  "/the-future-of-work-why-agile-staffing-is-the-key-to-business-growth-in-2026": "/blog/the-future-of-work-why-agile-staffing-is-the-key-to-business-growth-in-2026",
  "/category/uncategorized": "/blog/",
  "/jobs": "/career/",
  "/elementor-8": "/",
  "/wp-content/uploads/2026/09/Group-146.pdf": "/documents/capability-statement.pdf",
  "/sitemap.xml": "/sitemap-index.xml"
};
export const GET: APIRoute = ({url}) => {
  const from = url.pathname.replace(/\/+$/, '');
  if (Object.hasOwn(moved,from)) {
    return new Response(null, {status:301, headers:{Location:moved[from]+url.search}});
  }
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page unavailable | Unity Compass</title><body style="margin:10% auto;padding:24px;max-width:620px;font:18px/1.6 system-ui;color:#0b2553"><strong>Unity Compass</strong><h1>Page unavailable</h1><p>This link may have moved or expired.</p><a href="/">Home</a> · <a href="/career/">Current openings</a> · <a href="/contact/">Contact us</a></body></html>',{status:404,headers:{'Content-Type':'text/html; charset=utf-8'}});
};
