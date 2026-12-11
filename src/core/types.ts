export type LevelId = 1 | 2 | 3;

export interface Kural {
  /** Kural number in the Thirukkural (1–1330) */
  id: number;
  /** Adhikaram (chapter) name in Tamil and English */
  chapter: string;
  chapterEn: string;
  /** Line 1 (4 words) and line 2 (3 words), split as the words will fall */
  lines: [string[], string[]];
  /** Simple Tamil meaning for kids (only where one has been written) */
  ta?: string;
  /** Simple English meaning */
  en?: string;
  /** "In real life" takeaway */
  life?: string;
  /** Set to true once a Tamil teacher has checked text + meanings */
  verified: boolean;
}

export interface LevelConfig {
  id: LevelId;
  name: string;
  ta: string;
  /** fall speed in world units / second */
  speed: number;
  /** seconds between spawns */
  interval: number;
  /** max words falling at once */
  maxActive: number;
  /** how many "outsider" words (not in this Kural) can appear */
  outsiders: number;
  /** fraction of the Kural hidden on the panel (0 = all visible, 1 = recall from memory) */
  hide: number;
  /** times per run the player may reveal the whole Kural */
  peeks: number;
}

export type GameStatus = 'idle' | 'play' | 'paused' | 'done' | 'over';

export interface GameSnapshot {
  status: GameStatus;
  idx: number;
  lives: number;
  score: number;
  mistakes: number;
  /** correct catches in a row since the last wrong one */
  combo: number;
  peeksUsed: number;
}

export interface EngineCallbacks {
  onState?(s: GameSnapshot): void;
  onCorrect?(wordIndex: number): void;
  onWrong?(livesLeft: number): void;
  onComplete?(s: GameSnapshot): void;
  onGameOver?(s: GameSnapshot): void;
  onFirstMove?(): void;
  /** the needed word fell past the mascot uncaught */
  onMissed?(wordIndex: number): void;
}
