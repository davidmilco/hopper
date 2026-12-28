// Vercel Serverless Function: proxies allowed TMDB read endpoints using server-side TMDB_API_KEY.

const TMDB_BASE = 'https://api.themoviedb.org/3';

const ALLOWED_PATH_PATTERNS = [
  /^\/discover\/(movie|tv)$/,
  /^\/search\/(person|multi)$/,
  /^\/movie\/\d+\/credits$/,
  /^\/tv\/\d+\/aggregate_credits$/,
  /^\/person\/\d+\/combined_credits$/,
];

interface VercelRequest {
  method?: string;
  query: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) {
    res.status(500).json({ error: 'TMDB_API_KEY is not configured on the server.' });
    return;
  }

  const rawPath = Array.isArray(req.query.path) ? req.query.path[0] : req.query.path;
  if (!rawPath || !ALLOWED_PATH_PATTERNS.some((rx) => rx.test(rawPath))) {
    res.status(400).json({ error: 'Invalid or unsupported TMDB endpoint.' });
    return;
  }

  const targetUrl = new URL(`${TMDB_BASE}${rawPath}`);
  const isBearer = apiKey.length > 40;
  if (!isBearer) {
    targetUrl.searchParams.set('api_key', apiKey);
  }
  targetUrl.searchParams.set('language', 'en-US');

  for (const [k, v] of Object.entries(req.query)) {
    if (k === 'path' || v === undefined) continue;
    targetUrl.searchParams.set(k, Array.isArray(v) ? v[0] : v);
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      headers: isBearer ? { Authorization: `Bearer ${apiKey}` } : undefined,
    });
    const data = await upstream.json();
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(upstream.status).json(data);
  } catch {
    res.status(502).json({ error: 'Failed to reach TMDB.' });
  }
}
