import type { ListeningTurn } from '../types';

let activeDialogueCancelled = false;

export function stopSpeech(): void {
  activeDialogueCancelled = true;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function pickJapaneseVoice(profile: 'female' | 'male' | 'neutral' = 'neutral'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ja'));
  if (voices.length === 0) return null;
  if (profile === 'male') {
    const male = voices.find((v) => /otoya|ichiro|keita|male|hattori/i.test(v.name));
    if (male) return male;
  }
  if (profile === 'female') {
    const female = voices.find((v) => /kyoko|haruka|nanami|o-ren|female|ayumi|sayaka/i.test(v.name));
    if (female) return female;
  }
  return voices[0];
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
    await new Promise<void>((resolve) => {
      const audio = new Audio(url);
      audio.onended = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      audio.play().catch(() => resolve());
    });
    return true;
  } catch {
    return false;
  }
}

export async function speakJapanese(
  text: string,
  options?: {
    rate?: number;
    profile?: 'female' | 'male' | 'neutral';
    voicevoxUrl?: string;
    onEnd?: () => void;
  }
): Promise<void> {
  const rate = options?.rate ?? 1.0;
  const profile = options?.profile ?? 'neutral';

  // Optional local VOICEVOX engine if configured
  if (options?.voicevoxUrl?.trim()) {
    const speakerId = profile === 'male' ? 13 : 3; // 13: 青山龍星, 3: ずんだもん/標準女聲替代
    const ok = await speakViaVoicevox(text, options.voicevoxUrl.trim(), speakerId);
    if (ok) {
      options?.onEnd?.();
      return;
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  return new Promise<void>((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ja-JP';
    utter.rate = rate;
    utter.pitch = profile === 'male' ? 0.88 : profile === 'female' ? 1.08 : 1.0;
    const voice = pickJapaneseVoice(profile);
    if (voice) utter.voice = voice;

    utter.onend = () => {
      options?.onEnd?.();
      resolve();
    };
    utter.onerror = () => {
      options?.onEnd?.();
      resolve();
    };
    window.speechSynthesis.speak(utter);
  });
}

export async function playListeningDialogue(
  turns: ListeningTurn[],
  options: {
    rate?: number;
    voicevoxUrl?: string;
    onTurnChange?: (turnIndex: number) => void;
    onComplete?: () => void;
  }
): Promise<void> {
  stopSpeech();
  activeDialogueCancelled = false;

  for (let i = 0; i < turns.length; i++) {
    if (activeDialogueCancelled) break;
    options.onTurnChange?.(i);
    await speakJapanese(turns[i].jpPlain, {
      rate: options.rate ?? 1.0,
      profile: turns[i].voiceProfile,
      voicevoxUrl: options.voicevoxUrl,
    });
    if (activeDialogueCancelled) break;
    await new Promise((r) => setTimeout(r, 340));
  }

  options.onTurnChange?.(-1);
  options.onComplete?.();
}
