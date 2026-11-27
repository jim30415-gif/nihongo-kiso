import React from 'react';
import { useApp } from '../context/AppContext';

interface RubyTextProps {
  text: string;
  forceFurigana?: boolean;
  className?: string;
}

/**
 * Renders `漢字[かんじ]` markup into accessible HTML <ruby> tags.
 * Automatically respects global Furigana toggle unless `forceFurigana` is set.
 */
export const RubyText: React.FC<RubyTextProps> = ({ text, forceFurigana, className }) => {
  const { state } = useApp();
  const showFurigana = forceFurigana ?? state.settings.showFurigana;

  // Match any kanji/kana chunk followed by [reading]
  const regex = /([^\s[\]「」『』（）()、。？！・]+?)\[([^\]]+)\]/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const base = match[1];
    const rt = match[2];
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
