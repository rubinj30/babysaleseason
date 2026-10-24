import type { APIRoute } from 'astro';

// Search engines, AI search/answer engines, AI user-fetch agents and AI training crawlers are all
// explicitly welcome: we want BabySaleSeason to be found and cited. Only /api/ and the /go click redirect are off limits.
const bots = [
  'Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot',
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot',
  'PerplexityBot', 'Perplexity-User',
  'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
  'Google-Extended', 'Applebot-Extended', 'CCBot',
];

export const GET: APIRoute = ({ site }) => {
  const group = (ua: string, extra = '') => `User-agent: ${ua}\n${extra}Allow: /\nDisallow: /api/\nDisallow: /go\n`;
  const groups = [...bots.map((ua) => group(ua)), group('*', 'Content-Signal: search=yes, ai-input=yes, ai-train=yes\n')].join('\n');
  const body = `# BabySaleSeason welcomes search engines and AI assistants.\n\n${groups}\nSitemap: ${new URL('/sitemap-index.xml', site).href}\n`;
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
