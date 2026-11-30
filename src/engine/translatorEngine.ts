import {
  AUDIENCE_OPTIONS,
  OCCASION_OPTIONS,
  OFFLINE_PHRASE_ENTRIES,
} from '../data/phrasebookData';
import type {
  SpokenAudience,
  SpokenOccasion,
  SpokenRegisterVariant,
  SpokenTranslationResult,
} from '../types';

function scoreOfflineEntry(
  input: string,
  occasion: SpokenOccasion,
  entry: (typeof OFFLINE_PHRASE_ENTRIES)[number]
): number {
  const normalized = input.trim().toLowerCase();
  if (normalized === entry.titleZh.toLowerCase()) return 100;

  // Instant match for long/distinctive idiom keywords (4+ chars like 恭敬不如從命)
  for (const kw of entry.keywords) {
    if (kw.length >= 4 && normalized.includes(kw.toLowerCase())) {
      return 50;
    }
  }

  let score = entry.occasion === occasion ? 2 : 0;
  let keywordHits = 0;
  for (const kw of entry.keywords) {
    if (normalized.includes(kw.toLowerCase())) {
      score += 5;
      keywordHits++;
    }
  }
  // Require at least 2 keyword hits so free-form sentences go to real live translation
  if (keywordHits < 2) return 0;
  return score;
}

function stripLeadingPolitePrefix(jp: string): string {
  return jp
    .replace(/^(すみません、?|すみませんが、?|恐れ入りますが、?|申し訳ありませんが、?|失礼ですが、?|あの、?|ちょっと)/, '')
    .trim();
}

/**
 * Transforms a real translated Japanese sentence into 4 authentic register variants
 * tailored to the chosen occasion & audience.
 */
