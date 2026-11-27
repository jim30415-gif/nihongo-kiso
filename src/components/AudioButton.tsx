import React, { useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { speakJapanese, stopSpeech } from '../engine/speechEngine';

interface AudioButtonProps {
  text: string;
  label?: string;
  rateOverride?: number;
  profile?: 'female' | 'male' | 'neutral';
}

export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  label = '發音',
  rateOverride,
  profile = 'neutral',
}) => {
  const { state, pushToast } = useApp();
  const [playing, setPlaying] = useState(false);

  const handleToggle = async () => {
    if (playing) {
      stopSpeech();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    const res = await speakJapanese(text, {
      rate: rateOverride ?? state.settings.speechRate,
      profile,
      voicevoxUrl: state.settings.voicevoxUrl,
      ttsMode: state.settings.ttsMode,
      onEnd: () => setPlaying(false),
    });
    setPlaying(false);
    if (!res.ok && res.errorZh) {
      pushToast(res.errorZh, 'warning');
    }
  };

  return (
    <button
      type="button"
      className={`audio-btn ${playing ? 'playing' : ''}`}
      onClick={handleToggle}
      aria-label={`播放日語語音：${text}`}
    >
      {playing ? <Square size={13} /> : <Volume2 size={14} />}
      <span>{playing ? '停止' : label}</span>
    </button>
  );
};
