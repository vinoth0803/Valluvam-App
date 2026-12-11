import { forwardRef, type ReactNode } from 'react';
import type { Kural } from '../../core/types';
import { useProgress } from '../../store/progress';
import { useStrings } from '../i18n';

interface Props {
  kural: Kural;
  idx: number;
  hidden: Set<number>;
  playing: boolean;
  /** show the whole Kural (peek) */
  peeking: boolean;
  /** index of a needed word that just fell past, to point it out */
  missed: number | null;
  children?: ReactNode;
}

/** The Kural on top: faded words light up as they're caught; hidden words must be recalled. */
export const KuralPanel = forwardRef<HTMLDivElement, Props>(function KuralPanel(
  { kural, idx, hidden, playing, peeking, missed, children },
  ref,
) {
  const t = useStrings();
  const { lang } = useProgress().settings;
  const offset = kural.lines[0].length;
  return (
    <div className="kural" ref={ref}>
      <div className="label">
        {t.kural} {kural.id} · {lang === 'ta' ? kural.chapter : kural.chapterEn}
      </div>
      {kural.lines.map((line, li) => (
        <div className="line" lang="ta" key={li}>
          {line.map((w, wi) => {
            const n = li * offset + wi;
            const cls = ['w'];
            if (n < idx) cls.push('lit');
            else if (peeking) cls.push('peek');
            else if (n === missed) cls.push('missed');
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
      {children}
    </div>
  );
});
