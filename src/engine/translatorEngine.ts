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

function scoreOfflineEntry(input: string, occasion: SpokenOccasion, entry: (typeof OFFLINE_PHRASE_ENTRIES)[number]): number {
  const normalized = input.trim().toLowerCase();
  let score = entry.occasion === occasion ? 3 : 0;
  for (const kw of entry.keywords) {
    if (normalized.includes(kw.toLowerCase())) {
      score += 5;
    }
  }
  // Character overlap bonus for short queries
  for (const ch of normalized) {
    if (ch.trim() && entry.titleZh.includes(ch)) {
      score += 0.4;
    }
  }
  return score;
}

/** Smart offline fallback composer when no exact phrasebook entry matches and no Gemini API key is set */
function composeOfflinePoliteFallback(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): SpokenTranslationResult {
  const trimmed = inputZh.trim();
  const isQuestion = /[嗎嘛呢？?請問怎麼哪裡幾點多少]/.test(trimmed);
  const isApology = /[抱歉不好意思對不起打擾麻煩]/.test(trimmed);
  const isRequest = /[請幫可以能不能方便借給]/.test(trimmed);

  let variants: Record<SpokenAudience, SpokenRegisterVariant>;
  let breakdown: { term: string; reading: string; roleZh: string }[];
  let etiquetteTipZh: string;

  if (isApology) {
    variants = {
      friend: {
        audience: 'friend',
        label: '親密朋友・家人（常體）',
        jpRuby: 'ごめんね、ちょっと相談[そうだん]なんだけど、いい？',
        jpPlain: 'ごめんね、ちょっと相談なんだけど、いい？',
        romaji: 'Gomen ne, chotto soudan nandakedo, ii?',
        toneNoteZh: '朋友間先說「ごめんね」搭配「ちょっと〜だけど」緩和開場。',
      },
      polite: {
        audience: 'polite',
        label: '一般同事・陌生人（丁寧語）',
        jpRuby: 'すみません、少[すこ]しよろしいでしょうか。お伝[つた]えしたいことがあるのですが。',
        jpPlain: 'すみません、少しよろしいでしょうか。お伝えしたいことがあるのですが。',
        romaji: 'Sumimasen, sukoshi yoroshii deshou ka. Otsutae shitai koto ga aru no desu ga.',
        toneNoteZh: '萬用禮貌開場句，適合接續道歉或說明狀況。',
      },
      staff: {
        audience: 'staff',
        label: '店員・服務人員',
        jpRuby: 'すみません、ちょっとお伺[うかが]いしたいことがあるのですが。',
        jpPlain: 'すみません、ちょっとお伺いしたいことがあるのですが。',
        romaji: 'Sumimasen, chotto oukagai shitai koto ga aru no desu ga.',
        toneNoteZh: '「お伺いしたいことがあるのですが（想請教一件事）」比直接問更有禮貌。',
      },
      keigo: {
        audience: 'keigo',
        label: '上司・客戶・長輩（敬語）',
        jpRuby: '大変[たいへん]恐縮[きょうしゅく]ですが、少々[しょうしょう]お時間[じかん]をいただけますでしょうか。',
        jpPlain: '大変恐縮ですが、少々お時間をいただけますでしょうか。',
        romaji: 'Taihen kyoushuku desu ga, shoushou ojikan wo itadakemasu deshou ka.',
        toneNoteZh: '「大変恐縮ですが」是對長輩／客戶表示歉意與打擾的最高雅緩衝語。',
      },
    };
    breakdown = [
      { term: '恐縮ですが', reading: 'きょうしゅくですが', roleZh: '非常不好意思（職場緩衝詞）' },
      { term: 'お伺いする', reading: 'おうかがいする', roleZh: '「詢問」的謙讓語' },
    ];
    etiquetteTipZh =
      '目前為「離線情境範本引擎」產出的通用禮貌架構。若要將你輸入的整段中文逐字精準翻成道地日語，只要到「設定」貼上免費的 Google Gemini API Key 即可解鎖！';
  } else if (isRequest || isQuestion) {
    variants = {
      friend: {
        audience: 'friend',
        label: '親密朋友・家人（常體）',
        jpRuby: 'ねえ、ちょっと聞[き]いてもいい？これってどうしたらいいかな？',
        jpPlain: 'ねえ、ちょっと聞いてもいい？これってどうしたらいいかな？',
        romaji: 'Nee, chotto kiitemo ii? Kore tte dou shitara ii kana?',
        toneNoteZh: '「〜てもいい？」「〜かな？」是熟人之間詢問意見最自然的語尾。',
      },
      polite: {
        audience: 'polite',
        label: '一般同事・陌生人（丁寧語）',
        jpRuby: 'すみません、ひとつお聞[き]きしてもいいですか。助[たす]けていただけると助[たす]かります。',
        jpPlain: 'すみません、ひとつお聞きしてもいいですか。助けていただけると助かります。',
        romaji: 'Sumimasen, hitotsu okiki shitemo ii desu ka. Tasukete itadakeru to tasukarimasu.',
        toneNoteZh: '「〜ていただけると助かります（若您能幫忙就太感謝了）」非常萬用且不強迫對方！',
      },
      staff: {
        audience: 'staff',
        label: '店員・服務人員',
        jpRuby: 'すみません、こちらについて教[おし]えていただけますか。',
        jpPlain: 'すみません、こちらについて教えていただけますか。',
        romaji: 'Sumimasen, kochira ni tsuite oshiete itadakemasu ka.',
        toneNoteZh: '指著商品、地圖或手機畫面搭配這句，在全日本旅遊幾乎無敵！',
      },
      keigo: {
        audience: 'keigo',
        label: '上司・客戶・長輩（敬語）',
        jpRuby: 'お忙[いそが]しいところ恐[おそ]れ入[い]りますが、ご教示[きょうじ]いただけますでしょうか。',
        jpPlain: 'お忙しいところ恐れ入りますが、ご教示いただけますでしょうか。',
        romaji: 'Oisogashii tokoro osoreirimasu ga, gokyouji itadakemasu deshou ka.',
        toneNoteZh: '「ご教示（ごきょうじ）」為書信或正式職場常用的「請指教／請告知」。',
      },
    };
    breakdown = [
      { term: '〜ていただけると助かります', reading: 'ていただけるとたすかります', roleZh: '如果能幫忙〜就幫大忙了（柔和請求）' },
      { term: 'こちらについて', reading: 'こちらについて', roleZh: '關於這個／這件事' },
    ];
    etiquetteTipZh =
      '目前使用內建離線句型引擎（尚未設定免費 Gemini API Key）。點下方「情境快選範例」可看完整對應句，或至「設定」輸入免費 Gemini Key 進行任意自由語句精準翻譯！';
  } else {
    variants = {
      friend: {
        audience: 'friend',
        label: '親密朋友・家人（常體）',
        jpRuby: 'そういえばさ、今日[きょう]こんなことがあったんだよ！',
        jpPlain: 'そういえばさ、今日こんなことがあったんだよ！',
        romaji: 'Souieba sa, kyou konna koto ga atta nda yo!',
        toneNoteZh: '「そういえばさ（話說啊）」＋「〜んだよ」是朋友聊日常最常見的起手式。',
      },
      polite: {
        audience: 'polite',
        label: '一般同事・初見面（丁寧語）',
        jpRuby: 'なるほど、そういうことなんですね。とても参考[さんこう]になりました！',
        jpPlain: 'なるほど、そういうことなんですね。とても参考になりました！',
        romaji: 'Naruhodo, souiu koto nandesu ne. Totemo sankou ni narimashita!',
        toneNoteZh: '搭話回應時善用「〜なんですね（原來是這樣啊）」能讓對方感到親切共鳴。',
      },
      staff: {
        audience: 'staff',
        label: '店員・服務人員',
        jpRuby: 'わかりました、ありがとうございます。お願[ねが]いします。',
        jpPlain: 'わかりました、ありがとうございます。お願いします。',
        romaji: 'Wakarimashita, arigatou gozaimasu. Onegaishimasu.',
        toneNoteZh: '簡短清晰又有禮貌的應對。',
      },
      keigo: {
        audience: 'keigo',
        label: '上司・客戶・長輩（敬語）',
        jpRuby: 'ご説明[せつめい]ありがとうございます。大変[たいへん]勉強[べんきょう]になりました。',
        jpPlain: 'ご説明ありがとうございます。大変勉強になりました。',
        romaji: 'Gosetsumei arigatou gozaimasu. Taihen benkyou ni narimashita.',
        toneNoteZh: '對長輩或前輩避免說「参考になりました」，改說「大変勉強になりました（受益良多）」更得體！',
      },
    };
    breakdown = [
      { term: '大変勉強になりました', reading: 'たいへんべんきょうになりました', roleZh: '受益良多（對長輩必用，避開「参考になりました」）' },
      { term: '〜なんですね', reading: 'なんですね', roleZh: '表達理解與共鳴的口語語氣' },
    ];
    etiquetteTipZh =
      '離線模式已依你選擇的對象提供自然語氣示範；若需翻譯這句特定中文的精確內容，建議至「設定」填入免費的 Google Gemini API Key 即可即時 AI 轉換！';
  }

  return {
    inputZh: trimmed,
    occasion,
    targetAudience,
    primary: variants[targetAudience],
    comparisons: (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map((a) => variants[a]),
    breakdown,
    etiquetteTipZh,
    engineUsed: 'offline_composer',
  };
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
請產出最自然、地道、完全符合日本真實語境的日語說法，並提供 4 種對象語氣（friend常體、polite丁寧語、staff對店員、keigo敬語）的對照版本。

重要格式要求：
- 必須回傳嚴格合法的 JSON，不可有多餘 markdown 或文字。
- jpRuby 欄位中，請為所有漢字加上中括號振假名，例如：今日[きょう]は体調[たいちょう]が悪[わる]いです。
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
}): Promise<{ result: SpokenTranslationResult; warningZh?: string }> {
  const { inputZh, occasion, targetAudience, geminiApiKey } = params;

  // 1. If user provided a free Gemini API Key, use live AI for exact situational translation!
  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const result = await callGeminiTranslator(inputZh, occasion, targetAudience, geminiApiKey);
      return { result };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '連線失敗';
      // Graceful fallback to offline engine so UX never breaks
      const offline = runOfflineMatch(inputZh, occasion, targetAudience);
      return {
        result: offline,
        warningZh: `Gemini API 呼叫失敗（${msg}），已自動切換為離線情境翻譯引擎。`,
      };
    }
  }

  // 2. Offline Hybrid Match (Zero setup!)
  return { result: runOfflineMatch(inputZh, occasion, targetAudience) };
}

function runOfflineMatch(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): SpokenTranslationResult {
  let bestEntry = OFFLINE_PHRASE_ENTRIES[0];
  let bestScore = -1;

  for (const entry of OFFLINE_PHRASE_ENTRIES) {
    const sc = scoreOfflineEntry(inputZh, occasion, entry);
    if (sc > bestScore) {
      bestScore = sc;
      bestEntry = entry;
    }
  }

  if (bestScore >= 5) {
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

  return composeOfflinePoliteFallback(inputZh, occasion, targetAudience);
}
