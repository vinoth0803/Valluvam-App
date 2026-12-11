import { forwardRef } from 'react';
import type { Kural } from '../../core/types';

interface Props {
  kural: Kural;
  idx: number;
  hidden: Set<number>;
  playing: boolean;
}

/** The Kural on top: faded words light up as they're caught; hidden words must be recalled. */
export const KuralPanel = forwardRef<HTMLDivElement, Props>(function KuralPanel({ kural, idx, hidden, playing }, ref) {
  let i = 0;
  return (
    <div className="kural" ref={ref}>
      <div className="label">
        குறள் {kural.id} · {kural.chapter}
      </div>
      {kural.lines.map((line, li) => (
        <div className="line" key={li}>
          {line.map((w) => {
            const n = i++;
            const cls = ['w'];
            if (n < idx) cls.push('lit');
            else if (hidden.has(n)) cls.push('hidden');
            if (n === idx && playing) cls.push('next');
            return (
              <span key={n} className={cls.join(' ')}>
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
});
