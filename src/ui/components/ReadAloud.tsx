import { useEffect, useState } from 'react';
import { findNarrator, type Narrator } from '../../platform/narration';
import { onAppPause } from '../../platform/native';

interface Props {
  kuralId: number;
  text: string;
  label: string;
  /** play the recording as soon as it is ready (the button replays it) */
  autoPlay: boolean;
}

/** Renders nothing on devices that cannot read this Kural out. */
export function ReadAloud({ kuralId, text, label, autoPlay }: Props) {
  const [narrator, setNarrator] = useState<Narrator | null>(null);

  useEffect(() => {
    let live = true;
    let found: Narrator | null = null;
    findNarrator(kuralId, text).then((n) => {
      found = n;
      if (!live) return;
      setNarrator(n);
      // only a recording starts by itself; the device voice waits to be asked
      if (autoPlay && n?.recorded) n.play();
    });
    const offPause = onAppPause(() => found?.stop());
    return () => {
      live = false;
      offPause();
      found?.stop();
    };
  }, [kuralId, text, autoPlay]);

  if (!narrator) return null;
  return (
    <button className="ghost" onClick={() => narrator.play()}>
      {label}
    </button>
  );
}