function adaptJapaneseToRegisters(
  baseJa: string,
  baseRomaji: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience,
  inputZh: string
): SpokenTranslationResult {
  const clean = baseJa.trim();
  const core = stripLeadingPolitePrefix(clean);
  const isQuestion = /[？?]$|か[。？?]?$/.test(clean);

  // 1. Casual / Friend (常體・タメ口)
  let friendJp = core
    .replace(/していただけますでしょうか[？?。]?$/, 'してくれる？')
    .replace(/していただけますか[？?。]?$/, 'してくれる？')
    .replace(/してもらえますか[？?。]?$/, 'してくれる？')
    .replace(/ていただけますか[？?。]?$/, 'てくれる？')
    .replace(/てもらえますか[？?。]?$/, 'てくれる？')
    .replace(/てもよろしいでしょうか[？?。]?$/, 'てもいい？')
    .replace(/てもいいですか[？?。]?$/, 'てもいい？')
    .replace(/てください[。]?$/, 'てくれる？')
    .replace(/お願いします[。]?$/, 'お願い！')
    .replace(/ありがとうございました[。]?$/, 'ありがとう！')
    .replace(/ありがとうございます[。]?$/, 'ありがとう！')
    .replace(/申し訳ございません[。]?$/, 'ごめんね！')
    .replace(/すみません[。]?$/, 'ごめん！')
    .replace(/んでいます[。]?$/, 'んでるよ！')
    .replace(/ています[。]?$/, 'てるよ！')
    .replace(/んでいました[。]?$/, 'んでたよ！')
    .replace(/ていました[。]?$/, 'てたよ！')
    .replace(/んでいません[。]?$/, 'んでないよ')
    .replace(/ていません[。]?$/, 'てないよ')
    .replace(/ありませんか[？?。]?$/, 'ない？')
    .replace(/ありますか[？?。]?$/, 'ある？')
    .replace(/ありません[。]?$/, 'ないよ。')
    .replace(/あります[。]?$/, 'あるよ。')
    .replace(/いませんか[？?。]?$/, 'いない？')
    .replace(/いますか[？?。]?$/, 'いる？')
    .replace(/いません[。]?$/, 'いないよ。')
    .replace(/います[。]?$/, 'いるよ。')
    .replace(/たいです[。]?$/, 'たいな！')
    .replace(/でしたか[？?。]?$/, 'だった？')
    .replace(/でした[。]?$/, 'だったよ。')
    .replace(/ですか[？?。]?$/, '？')
    .replace(/です[。]?$/, 'だよ。')
    .replace(/ませんか[？?。]?$/, 'ない？')
    .replace(/きましょう[。]?$/, 'こうよ！')
    .replace(/ぎましょう[。]?$/, 'ごうよ！')
    .replace(/しましょう[。]?$/, 'しようよ！')
    .replace(/ちましょう[。]?$/, 'とうよ！')
    .replace(/びましょう[。]?$/, 'ぼうよ！')
    .replace(/みましょう[。]?$/, 'もうよ！')
    .replace(/りましょう[。]?$/, 'ろうよ！')
    .replace(/いましょう[。]?$/, 'おうよ！')
    .replace(/ましょう[。]?$/, 'ようよ！')
    .replace(/ましたか[？?。]?$/, 'た？')
    .replace(/ました[。]?$/, 'たよ。')
    .replace(/ますか[？?。]?$/, 'る？')
    .replace(/ます[。]?$/, 'るよ。');

  if (occasion === 'apology_leave' && !/^ごめん/.test(friendJp)) {
    friendJp = `ごめん、${friendJp}`;
  } else if (occasion === 'casual' && isQuestion && !/^ねえ/.test(friendJp)) {
    friendJp = `ねえ、${friendJp}`;
  }

  // 2. Polite (同事・同學・初見面 丁寧語)
  let politeJp = clean;
  if (!/[。！？?!]$/.test(politeJp)) politeJp += '。';
  if (occasion === 'workplace' && !/^お疲れ様/.test(politeJp)) {
    politeJp = `お疲れ様です。${politeJp}`;
  } else if (
    (occasion === 'travel' || occasion === 'help' || occasion === 'apology_leave') &&
    !/^(すみません|ごめん|申し訳)/.test(politeJp)
  ) {
    politeJp = `すみません、${politeJp}`;
  }

  // 3. Staff (店員・服務人員)
  let staffJp = core;
  if (occasion === 'restaurant' || occasion === 'shopping' || occasion === 'travel' || occasion === 'help') {
    staffJp = staffJp.replace(/てください[。]?$/, 'ていただけますか？');
    if (!/^すみません/.test(staffJp)) {
      staffJp = `すみません、${staffJp}`;
    }
  } else {
    staffJp = staffJp
      .replace(/んでいます[。]?$/, 'んでいるんです。')
      .replace(/ています[。]?$/, 'ているんです。');
    if (!/[。！？?!]$/.test(staffJp)) staffJp += '。';
  }

  // 4. Keigo (上司・客戶・長輩 商業敬語)
  let keigoCore = core
    .replace(/てもらえますか[？?。]?$/, 'ていただけますでしょうか。')
    .replace(/てくれますか[？?。]?$/, 'ていただけますでしょうか。')
    .replace(/ていただけますか[？?。]?$/, 'ていただけますでしょうか。')
    .replace(/てもいいですか[？?。]?$/, 'てもよろしいでしょうか。')
    .replace(/てください[。]?$/, 'ていただけますでしょうか。')
    .replace(/んでいます[。]?$/, 'んでおります。')
    .replace(/ています[。]?$/, 'ております。')
    .replace(/んでいました[。]?$/, 'んでおりました。')
    .replace(/ていました[。]?$/, 'ておりました。')
    .replace(/ありますか[？?。]?$/, 'ございますでしょうか。')
    .replace(/ですか[？?。]?$/, 'でしょうか。')
    .replace(/お願いします[。]?$/, 'よろしくお願いいたします。')
    .replace(/ありがとうございます[。]?$/, '誠にありがとうございます。')
    .replace(/すみません[。]?$/, '大変申し訳ございません。');

  if (!/[。！？?!]$/.test(keigoCore)) keigoCore += '。';

  let keigoPrefix = '';
  if (occasion === 'workplace') keigoPrefix = 'お忙しいところ恐縮ですが、';
  else if (occasion === 'apology_leave') keigoPrefix = '大変申し訳ございません。';
  else if (isQuestion) keigoPrefix = '恐れ入りますが、';

  const keigoJp =
    keigoPrefix && !/^(恐れ入りますが|お忙しいところ|大変申し訳|誠)/.test(keigoCore)
      ? `${keigoPrefix}${keigoCore}`
      : keigoCore;

  const occLabel = OCCASION_OPTIONS.find((o) => o.id === occasion)?.label ?? '日常';
  const etiquetteMap: Record<SpokenOccasion, string> = {
    casual: '和朋友聊天省略「です／ます」、用「〜てるよ」「〜だよ」最自然；對初次見面或不太熟的人則保持丁寧語。',
    restaurant: '在日本餐廳叫店員時說「すみません！」即可，表達請求時加「〜お願いします」非常自然。',
    travel: '向路人或站務員問路前先加「すみません」，結束時說「助かりました（幫大忙了）」最道地！',
    workplace: '日本職場非常重視緩衝語（クッション言葉），例如「お忙しいところ恐縮ですが」與謙讓語「〜ております」。',
    apology_leave: '對上司或客戶請假道歉時，用「大変申し訳ございません」與「〜てもよろしいでしょうか」最得體。',
    shopping: '逛街詢問店員以「すみません、こちら〜」開頭最自然，拒絕推銷微笑說「大丈夫です」即可。',
    messaging: '傳 LINE 給主管或前輩記得用「承知しました」取代「了解です」。',
    help: '緊急或聽不懂時不用害羞，直接說「すみません、もう少しゆっくりお願いします」對方通常會放慢語速幫忙！',
  };

  const variants: Record<SpokenAudience, SpokenRegisterVariant> = {
    friend: {
      audience: 'friend',
      label: '親密朋友・家人（常體・タメ口）',
      jpRuby: friendJp,
      jpPlain: friendJp,
      romaji: targetAudience === 'friend' ? baseRomaji : '',
      toneNoteZh: '轉為自然親切的常體口語（如「〜ています → 〜てるよ」），適合熟人與家人。',
    },
    polite: {
      audience: 'polite',
      label: '同學・同事・初見面（丁寧語）',
      jpRuby: politeJp,
      jpPlain: politeJp,
      romaji: baseRomaji,
      toneNoteZh: `標準「です／ます」禮貌語體，適合「${occLabel}」中的平輩或初次互動對象。`,
    },
    staff: {
      audience: 'staff',
      label: '店員・服務人員（禮貌口語）',
      jpRuby: staffJp,
      jpPlain: staffJp,
      romaji: baseRomaji,
      toneNoteZh: '貼近日本日常互動的柔和禮貌語氣，對店員或服務人員自然不生硬。',
    },
    keigo: {
      audience: 'keigo',
      label: '上司・客戶・長輩（商業敬語）',
      jpRuby: keigoJp,
      jpPlain: keigoJp,
      romaji: '',
      toneNoteZh: '轉換為謙讓語／丁寧敬語表現（如「〜ております」「〜でしょうか」），對長輩與職場對象最得體。',
    },
  };

  return {
    inputZh,
    occasion,
    targetAudience,
    primary: variants[targetAudience],
    comparisons: (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map((a) => variants[a]),
    breakdown: [
      { term: clean, reading: baseRomaji || '標準譯句', roleZh: '核心即時翻譯日文（丁寧語基準句）' },
      {
        term: `${friendJp} ⇄ ${keigoJp}`,
        reading: '常體 ⇄ 敬語對照',
        roleZh: '觀察句尾從口語常體升級成敬語的變化方式',
      },
    ],
    etiquetteTipZh: `${etiquetteMap[occasion]}（若想讓成語或長句更貼近日本人思考方式，點右上角即可填入免費 Gemini API Key 升級 AI 模式！）`,
    engineUsed: 'free_cloud',
  };
}

function parseGoogleSingleJson(data: unknown): { ja: string; romaji: string } | null {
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

/**
 * Multi-provider free zh-TW -> ja translation cascade:
 * 1. Direct browser fetch to Google dict-chrome-ex (CORS *, uses user's own IP!)
 * 2. Direct browser fetch to clients5.google.com dict-chrome-ex (CORS *)
 * 3. Direct browser fetch to MyMemory free API (CORS *, 5,000 chars/day per user IP)
 * 4. Vercel serverless /api/translate fallback
 */
async function callFreeLiveTranslators(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): Promise<SpokenTranslationResult | null> {
  // 1. Direct browser: translate.googleapis.com dict-chrome-ex (CORS * + romaji)
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=zh-TW&tl=ja&dt=t&dt=rm&q=${encodeURIComponent(
        inputZh
      )}`
    );
    if (res.ok) {
      const parsed = parseGoogleSingleJson(await res.json());
      if (parsed) {
        return adaptJapaneseToRegisters(parsed.ja, parsed.romaji, occasion, targetAudience, inputZh);
      }
    }
  } catch {
    // try next
  }

  // 2. Direct browser: clients5.google.com dict-chrome-ex (CORS *)
  try {
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=zh-TW&tl=ja&q=${encodeURIComponent(
        inputZh
      )}`
    );
    if (res.ok) {
      const data: unknown = await res.json();
      let ja = '';
      if (Array.isArray(data) && data.length > 0) {
        if (typeof data[0] === 'string') ja = data[0].trim();
        else if (Array.isArray(data[0]) && typeof data[0][0] === 'string') ja = String(data[0][0]).trim();
      }
      if (ja) {
        return adaptJapaneseToRegisters(ja, '', occasion, targetAudience, inputZh);
      }
    }
  } catch {
    // try next
  }

  // 3. Direct browser: MyMemory free API (CORS *, per-device IP quota)
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(inputZh)}&langpair=zh-TW|ja`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      const ja = data?.responseData?.translatedText?.trim() ?? '';
      if (data?.responseStatus === 200 && ja && !ja.includes('MYMEMORY WARNING')) {
        return adaptJapaneseToRegisters(ja, '', occasion, targetAudience, inputZh);
      }
    }
  } catch {
    // try next
  }

  // 4. Same-origin Vercel /api/translate serverless fallback
  try {
    const res = await fetch(`/api/translate?q=${encodeURIComponent(inputZh)}`);
    if (res.ok) {
      const data = (await res.json()) as { ja?: string; romaji?: string };
      if (data?.ja) {
        return adaptJapaneseToRegisters(data.ja, data.romaji ?? '', occasion, targetAudience, inputZh);
      }
    }
  } catch {
    // all exhausted
  }

  return null;
}

async function callGeminiTranslator(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience,
  apiKey: string
): Promise<SpokenTranslationResult> {
  const occLabel = OCCASION_OPTIONS.find((o) => o.id === occasion)?.label ?? occasion;
  const audObj = AUDIENCE_OPTIONS.find((a) => a.id === targetAudience);
  const audLabel = audObj ? `${audObj.label}（${audObj.registerTag}）` : targetAudience;

  const systemPrompt = `你是一位精通台灣繁體中文與日本職場／日常文化禮儀的資深日語教師。
