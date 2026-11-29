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
  let score = entry.occasion === occasion ? 2 : 0;
  let keywordHits = 0;
  for (const kw of entry.keywords) {
    if (normalized.includes(kw.toLowerCase())) {
      score += 5;
      keywordHits++;
    }
  }
  // Require at least 2 distinct keyword hits so unrelated sentences go to live /api/translate
  if (keywordHits < 2) return 0;
  return score;
}

function stripLeadingPolitePrefix(jp: string): string {
  return jp
    .replace(/^(すみません、?|すみませんが、?|恐れ入りますが、?|申し訳ありませんが、?|失礼ですが、?|あの、?|ちょっと)/, '')
    .trim();
}

/**
 * Transforms a base natural Japanese sentence (from free /api/translate)
 * into 4 authentic register variants tailored to the selected occasion & audience.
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
    .replace(/ありませんか[？?。]?$/, 'ない？')
    .replace(/ありますか[？?。]?$/, 'ある？')
    .replace(/ありません[。]?$/, 'ないよ。')
    .replace(/あります[。]?$/, 'あるよ。')
    .replace(/いませんか[？?。]?$/, 'いない？')
    .replace(/いますか[？?。]?$/, 'いる？')
    .replace(/いません[。]?$/, 'いないよ。')
    .replace(/います[。]?$/, 'いるよ。')
    .replace(/でしたか[？?。]?$/, 'だった？')
    .replace(/でした[。]?$/, 'だったよ。')
    .replace(/ですか[？?。]?$/, '？')
    .replace(/です[。]?$/, 'だよ。')
    .replace(/ませんか[？?。]?$/, 'ない？')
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
  } else if (!/^すみません/.test(staffJp)) {
    staffJp = `すみません、${staffJp}`;
  }

  // 4. Keigo (上司・客戶・長輩 商業敬語)
  let keigoCore = core
    .replace(/てもらえますか[？?。]?$/, 'ていただけますでしょうか。')
    .replace(/てくれますか[？?。]?$/, 'ていただけますでしょうか。')
    .replace(/ていただけますか[？?。]?$/, 'ていただけますでしょうか。')
    .replace(/てもいいですか[？?。]?$/, 'てもよろしいでしょうか。')
    .replace(/てください[。]?$/, 'ていただけますでしょうか。')
    .replace(/ありますか[？?。]?$/, 'ございますでしょうか。')
    .replace(/ですか[？?。]?$/, 'でしょうか。')
    .replace(/お願いします[。]?$/, 'よろしくお願いいたします。')
    .replace(/ありがとうございます[。]?$/, '誠にありがとうございます。')
    .replace(/すみません[。]?$/, '大変申し訳ございません。');

  let keigoPrefix = '恐れ入りますが、';
  if (occasion === 'workplace') keigoPrefix = 'お忙しいところ恐縮ですが、';
  else if (occasion === 'apology_leave') keigoPrefix = '大変申し訳ございません。';
  else if (occasion === 'casual') keigoPrefix = 'もしよろしければ、';

  const keigoJp = /^(恐れ入りますが|お忙しいところ|大変申し訳|誠)/.test(keigoCore)
    ? keigoCore
    : `${keigoPrefix}${keigoCore}`;

  const occLabel = OCCASION_OPTIONS.find((o) => o.id === occasion)?.label ?? '日常';
  const etiquetteMap: Record<SpokenOccasion, string> = {
    casual: '和朋友聊天省略「です／ます」會更親切；對初次見面的人則保持丁寧語最保險。',
    restaurant: '在日本餐廳叫店員時說「すみません！」即可，表達請求時加「〜お願いします」非常自然。',
    travel: '向路人或站務員問路前先加「すみません」，結束時說「助かりました（幫大忙了）」最道地！',
    workplace: '日本職場非常重視緩衝語（クッション言葉），例如「お忙しいところ恐縮ですが」能大幅柔化請求語氣。',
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
      toneNoteZh: '拿掉生硬的敬語與前綴，改用自然口語常體，適合熟人與家人。',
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
      toneNoteZh: '加上「すみません」禮貌開場，點餐、購物或臨櫃詢問最自然道地。',
    },
    keigo: {
      audience: 'keigo',
      label: '上司・客戶・長輩（商業敬語）',
      jpRuby: keigoJp,
      jpPlain: keigoJp,
      romaji: '',
      toneNoteZh: `套用日本職場緩衝語「${keigoPrefix.replace(/[、。]$/, '')}」與委婉敬語結尾，禮貌周到。`,
    },
  };

  return {
    inputZh,
    occasion,
    targetAudience,
    primary: variants[targetAudience],
    comparisons: (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map((a) => variants[a]),
    breakdown: [
      { term: clean, reading: baseRomaji || '標準譯句', roleZh: '核心直譯日文（丁寧語基準句）' },
      {
        term: keigoPrefix.replace(/[、。]$/, ''),
        reading: '緩衝語（クッション言葉）',
        roleZh: '對長輩或職場對象開場必用的禮貌緩衝表現',
      },
    ],
    etiquetteTipZh: `${etiquetteMap[occasion]}（若於設定填入免費 Gemini API Key，還能解鎖更細膩的漢字振假名與語境改寫！）`,
    engineUsed: 'free_cloud',
  };
}

/** Smart offline fallback composer only used if completely offline and no match */
function composeOfflinePoliteFallback(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): SpokenTranslationResult {
  const trimmed = inputZh.trim();
  const isQuestion = /[嗎嘛呢？?請問怎麼哪裡幾點多少]/.test(trimmed);
  const isApology = /[抱歉不好意思對不起打擾麻煩]/.test(trimmed);

  let variants: Record<SpokenAudience, SpokenRegisterVariant>;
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
        romaji: 'Sumimasen, sukoshi yoroshii deshou ka.',
        toneNoteZh: '萬用禮貌開場句，適合接續道歉或說明狀況。',
      },
      staff: {
        audience: 'staff',
        label: '店員・服務人員',
        jpRuby: 'すみません、ちょっとお伺[うかが]いしたいことがあるのですが。',
        jpPlain: 'すみません、ちょっとお伺いしたいことがあるのですが。',
        romaji: 'Sumimasen, chotto oukagai shitai koto ga aru no desu ga.',
        toneNoteZh: '「お伺いしたいことがあるのですが」比直接問更有禮貌。',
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
  } else if (isQuestion) {
    variants = {
      friend: {
        audience: 'friend',
        label: '親密朋友・家人（常體）',
        jpRuby: 'ねえ、ちょっと聞[き]いてもいい？これってどうしたらいいかな？',
        jpPlain: 'ねえ、ちょっと聞いてもいい？これってどうしたらいいかな？',
        romaji: 'Nee, chotto kiitemo ii?',
        toneNoteZh: '「〜てもいい？」「〜かな？」是熟人詢問意見最自然的語尾。',
      },
      polite: {
        audience: 'polite',
        label: '一般同事・陌生人（丁寧語）',
        jpRuby: 'すみません、ひとつお聞[き]きしてもいいですか。',
        jpPlain: 'すみません、ひとつお聞きしてもいいですか。',
        romaji: 'Sumimasen, hitotsu okiki shitemo ii desu ka.',
        toneNoteZh: '柔和禮貌的詢問開場句。',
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
        toneNoteZh: '「ご教示（ごきょうじ）」為正式職場常用的「請指教／請告知」。',
      },
    };
  } else {
    variants = {
      friend: {
        audience: 'friend',
        label: '親密朋友・家人（常體）',
        jpRuby: 'そういえばさ、今日[きょう]こんなことがあったんだよ！',
        jpPlain: 'そういえばさ、今日こんなことがあったんだよ！',
        romaji: 'Souieba sa, kyou konna koto ga atta nda yo!',
        toneNoteZh: '朋友聊日常最常見的起手式。',
      },
      polite: {
        audience: 'polite',
        label: '一般同事・初見面（丁寧語）',
        jpRuby: 'なるほど、そういうことなんですね。とても参考[さんこう]になりました！',
        jpPlain: 'なるほど、そういうことなんですね。とても参考になりました！',
        romaji: 'Naruhodo, souiu koto nandesu ne.',
        toneNoteZh: '搭話回應時善用「〜なんですね」能讓對方感到親切共鳴。',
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
        toneNoteZh: '對長輩或前輩用「大変勉強になりました（受益良多）」最得體！',
      },
    };
  }

  return {
    inputZh: trimmed,
    occasion,
    targetAudience,
    primary: variants[targetAudience],
    comparisons: (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map((a) => variants[a]),
    breakdown: [
      { term: '恐れ入りますが', reading: 'おそれいりますが', roleZh: '不好意思打擾了（職場緩衝詞）' },
    ],
    etiquetteTipZh: '目前處於離線模式，已顯示通用禮貌語氣範例；連上網路後即可免費即時翻譯任意中文句子！',
    engineUsed: 'offline_composer',
  };
}

