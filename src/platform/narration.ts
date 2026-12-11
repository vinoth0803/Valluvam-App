/**
 * "Read aloud": a recorded MP3 (public/audio/kural-{id}.mp3) when there is one,
 * otherwise the device's own Tamil voice through the Web Speech API.
 */
export interface Narrator {
  /** true for an MP3 shipped with the game, false for the device voice */
  recorded: boolean;
  play(): void;
  stop(): void;
}

const LANG = 'ta-IN';

/** Resolves to null when this device has neither a recording nor a Tamil voice. */
export async function findNarrator(kuralId: number, text: string): Promise<Narrator | null> {
  return (await recorded(kuralId)) ?? (await spoken(text));
}

async function recorded(kuralId: number): Promise<Narrator | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}audio/kural-${kuralId}.mp3`);
    // a missing file can still answer 200 with the app's HTML page, so check the type
    if (!res.ok || !res.headers.get('content-type')?.startsWith('audio')) return null;
    const audio = new Audio(URL.createObjectURL(await res.blob()));
    return {
      recorded: true,
      play() {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      },
      stop: () => audio.pause(),
    };
  } catch {
    return null;
  }
}

async function spoken(text: string): Promise<Narrator | null> {
  if (typeof speechSynthesis === 'undefined') return null; // e.g. the Android WebView
  const voice = await tamilVoice();
  if (!voice) return null;
  return {
    recorded: false,
    play() {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = LANG;
      u.rate = 0.85;
      speechSynthesis.speak(u);
    },
    stop: () => speechSynthesis.cancel(),
  };
}

/** Voices load asynchronously. Only on-device voices are used: the app works offline and sends no text anywhere. */
function tamilVoice(): Promise<SpeechSynthesisVoice | null> {
  const find = () => {
    const local = speechSynthesis.getVoices().filter((v) => v.localService && /^ta([-_]|$)/i.test(v.lang));
    return local.find((v) => v.lang.replace('_', '-') === LANG) ?? local[0] ?? null;
  };
  return new Promise((resolve) => {
    const now = find();
    if (now) return resolve(now);
    const done = () => {
      speechSynthesis.removeEventListener('voiceschanged', done);
      resolve(find());
    };
    speechSynthesis.addEventListener('voiceschanged', done);
    setTimeout(done, 1500);
  });
}
