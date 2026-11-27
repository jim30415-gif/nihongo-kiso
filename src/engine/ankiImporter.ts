import type { CustomCard, JlptLevel } from '../types';

function stripAnkiHtml(raw: string): string {
  return raw
    .replace(/\[sound:[^\]]+\]/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/^"(.*)"$/, '$1')
    .replace(/""/g, '"')
    .trim();
}

function splitCsvLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') return line.split('\t').map(stripAnkiHtml);
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cols.push(stripAnkiHtml(cur));
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(stripAnkiHtml(cur));
  return cols;
}

function detectJlptFromText(text: string, fallback: JlptLevel): JlptLevel {
  const upper = text.toUpperCase();
  if (upper.includes('N5')) return 'N5';
  if (upper.includes('N4')) return 'N4';
  if (upper.includes('N3')) return 'N3';
  if (upper.includes('N2')) return 'N2';
  if (upper.includes('N1')) return 'N1';
  return fallback;
}

export interface ParsedImportPreview {
  cards: CustomCard[];
  skippedLines: number;
  detectedFormat: 'json' | 'anki_tsv' | 'csv';
}

/**
 * Parses Anki exported text (.txt / .tsv), OpenJLPT CSV, or JSON into CustomCard items.
 * Supports:
 * - Anki 2.1+ headers (#separator:tab, #html:true)
 * - 2 columns: [Japanese, Meaning]
 * - 3 columns: [Japanese, Reading, Meaning]
 * - 4+ columns: [Japanese, Reading, Meaning, ExampleJp, ExampleZh, Level/Tags...]
 * - JSON arrays with { word/expression/frontJp, reading/kana, meaning/meaningZh, level }
 */
export function parseAnkiOrDatasetText(
  content: string,
  defaultLevel: JlptLevel,
  defaultCategory: 'vocab' | 'grammar' | 'pattern' = 'vocab'
): ParsedImportPreview {
  const trimmed = content.trim();
  const nowIso = new Date().toISOString();

  // 1. JSON format
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : parsed.cards || parsed.items || parsed.vocabulary || [];
      const cards: CustomCard[] = [];
      let skipped = 0;

      for (const row of arr) {
        const front = stripAnkiHtml(String(row.frontJp ?? row.word ?? row.expression ?? row.kanji ?? row.jp ?? ''));
        const reading = stripAnkiHtml(String(row.reading ?? row.kana ?? row.furigana ?? ''));
        const meaning = stripAnkiHtml(
          String(row.meaningZh ?? row.meaning ?? row.translation ?? row.zh ?? row.back ?? '')
        );
        if (!front || !meaning) {
          skipped++;
          continue;
        }
        const level = detectJlptFromText(String(row.level ?? row.jlpt ?? ''), defaultLevel);
        cards.push({
          id: `imp-${Date.now()}-${cards.length}-${Math.random().toString(36).slice(2, 6)}`,
          source: 'anki',
          level,
          category: defaultCategory,
          frontJp: front,
          reading: reading || front,
          meaningZh: meaning,
          exampleJp: row.exampleJp || row.example || undefined,
          exampleZh: row.exampleZh || undefined,
          notes: row.notes || undefined,
          tags: Array.isArray(row.tags) ? row.tags : ['匯入'],
          createdAt: nowIso,
        });
      }
      return { cards, skippedLines: skipped, detectedFormat: 'json' };
    } catch {
      // Fall through to CSV/TSV parser
    }
  }

  // 2. Anki TSV / CSV format
  const rawLines = trimmed.split(/\r?\n/);
  let delimiter = '\t';
  const dataLines: string[] = [];

  for (const line of rawLines) {
    const l = line.trim();
    if (!l) continue;
    if (l.startsWith('#')) {
      if (l.toLowerCase().includes('comma')) delimiter = ',';
      if (l.toLowerCase().includes('tab')) delimiter = '\t';
      continue;
    }
    dataLines.push(line);
  }

  // Auto-detect delimiter from first non-comment line
  if (dataLines.length > 0 && !dataLines[0].includes('\t') && dataLines[0].includes(',')) {
    delimiter = ',';
  }

  const cards: CustomCard[] = [];
  let skipped = 0;

  dataLines.forEach((line, idx) => {
    const cols = splitCsvLine(line, delimiter);
    // Skip header row if it looks like column names
    if (
      idx === 0 &&
      /^(expression|word|kanji|front|japanese|日文|單字)$/i.test(cols[0] ?? '')
    ) {
      return;
    }

    if (cols.length < 2) {
      skipped++;
      return;
    }

    let front = cols[0];
    let reading = '';
    let meaning = '';
    let exampleJp: string | undefined;
    let exampleZh: string | undefined;
    let level = defaultLevel;

    if (cols.length === 2) {
      meaning = cols[1];
    } else {
      // Check if col[1] looks like Kana reading (mostly hiragana/katakana)
      const isKana = /^[\u3040-\u30FFー・\s（）()]+$/.test(cols[1]);
      if (isKana) {
        reading = cols[1];
        meaning = cols[2] || '';
        exampleJp = cols[3] || undefined;
        exampleZh = cols[4] || undefined;
      } else {
        meaning = cols[1];
        exampleJp = cols[2] || undefined;
        exampleZh = cols[3] || undefined;
      }
      // Check trailing columns for JLPT level tags (e.g. N5, JLPT_N4)
      const tailText = cols.slice(2).join(' ');
      level = detectJlptFromText(tailText, defaultLevel);
    }

    if (!front || !meaning) {
      skipped++;
      return;
    }

    cards.push({
      id: `anki-${Date.now()}-${cards.length}-${Math.random().toString(36).slice(2, 6)}`,
      source: 'anki',
      level,
      category: defaultCategory,
      frontJp: front,
      reading: reading || front,
      meaningZh: meaning,
      exampleJp,
      exampleZh,
      tags: ['Anki匯入', level],
      createdAt: nowIso,
    });
  });

  return {
    cards,
    skippedLines: skipped,
    detectedFormat: delimiter === '\t' ? 'anki_tsv' : 'csv',
  };
}