async function callFreeCloudTranslator(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): Promise<SpokenTranslationResult | null> {
  try {
    const res = await fetch(`/api/translate?q=${encodeURIComponent(inputZh)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { ja?: string; romaji?: string };
    if (!data?.ja) return null;
    return adaptJapaneseToRegisters(data.ja, data.romaji ?? '', occasion, targetAudience, inputZh);
  } catch {
    return null;
  }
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
}): Promise<{ result: SpokenTranslationResult; warningZh?: string }> {
  const { inputZh, occasion, targetAudience, geminiApiKey } = params;

  // 1. Optional Gemini AI mode (if user supplied their free Gemini API key)
  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const result = await callGeminiTranslator(inputZh, occasion, targetAudience, geminiApiKey);
      return { result };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '連線失敗';
      const fallback = await runZeroSetupTranslation(inputZh, occasion, targetAudience);
      return {
        result: fallback,
        warningZh: `Gemini API 呼叫失敗（${msg}），已自動切換為內建免費即時翻譯引擎。`,
      };
    }
  }

  // 2. Zero-setup free engine: curated native scenarios -> live free /api/translate + 4-register adapter -> offline fallback
  const result = await runZeroSetupTranslation(inputZh, occasion, targetAudience);
  return { result };
}

async function runZeroSetupTranslation(
  inputZh: string,
  occasion: SpokenOccasion,
  targetAudience: SpokenAudience
): Promise<SpokenTranslationResult> {
  // Check high-confidence curated native scenario match first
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

  // Translate ANY arbitrary Traditional Chinese sentence via free /api/translate + 4-register conversion!
  const freeCloud = await callFreeCloudTranslator(inputZh, occasion, targetAudience);
  if (freeCloud) return freeCloud;

  return composeOfflinePoliteFallback(inputZh, occasion, targetAudience);
}
