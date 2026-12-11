import { useEffect, useState } from 'react';
import { findNarrator, type Narrator } from '../../platform/narration';

/** Renders nothing on devices that cannot read this Kural out. */
export function ReadAloud({ kuralId, text, label }: { kuralId: number; text: string; label: string }) {
  const [narrator, setNarrator] = useState<Narrator | null>(null);

  useEffect(() => {
    let live = true;
    let found: Narrator | null = null;
    findNarrator(kuralId, text).then((n) => {
      found = n;
      if (live) setNarrator(n);
    });
    return () => {
      live = false;
      found?.stop();
    };
  }, [kuralId, text]);

  if (!narrator) return null;
  return (
    <button className="ghost" onClick={() => narrator.play()}>
      {label}
    </button>
  );
}
