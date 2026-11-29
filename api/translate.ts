import type { IncomingMessage, ServerResponse } from 'node:http';

interface FreeTranslateResponse {
  ja: string;
  romaji: string;
}

async function translateZhTwToJa(text: string): Promise<FreeTranslateResponse> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-TW&tl=ja&dt=t&dt=rm&q=${encodeURIComponent(
    text
  )}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
  });

  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status}`);
  }

  const data = (await res.json()) as unknown[];
  const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];

  let ja = '';
  let romaji = '';
  for (const seg of segments) {
    if (typeof seg?.[0] === 'string') {
      ja += seg[0];
    }
    if (seg?.[0] === null && typeof seg?.[2] === 'string') {
      romaji += seg[2];
    }
  }

  ja = ja.trim();
  if (!ja) throw new Error('Empty translation');
  return { ja, romaji: romaji.trim() };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const reqUrl = new URL(req.url ?? '/', 'http://localhost');
    const q = (reqUrl.searchParams.get('q') ?? '').trim().slice(0, 300);

    if (!q) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Missing query parameter q' }));
      return;
    }

    const translated = await translateZhTwToJa(q);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.end(JSON.stringify(translated));
  } catch {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Free translator proxy unavailable' }));
  }
}
