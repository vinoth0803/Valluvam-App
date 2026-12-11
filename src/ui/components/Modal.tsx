import { useEffect, useRef, type ReactNode } from 'react';

export function Modal({ children }: { children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  // move keyboard and screen-reader focus into the dialog
  useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="modal">
      <div className="card" ref={card} role="dialog" aria-modal="true" tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}

export function Stars({ n, size = 32 }: { n: number; size?: number }) {
  return (
    <div className="stars" style={{ fontSize: size }}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? '' : 'dim'}>
          ⭐
        </span>
      ))}
    </div>
  );
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on}>
      <span>{label}</span>
      <i />
    </button>
  );
}

/** A small "pick one" row, e.g. language or graphics quality */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([v, text]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}
