import type { ListeningTurn } from '../types';

let activeDialogueCancelled = false;
let activeAudioEl: HTMLAudioElement | null = null;
const cloudAudioCache = new Map<string, string>();

export interface SpeakResult {
  ok: boolean;
  engine?: 'voicevox' | 'cloud_ja' | 'browser_ja';
  errorZh?: string;
}

export function stopSpeech(): void {
  activeDialogueCancelled = true;
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Strip any accidental ruby bracket annotations (`食[た]べる` -> `食べる`)
 * and normalize punctuation before sending to Japanese TTS.
 */
function sanitizeJapaneseForTts(raw: string): string {
  return raw
    .replace(/\[[^\]]+\]/g, '')
    .replace(/＋名詞/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isVerifiedJapaneseVoice(v: SpeechSynthesisVoice): boolean {
  const lang = (v.lang || '').toLowerCase().replace('_', '-');
  const name = (v.name || '').toLowerCase();

  // Strictly reject any Chinese / Taiwanese / Cantonese voice
  if (lang.startsWith('zh') || /chinese|mandarin|cantonese|taiwan|中文|國語|普通話|漢語|meijia|tingting|sinji|yating|hanhan|zhiwei|hsiaoyu|hsiaochen|yunxi/.test(name)) {
    return false;
  }

  return (
    lang === 'ja' ||
    lang.startsWith('ja-') ||
    /japanese|日本語|kyoko|otoya|hattori|o-ren|nanami|keita|haruka|ayumi|sayaka|ichiro|shiori|mayu|naoki|daichi|aoi/.test(
      name
    )
  );
}

/**
 * Properly waits for Web Speech API voices to finish asynchronous loading
 * (Chrome/Edge/Safari return [] on initial call until `voiceschanged` fires).
 */
export async function getVerifiedJapaneseVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];

  const collect = () => window.speechSynthesis.getVoices().filter(isVerifiedJapaneseVoice);
  const immediate = collect();
  if (immediate.length > 0) return immediate;

  return new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChanged);
      resolve(collect());
    };
    const onChanged = () => {
      if (collect().length > 0) finish();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', onChanged);
    window.setTimeout(finish, 450);
  });
}

function rankJapaneseVoice(v: SpeechSynthesisVoice, profile: 'female' | 'male' | 'neutral'): number {
  const n = v.name.toLowerCase();
  let score = 10;
  // Prefer high-clarity native Japanese voices
  if (/google 日本語|google japanese|natural|neural|online|siri|kyoko|otoya|nanami|keita/.test(n)) {
    score += 30;
  }
  if (profile === 'male' && /otoya|keita|ichiro|hattori|naoki|daichi|male/.test(n)) {
    score += 20;
  }
  if (profile === 'female' && /kyoko|nanami|haruka|ayumi|sayaka|shiori|mayu|aoi|female|google 日本語/.test(n)) {
    score += 20;
  }
  return score;
}

