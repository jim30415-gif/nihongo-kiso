#!/usr/bin/env node
/**
 * 礎・日本語 (KISO) — 免費開源 JLPT 詞庫轉換工具
 * ------------------------------------------------------------
 * 示範如何抓取開源授權的 JLPT N5～N1 CSV (jamsinclair/open-anki-jlpt-decks)
 * 並轉換為可直接匯入本 App 的 JSON 檔案！
 *
 * 使用方式：
 *   node scripts/fetch-open-data.mjs n5
 *   node scripts/fetch-open-data.mjs n4
 *   -> 會在 ./open-data-out/ 產生 jlpt-n5.json，直接拖進 App 的「免費資源 & 匯入」即可！
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const levelArg = (process.argv[2] || 'n5').toLowerCase();
if (!['n5', 'n4', 'n3', 'n2', 'n1'].includes(levelArg)) {
  console.error('請指定等級：n5 | n4 | n3 | n2 | n1');
  process.exit(1);
}

const sourceUrl = `https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/${levelArg}.csv`;
console.log(`正在下載開源 JLPT ${levelArg.toUpperCase()} 詞表：${sourceUrl}`);

const res = await fetch(sourceUrl);
if (!res.ok) {
  console.error(`下載失敗：HTTP ${res.status}`);
  process.exit(1);
}

const csvText = await res.text();
const lines = csvText.trim().split(/\r?\n/).slice(1); // skip header
const cards = [];

for (const line of lines) {
  // Simple quoted CSV split
  const cols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
  const clean = (s = '') => s.replace(/^"|"$/g, '').trim();
  const expression = clean(cols[0]);
  const reading = clean(cols[1]);
  const meaning = clean(cols[2]);
  if (!expression || !meaning) continue;
  cards.push({
    level: levelArg.toUpperCase(),
    frontJp: expression,
    reading: reading || expression,
    meaningZh: meaning, // 原資料為英文釋義，可保留或搭配翻譯補上繁中
    tags: ['open-anki-jlpt-decks', levelArg.toUpperCase()],
  });
}

const outDir = path.resolve(process.cwd(), 'open-data-out');
await fs.mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, `jlpt-${levelArg}.json`);
await fs.writeFile(outFile, JSON.stringify(cards, null, 2), 'utf-8');
console.log(`完成！共轉換 ${cards.length} 筆 ${levelArg.toUpperCase()} 單字至：${outFile}`);
console.log('請到 礎・日本語 App ->「免費資源 & 匯入」上傳此 JSON 即可併入地基複習系統。');
