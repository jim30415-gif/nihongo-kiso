import type { IncomingMessage, ServerResponse } from 'node:http';

interface FreeTranslateResponse {
  ja: string;
  romaji: string;
  provider: string;
}

function parseGoogleSinglePayload(data: unknown): { ja: string; romaji: string } | null {
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
  let ja = '';
  let romaji = '';
  for (const seg of data[0] as unknown[][]) {
    if (Array.isArray(seg)) {
      if (typeof seg[0] === 'string') ja += seg[0];
      if (seg[0] === null && typeof seg[2] === 'string') romaji += seg[2];
    }
  }
  ja = ja.trim();
  return ja ? { ja, romaji: romaji.trim() } : null;
}

async function translateZhTwToJa(text: string): Promise<FreeTranslateResponse> {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  };

  // Provider 1: Google translate_a/single (dict-chrome-ex — reliable from cloud IPs + includes romaji)
  try {
    const r = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=zh-TW&tl=ja&dt=t&dt=rm&q=${encodeURIComponent(
        text
      )}`,
      { headers }
    );
    if (r.ok) {
      const parsed = parseGoogleSinglePayload(await r.json());
      if (parsed) return { ...parsed, provider: 'google-dict' };
    }
  } catch {
    // try next
  }

  // Provider 2: clients5.google.com dict-chrome-ex
  try {
    const r = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=zh-TW&tl=ja&q=${encodeURIComponent(
        text
      )}`,
      { headers }
    );
    if (r.ok) {
      const data: unknown = await r.json();
      let ja = '';
      if (Array.isArray(data) && data.length > 0) {
        if (typeof data[0] === 'string') ja = data[0].trim();
        else if (Array.isArray(data[0]) && typeof data[0][0] === 'string') ja = String(data[0][0]).trim();
      }
      if (ja) return { ja, romaji: '', provider: 'google-c5' };
    }
  } catch {
    // try next
  }

  // Provider 3: Google translate_a/single (gtx)
  try {
    const r = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-TW&tl=ja&dt=t&dt=rm&q=${encodeURIComponent(
        text
      )}`,
      { headers }
    );
    if (r.ok) {
      const parsed = parseGoogleSinglePayload(await r.json());
      if (parsed) return { ...parsed, provider: 'google-gtx' };
    }
  } catch {
    // try next
  }

  // Provider 4: MyMemory free API
  try {
    const r = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=zh-TW|ja`,
      { headers }
    );
    if (r.ok) {
      const data = (await r.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      const ja = data?.responseData?.translatedText?.trim() ?? '';
      if (data?.responseStatus === 200 && ja && !ja.includes('MYMEMORY WARNING')) {
        return { ja, romaji: '', provider: 'mymemory' };
      }
    }
  } catch {
    // exhausted
  }

  throw new Error('All upstream free translation providers unavailable');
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