async function speakViaVoicevox(text: string, voicevoxUrl: string, speakerId: number): Promise<boolean> {
  try {
    const base = voicevoxUrl.replace(/\/$/, '');
    const qRes = await fetch(
      `${base}/audio_query?text=${encodeURIComponent(text)}&speaker=${speakerId}`,
      { method: 'POST' }
    );
    if (!qRes.ok) return false;
    const queryJson = await qRes.json();
    const sRes = await fetch(`${base}/synthesis?speaker=${speakerId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(queryJson),
    });
    if (!sRes.ok) return false;
    const blob = await sRes.blob();
    const url = URL.createObjectURL(blob);
    await playAudioUrl(url, 1.0, () => URL.revokeObjectURL(url));
    return true;
  } catch {
    return false;
  }
}

async function playAudioUrl(url: string, rate: number, cleanup?: () => void): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const audio = new Audio(url);
    audio.playbackRate = Math.min(1.5, Math.max(0.6, rate));
    activeAudioEl = audio;

    const finish = (ok: boolean) => {
      if (activeAudioEl === audio) activeAudioEl = null;
      cleanup?.();
      resolve(ok);
    };

    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.play().catch(() => finish(false));
  });
}

async function speakViaCloudJapaneseTts(text: string, rate: number): Promise<boolean> {
  try {
    let blobUrl = cloudAudioCache.get(text);
    if (!blobUrl) {
      const res = await fetch(`/api/tts?q=${encodeURIComponent(text)}`);
      if (!res.ok) return false;
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('audio')) return false;
      const blob = await res.blob();
      if (blob.size < 100) return false;
      blobUrl = URL.createObjectURL(blob);
      // Keep cache bounded to 80 items
      if (cloudAudioCache.size > 80) {
        const firstKey = cloudAudioCache.keys().next().value;
        if (firstKey) {
          const oldUrl = cloudAudioCache.get(firstKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          cloudAudioCache.delete(firstKey);
        }
      }
      cloudAudioCache.set(text, blobUrl);
    }
    return await playAudioUrl(blobUrl, rate);
  } catch {
    return false;
  }
}

async function speakViaVerifiedBrowserJapaneseVoice(
  text: string,
  rate: number,
  profile: 'female' | 'male' | 'neutral'
): Promise<boolean> {
  const jaVoices = await getVerifiedJapaneseVoices();
  // CRITICAL: Never call speechSynthesis.speak without a verified Japanese voice,
  // otherwise Chinese OS devices read Japanese Kanji in Mandarin Chinese!
  if (jaVoices.length === 0) return false;

  const sorted = [...jaVoices].sort((a, b) => rankJapaneseVoice(b, profile) - rankJapaneseVoice(a, profile));
  const chosenVoice = sorted[0];

  window.speechSynthesis.cancel();
  return new Promise<boolean>((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.voice = chosenVoice;
    utter.lang = chosenVoice.lang || 'ja-JP';
    utter.rate = rate;
    utter.pitch = profile === 'male' ? 0.9 : profile === 'female' ? 1.06 : 1.0;

    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      resolve(ok);
    };

    utter.onend = () => finish(true);
    utter.onerror = () => finish(false);
    window.speechSynthesis.speak(utter);
  });
}

/**
 * Speaks Japanese text with strict Japanese-only voice enforcement:
 * 1. Optional local VOICEVOX if configured
 * 2. Cloud genuine Japanese MP3 (/api/tts) — immune to Chinese OS voice fallback
 * 3. Strictly verified browser ja-JP SpeechSynthesis voice
 * Never falls back to an unverified OS default (Chinese) voice!
 */
export async function speakJapanese(
  rawText: string,
  options?: {
    rate?: number;
    profile?: 'female' | 'male' | 'neutral';
    voicevoxUrl?: string;
    ttsMode?: 'auto' | 'cloud_ja' | 'browser_ja';
    onEnd?: () => void;
  }
): Promise<SpeakResult> {
  const text = sanitizeJapaneseForTts(rawText);
  if (!text) {
    options?.onEnd?.();
    return { ok: false, errorZh: '沒有可朗讀的日文內容。' };
  }

  const rate = options?.rate ?? 1.0;
  const profile = options?.profile ?? 'neutral';
  const ttsMode = options?.ttsMode ?? 'auto';

  // Stop any current playback cleanly without blocking this new one
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  // 1. Optional local VOICEVOX
  if (options?.voicevoxUrl?.trim()) {
    const speakerId = profile === 'male' ? 13 : 3;
    const ok = await speakViaVoicevox(text, options.voicevoxUrl.trim(), speakerId);
    if (ok) {
      options?.onEnd?.();
      return { ok: true, engine: 'voicevox' };
    }
  }

  // 2. Cloud Japanese MP3 first when mode is 'cloud_ja' or 'auto' (guaranteed real Japanese accent!)
  if (ttsMode === 'cloud_ja' || ttsMode === 'auto') {
    const cloudOk = await speakViaCloudJapaneseTts(text, rate);
    if (cloudOk) {
      options?.onEnd?.();
      return { ok: true, engine: 'cloud_ja' };
    }
  }

  // 3. Verified browser ja-JP voice (strictly verified, NEVER Chinese!)
  if (ttsMode === 'browser_ja' || ttsMode === 'auto') {
    const browserOk = await speakViaVerifiedBrowserJapaneseVoice(text, rate, profile);
    if (browserOk) {
      options?.onEnd?.();
      return { ok: true, engine: 'browser_ja' };
    }
  }

  // If user forced cloud_ja and it failed, still check verified ja-JP browser voice as fallback
  if (ttsMode === 'cloud_ja') {
    const browserOk = await speakViaVerifiedBrowserJapaneseVoice(text, rate, profile);
    if (browserOk) {
      options?.onEnd?.();
      return { ok: true, engine: 'browser_ja' };
    }
  }

  options?.onEnd?.();
  return {
    ok: false,
    errorZh:
      '偵測不到日語語音引擎（已主動攔截，避免用中文語音唸日文）。請確認網路連線（使用雲端日語發音），或至裝置系統安裝「日語 (ja-JP)」語音包。',
  };
}

export async function playListeningDialogue(
  turns: ListeningTurn[],
  options: {
    rate?: number;
    voicevoxUrl?: string;
    ttsMode?: 'auto' | 'cloud_ja' | 'browser_ja';
    onTurnChange?: (turnIndex: number) => void;
    onError?: (errorZh: string) => void;
    onComplete?: () => void;
  }
): Promise<void> {
  stopSpeech();
  activeDialogueCancelled = false;

  for (let i = 0; i < turns.length; i++) {
    if (activeDialogueCancelled) break;
    options.onTurnChange?.(i);
    const res = await speakJapanese(turns[i].jpPlain, {
      rate: options.rate ?? 1.0,
      profile: turns[i].voiceProfile,
      voicevoxUrl: options.voicevoxUrl,
      ttsMode: options.ttsMode,
    });
    if (!res.ok && res.errorZh) {
      options.onError?.(res.errorZh);
      break;
    }
    if (activeDialogueCancelled) break;
    await new Promise((r) => setTimeout(r, 320));
  }

  options.onTurnChange?.(-1);
  options.onComplete?.();
}
