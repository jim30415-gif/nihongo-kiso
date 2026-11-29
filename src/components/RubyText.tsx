import React from 'react';
import { useApp } from '../context/AppContext';

interface RubyTextProps {
  text: string;
  forceFurigana?: boolean;
  className?: string;
}

/**
 * Renders ruby furigana annotations cleanly without ever wrapping preceding hiragana particles!
 * Supports two formats:
 * 1. Standard kanji furigana: `大事[だいじ]な会議[かいぎ]に遅刻[ちこく]`
 *    -> ONLY the contiguous Kanji block (`大事`, `会議`, `遅刻`) is placed inside <ruby>;
 *       particles like `な` and `に` remain plain text outside <ruby>.
 * 2. Explicit delimiter (for digits/mixed expressions like `｜7月[しちがつ]` or custom Anki cards):
 *    -> Everything between `｜` and `[reading]` is placed inside <ruby>.
 */
export const RubyText: React.FC<RubyTextProps> = ({ text, forceFurigana, className }) => {
  const { state } = useApp();
  const showFurigana = forceFurigana ?? state.settings.showFurigana;

  const regex = /(?:｜([^｜[\]\n]+)|([\u4E00-\u9FFF\u3400-\u4DBF々ヶヵ〆〇]+))\[([^\]]+)\]/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const base = match[1] ?? match[2];
    const rt = match[3];

    if (showFurigana) {
      nodes.push(
        <ruby key={keyIdx++}>
          {base}
          <rt>{rt}</rt>
        </ruby>
      );
    } else {
      nodes.push(<React.Fragment key={keyIdx++}>{base}</React.Fragment>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <span className={className}>{nodes}</span>;
};
