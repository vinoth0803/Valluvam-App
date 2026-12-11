import type { ReactNode } from 'react';

export function Modal({ children }: { children: ReactNode }) {
  return (
    <div className="modal">
      <div className="card">{children}</div>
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