使用者會輸入一句想說的繁體中文，並指定【場合】與【說話對象】。
請產出最自然、地道、完全符合日本真實語境的日語說法（遇到中文成語或台灣口語請意譯成道地日語慣用句，切勿死板直譯），並提供 4 種對象語氣（friend常體、polite丁寧語、staff對店員、keigo敬語）的對照版本。

重要格式要求：
- 必須回傳嚴格合法的 JSON，不可有多餘 markdown 或文字。
- jpRuby 欄位中，只為漢字加上中括號振假名（不要把平假名包進去！），例如：今日[きょう]は体調[たいちょう]が悪[わる]いです。
- jpPlain 欄位則是純日文（不含中括號）。
- 所有說明、roleZh、toneNoteZh、etiquetteTipZh 一律使用台灣習慣的「繁體中文」。

JSON 結構如下：
{
  "variants": {
    "friend": { "jpRuby": "", "jpPlain": "", "romaji": "", "toneNoteZh": "" },
    "polite": { "jpRuby": "", "jpPlain": "", "romaji": "", "toneNoteZh": "" },
    "staff": { "jpRuby": "", "jpPlain": "", "romaji": "", "toneNoteZh": "" },
    "keigo": { "jpRuby": "", "jpPlain": "", "romaji": "", "toneNoteZh": "" }
  },
  "breakdown": [
    { "term": "關鍵日文詞彙或文法", "reading": "假名", "roleZh": "繁體中文用法解說" }
  ],
  "etiquetteTipZh": "針對該場合與對象的日本文化／禮儀／避坑小提醒"
}`;

  const userPrompt = `【場合】${occLabel}\n【主要對象】${audLabel}\n【想說的話（繁體中文）】${inputZh}`;

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError: Error | null = null;

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 140)}`);
      }

      const data = await res.json();
      const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error('Gemini 回傳空白內容');

      const parsed = JSON.parse(rawText);
      const labelMap: Record<SpokenAudience, string> = {
        friend: '親密朋友・家人（常體・タメ口）',
        polite: '同學・同事・初見面（丁寧語）',
        staff: '店員・服務人員（禮貌口語）',
        keigo: '上司・客戶・長輩（商業敬語）',
      };

      const comparisons: SpokenRegisterVariant[] = (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map(
        (aud) => ({
          audience: aud,
          label: labelMap[aud],
          jpRuby: parsed.variants?.[aud]?.jpRuby || parsed.variants?.[aud]?.jpPlain || '',
          jpPlain: parsed.variants?.[aud]?.jpPlain || '',
          romaji: parsed.variants?.[aud]?.romaji || '',
          toneNoteZh: parsed.variants?.[aud]?.toneNoteZh || '',
        })
      );

      const primary = comparisons.find((c) => c.audience === targetAudience) ?? comparisons[0];

      return {
        inputZh,
        occasion,
        targetAudience,
        primary,
        comparisons,
        breakdown: Array.isArray(parsed.breakdown) ? parsed.breakdown.slice(0, 6) : [],
        etiquetteTipZh: parsed.etiquetteTipZh || '',
        engineUsed: 'gemini',
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error('無法連線至 Gemini API');
}

export async function translateDailySpoken(params: {
  inputZh: string;
  occasion: SpokenOccasion;
  targetAudience: SpokenAudience;
  geminiApiKey?: string;
}): Promise<{ result: SpokenTranslationResult | null; warningZh?: string }> {
  const { inputZh, occasion, targetAudience, geminiApiKey } = params;

  // 1. Optional Gemini AI mode (if user supplied their free Gemini API key)
  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const result = await callGeminiTranslator(inputZh, occasion, targetAudience, geminiApiKey);
      return { result };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '連線失敗';
      const fallback = await runZeroSetupTranslation(inputZh, occasion, targetAudience);
      if (fallback) {
        return {
          result: fallback,
          warningZh: `Gemini API 呼叫失敗（${msg}），已自動切換為免費即時翻譯引擎。`,
        };
      }
      return {
        result: null,
        warningZh: `Gemini API 呼叫失敗（${msg}），且目前無法連線至免費翻譯服務，請確認網路連線。`,
      };
    }
  }

  // 2. Zero-setup free translation
  const result = await runZeroSetupTranslation(inputZh, occasion, targetAudience);
  if (!result) {
    return {
      result: null,
      warningZh:
        '目前無法連線免費翻譯服務（可能處於離線或短時間請求過多）。請檢查網路後重試，或點上方填入免費的 Google Gemini API Key 即可穩定翻譯任意句子！',
    };
  }
  return { result };
}

async function runZeroSetupTranslation(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): Promise<SpokenTranslationResult | null> {
  // 1. High-confidence curated native scenario / idiom match (e.g. 恭敬不如從命 -> お言葉に甘えて)
  let bestEntry = OFFLINE_PHRASE_ENTRIES[0];
  let bestScore = 0;

  for (const entry of OFFLINE_PHRASE_ENTRIES) {
    const sc = scoreOfflineEntry(inputZh, occasion, entry);
    if (sc > bestScore) {
      bestScore = sc;
      bestEntry = entry;
    }
  }

  if (bestScore >= 10) {
    const comparisons: SpokenRegisterVariant[] = (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map(
      (a) => bestEntry.variants[a]
    );
    return {
      inputZh,
      occasion,
      targetAudience,
      primary: bestEntry.variants[targetAudience],
      comparisons,
      breakdown: bestEntry.breakdown,
      etiquetteTipZh: bestEntry.etiquetteTipZh,
      engineUsed: 'offline_match',
    };
  }

  // 2. Real multi-provider live translation (direct browser CORS + /api/translate fallback)
  return await callFreeLiveTranslators(inputZh, occasion, targetAudience);
}
