import { supabase } from '../lib/supabase';
import { blogPosts } from '../data/blogPosts';
export const prerender = false;
export async function GET() {
  let slugs = blogPosts.map(p => p.slug);
  if (supabase) {
    try {
      const {data} = await supabase.from('blogs').select('slug').eq('is_published',true);
      if (data?.length) slugs = data.map(p => p.slug);
    } catch { /* Use the same fallback as the blog index. */ }
  }
  const links = [...new Set(slugs)].filter(Boolean).map(slug =>
    '<url><loc>https://unitycompass.com/blog/' + encodeURIComponent(slug) + '</loc></url>').join('');
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + links + '</urlset>', {
    headers: {'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}
  });
}
