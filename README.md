# 礎・日本語 KISO — N5～N1 地基鞏固日語學習 PWA

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjim30415-gif%2Fnihongo-kiso)

專為**繁體中文母語者**打造的零成本日語全方位學習 PWA（Progressive Web App），解決「單字文法讀到 N3 卻因久沒讀忘記進度、重讀浪費時間、繼續讀又跳過基礎」的痛點。

## 核心特色

1. **N5～N1 地基進度地圖（Foundation Health Map）**
   - 以 `N5 → N1 × 八大能力（單字、一般文法、動詞變化、形容詞變化、助詞用法、句型、閱讀、聽力）` 網格視覺化標示每個單元的真實健康度：**固（穩固）／鏽（久沒讀生鏽）／補（近期答錯破口）／未（未讀）**。
   - 隔一陣子回來不用從頭重讀，也不會跳過基礎盲點。

2. **地基鎖定補救機制（Foundation-Lock Adaptive Recovery）**
   - 只要低於目前主線目標（或 N5／N4 核心基礎）的題目答錯，系統立刻啟動**地基鎖定模式**。
   - 鎖定期間只出同低難度（優先同弱項規則）的補強題組，必須**連續答對指定次數（預設 4 題，可調 3～7 題）**才解鎖回到原進度；中途答錯連勝歸零。

3. **互動動詞＆形容詞活用引擎**
   - 程式演算法即時推演五段、一段、不規則動詞（10 種活用形，含 `行く→行って`、`帰る`、`来る`、`する`）與い形容詞／な形容詞（含 `いい→よかった`、`きれい`、`有名`、`嫌い` 陷阱題），並提供步驟式繁體中文解析。

4. **日常口語情境翻譯區（混合模式）**
   - 輸入繁體中文，選擇「8 大場合 × 4 種對象（親密朋友常體／同事丁寧語／店員服務人員／上司客戶商業敬語）」，同步輸出四種語氣對照、振假名、羅馬拼音、發音朗讀、字詞拆解與日本文化禮儀提醒。
   - 內建離線情境引擎零設定可用；亦可於「設定」填入免費 **Google Gemini API Key** 解鎖任意句子 AI 精準轉換，並可一鍵加入複習庫。

5. **免費開源資源整合 ＆ Anki 牌組匯入**
   - 內建嚴選免費學習資源清單（日本國際交流基金會《いろどり IRODORI》繁中版 PDF+MP3、NHK News Web Easy、Tadoku 分級繪本、青空文庫、OpenJLPT、JMdict、Tatoeba、出口日語、時雨の町、VOICEVOX）。
   - 支援匯入 Anki 匯出文字檔（`.txt`/`.tsv`）、CSV 與 JSON；另附 `scripts/fetch-open-data.mjs` 可抓取開源 JLPT N5～N1 CSV 詞表。

6. **免費跨裝置雲端同步（Supabase Free Tier）**
   - 本機優先（`localStorage`）免註冊即開即用。
   - 內建完整 `@supabase/supabase-js` 認證與雙向同步，將 `supabase/schema.sql` 貼入免費 Supabase SQL Editor 執行一次，即可手機與電腦跨裝置同步進度與牌組。

## 零成本部署與啟動

```bash
npm install
npm run dev       # 本機開發預覽
npm run build     # 建置正式版 PWA（可直接免費部署至 Vercel / Cloudflare Pages / GitHub Pages）
```

### 啟用免費 Supabase 跨裝置同步（2 分鐘）
1. 到 [supabase.com](https://supabase.com/) 建立免費專案（無須信用卡）。
2. 進入專案 **SQL Editor**，貼上 `supabase/schema.sql` 內容並執行。
3. 到 **Project Settings → API** 複製 `Project URL` 與 `anon public key`，貼到本 App 的「雲端同步＆設定」頁（或填入 `.env`）並註冊登入即可跨裝置雙向同步！
