import type { IncomingMessage, ServerResponse } from 'node:http';

function splitJapaneseChunks(text: string, maxLen = 170): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  const sentences = cleaned.split(/(?<=[。！？!?、\n])/);
  let buf = '';

  for (const seg of sentences) {
    if ((buf + seg).length <= maxLen) {
      buf += seg;
    } else {
      if (buf.trim()) chunks.push(buf.trim());
      if (seg.length <= maxLen) {
        buf = seg;
      } else {
        for (let i = 0; i < seg.length; i += maxLen) {
          chunks.push(seg.slice(i, i + maxLen));
        }
        buf = '';
      }
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.slice(0, 6);
}

async function fetchJapaneseTtsChunk(chunk: string): Promise<Buffer> {
  const endpoints = [
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=ja&q=${encodeURIComponent(chunk)}`,
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ja&q=${encodeURIComponent(chunk)}`,
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.includes('audio') || contentType.includes('mpeg')) {
          const arr = await res.arrayBuffer();
          if (arr.byteLength > 100) {
            return Buffer.from(arr);
          }
        }
      }
    } catch {
      // Try next endpoint
    }
  }
  throw new Error('Upstream Japanese TTS unavailable');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const reqUrl = new URL(req.url ?? '/', 'http://localhost');
    const q = (reqUrl.searchParams.get('q') ?? '').trim().slice(0, 600);

    if (!q) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Missing query parameter q' }));
      return;
    }

    const chunks = splitJapaneseChunks(q);
    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      buffers.push(await fetchJapaneseTtsChunk(chunk));
    }

    const combined = Buffer.concat(buffers);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.setHeader('Content-Length', String(combined.byteLength));
    res.end(combined);
  } catch {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Japanese TTS proxy unavailable' }));
  }
}
