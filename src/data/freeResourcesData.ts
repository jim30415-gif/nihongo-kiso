export interface FreeResourceItem {
  id: string;
  name: string;
  provider: string;
  url: string;
  levels: string;
  categories: string[];
  languageNote: string;
  licenseOrCost: string;
  whyGreatZh: string;
  importableToApp?: boolean;
}

export const FREE_RESOURCES: FreeResourceItem[] = [
  // 1. 可匯入本 App 的開源詞庫與例句資料集
  {
    id: 'res-openjlpt',
    name: 'OpenJLPT 開源 N5～N1 資料集',
    provider: 'GitHub (evanclan/OpenJLPT)',
    url: 'https://github.com/evanclan/OpenJLPT',
    levels: 'N5 ～ N1',
    categories: ['單字', '漢字', '例句', '開源資料'],
    languageNote: '日文＋英文（可匯入本 App 後搭配 Gemini 批次補繁中）',
    licenseOrCost: '完全免費・開源授權 (JSON / CSV / SQLite)',
    whyGreatZh: '結構最乾淨且授權合規的 JLPT N5～N1 開放詞彙與例句集，可直接下載 CSV 透過下方「Anki/CSV 匯入器」灌進本 App 擴充到上萬單字。',
    importableToApp: true,
  },
  {
    id: 'res-open-anki',
    name: 'Open Anki JLPT Decks (N5–N1 CSV)',
    provider: 'GitHub (jamsinclair/open-anki-jlpt-decks)',
    url: 'https://github.com/jamsinclair/open-anki-jlpt-decks',
    levels: 'N5 ～ N1',
    categories: ['單字', 'Anki', '開源資料'],
    languageNote: '可直接下載 n5.csv ～ n1.csv',
    licenseOrCost: '完全免費・開源 CSV / Anki 牌組',
    whyGreatZh: '若你原本就有用 Anki，這套開源牌組把每個等級拆成純文字 CSV，最容易整理成自己的繁中單字庫並匯入本 App。',
    importableToApp: true,
  },
  {
    id: 'res-jmdict',
    name: 'JMdict / EDICT 日語開放大辭典',
    provider: 'EDRDG (Electronic Dictionary Research and Development Group)',
    url: 'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project',
    levels: 'N5 ～ N1+',
    categories: ['單字', '字典', '開源資料'],
    languageNote: '超過 20 萬詞條、詞性標註完整（動詞五段/一段分類精確）',
    licenseOrCost: 'CC BY-SA 4.0 完全免費',
    whyGreatZh: '幾乎所有免費日文字典 App（如 Jisho、Yomitan）背後的開源核心資料庫，用來查動詞自他、詞類與假名讀音最權威。',
    importableToApp: true,
  },
  {
    id: 'res-tatoeba',
    name: 'Tatoeba 雙語例句語料庫（日文 ↔ 中文）',
    provider: 'Association Tatoeba',
    url: 'https://tatoeba.org/zh-tw/',
    levels: 'N5 ～ N1',
    categories: ['句型', '例句', '聽力', '開源資料'],
    languageNote: '支援日文 (jpn) 與繁體中文 (cmn) 雙語篩選與下載',
    licenseOrCost: 'CC BY 2.0 / CC0 完全免費（部分附真人錄音）',
    whyGreatZh: '免費下載「日文↔中文」對應句表 (TSV)，能快速補充海量日常句型例句與閱讀練習，直接匯入本 App 的句型複習庫。',
    importableToApp: true,
  },

  // 2. 官方完全免費教材（繁體中文＋真人 MP3 音檔！）
  {
    id: 'res-irodori',
    name: '《いろどり IRODORI 生活日語》官方繁體中文版',
    provider: '日本國際交流基金會 (The Japan Foundation)',
    url: 'https://www.irodori.jpf.go.jp/en/editions.html',
    levels: '入門 A1 ～ 初級 A2 (N5～N4)',
    categories: ['單字', '文法', '聽力', '口語'],
    languageNote: '官方繁體中文教材 PDF ＋ 全套免費真人 MP3 音檔！',
    licenseOrCost: '日本政府官方資助・100% 免費下載',
    whyGreatZh: '打地基神作！全彩 PDF 教材、文法筆記、單字表加上超高音質日本人錄音 MP3，涵蓋點餐、職場、看醫生、生活對話，非常適合把 N5～N4 地基補到滴水不漏。',
  },
  {
    id: 'res-nhk-easy',
    name: 'NHK NEWS WEB EASY（附振假名＋朗讀）',
    provider: 'NHK 日本放送協會',
    url: 'https://www3.nhk.or.jp/news/easy/',
    levels: 'N4 ～ N3',
    categories: ['閱讀', '聽力'],
    languageNote: '全日文但每個漢字都有振假名、點單字可看淺白日文解釋＋真人新聞朗讀',
    licenseOrCost: '完全免費・每日更新',
    whyGreatZh: '從課本跨向真實日文的最佳橋樑！每天一篇 3 分鐘新聞，同時練 N4～N3 閱讀與聽力，剛好切中你現在「卡在 N3 想把實力變扎實」的階段。',
  },
  {
    id: 'res-nhk-world',
    name: 'NHK WORLD 簡明日語（繁體中文版）',
    provider: 'NHK WORLD-JAPAN',
    url: 'https://www.nhk.or.jp/lesson/zh-tw/',
    levels: 'N5 ～ N4',
    categories: ['文法', '聽力', '口語'],
    languageNote: '完整繁體中文講解＋48 課廣播劇音檔與 PDF',
    licenseOrCost: '完全免費',
    whyGreatZh: '標準東京腔對話搭配繁體中文講義，特別適合補強基礎句型與自然發音語調。',
  },
  {
    id: 'res-tadoku',
    name: 'NPO 多言語多讀（Tadoku 免費分級繪本）',
    provider: 'NPO 多言語多読',
    url: 'https://tadoku.org/japanese/en/free-books-en/',
    levels: 'Lv.0 ～ Lv.5 (N5 ～ N2)',
    categories: ['閱讀', '聽力'],
    languageNote: '附插圖、振假名與部分朗讀音檔',
    licenseOrCost: '免費線上閱讀與 PDF 下載',
    whyGreatZh: '不用查字典也能靠上下文讀懂的分級故事書，專門培養「不靠中翻日直覺讀懂日文」的語感。',
  },
  {
    id: 'res-aozora',
    name: '青空文庫（Aozora Bunko）',
    provider: '青空文庫志工社群',
    url: 'https://www.aozora.gr.jp/',
    levels: 'N2 ～ N1',
    categories: ['閱讀'],
    languageNote: '公版日本文學名著（夏目漱石、芥川龍之介、太宰治等），附振假名',
    licenseOrCost: '公有領域 Public Domain・完全免費',
    whyGreatZh: '進入 N2～N1 後最棒的免費長文閱讀寶庫，可練習高階書面語、古語殘留與抽象評述。',
  },

  // 3. 繁體中文免費文法系統資源
  {
    id: 'res-deguchi',
    name: '出口日語（YouTube N5～N1 全套免費文法課）',
    provider: '出口仁老師',
    url: 'https://www.youtube.com/@deguchi/playlists',
    levels: 'N5 ～ N1',
    categories: ['文法', '句型', '聽力'],
    languageNote: '日籍老師用流利中文（繁中字幕）逐條講解 N5 到 N1 文法',
    licenseOrCost: 'YouTube 完全免費觀看',
    whyGreatZh: '台灣自學者口碑最高的免費 N5～N1 完整文法系統影片，當你在本 App 觸發某個文法地基破口時，搭配出口老師對應單元的講解吸收極快！',
  },
  {
    id: 'res-sigure',
    name: '時雨の町（繁體中文日語自學文法與單字）',
    provider: '時雨の町',
    url: 'https://www.sigure.tw/',
    levels: 'N5 ～ N1',
    categories: ['文法', '動詞變化', '助詞', '單字'],
    languageNote: '台灣繁體中文母語者觀點編寫，易混淆助詞與動詞變化解說非常清晰',
    licenseOrCost: '大量免費教學文章',
    whyGreatZh: '針對繁體中文母語者最常搞混的「は／が」、「に／で」、自他動詞、敬語等盲點有極清楚的圖表對照。',
  },
  {
    id: 'res-minato',
    name: 'JF Japanese e-Learning Minato',
    provider: '日本國際交流基金會',
    url: 'https://minato-jf.jp/',
    levels: 'A1 ～ B1 (N5 ～ N3)',
    categories: ['文法', '閱讀', '聽力', '口語'],
    languageNote: '官方免費線上互動自學課程（含多語介面）',
    licenseOrCost: '免費註冊使用',
    whyGreatZh: '有系統的官方分級互動課與聽力練習，適合搭配本 App 的地基複習系統交叉演練。',
  },

  // 4. 免費語音與 AI 技術底座
  {
    id: 'res-voicevox',
    name: 'VOICEVOX 開源日語語音合成引擎',
    provider: 'ヒホ / VOICEVOX 開源專案',
    url: 'https://voicevox.hiroshiba.jp/',
    levels: '全等級聽力與口語',
    categories: ['聽力', '語音引擎'],
    languageNote: '比瀏覽器內建 TTS 更接近真人的多角色日語發音（支援本機 API）',
    licenseOrCost: '開源免費（個人學習使用免費）',
    whyGreatZh: '若在電腦端安裝啟動 VOICEVOX，只要到本 App「設定」啟用本機端點 (http://127.0.0.1:50021)，就能用高擬真日本人聲朗讀所有例句與聽力！',
  },
  {
    id: 'res-gemini',
    name: 'Google AI Studio — Gemini API 免費額度',
    provider: 'Google',
    url: 'https://aistudio.google.com/apikey',
    levels: '日常口語翻譯',
    categories: ['日常口語', 'AI 引擎'],
    languageNote: '繁體中文 ↔ 自然日語場合／敬語精準轉換',
    licenseOrCost: '提供免費層級額度（個人學習極夠用）',
    whyGreatZh: '申請免費 API Key 貼到本 App「設定」後，日常口語區即可對你輸入的任何中文句子，依場合與對象產出最道地的常體／丁寧語／敬語對照！',
  },
];
