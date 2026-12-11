/**
 * Graphics quality. Low-end Android phones are the main target, so "auto" measures the frame
 * rate for the first few seconds and steps down if the device cannot keep up.
 */
export type Quality = 'auto' | 'low' | 'high';
export type Tier = 'low' | 'high';

export interface RenderProfile {
  pixelRatio: number;
  antialias: boolean;
  /** multiplier for the mascot's sphere segments */
  detail: number;
}

export const FPS_THRESHOLD = 45;
const MEASURE_SECONDS = 3;
/** the first frames are slow everywhere (shader compile, font and texture upload) */
const WARMUP_SECONDS = 0.5;
/** a longer gap means the tab was in the background, not that the device is slow */
const STALL_SECONDS = 0.5;

export function renderProfile(tier: Tier, devicePixelRatio: number): RenderProfile {
  return tier === 'low'
    ? { pixelRatio: 1, antialias: false, detail: 0.5 }
    : { pixelRatio: Math.min(devicePixelRatio || 1, 2), antialias: true, detail: 1 };
}

export class FpsProbe {
  private warmup = WARMUP_SECONDS;
  private time = 0;
  private frames = 0;

  /** Feed each frame's duration in seconds. Returns the verdict once, when enough has been seen. */
  sample(dt: number): Tier | null {
    if (this.time >= MEASURE_SECONDS || dt <= 0 || dt > STALL_SECONDS) return null;
    if (this.warmup > 0) {
      this.warmup -= dt;
      return null;
    }
    this.time += dt;
    this.frames++;
    if (this.time < MEASURE_SECONDS) return null;
    return this.frames / this.time < FPS_THRESHOLD ? 'low' : 'high';
  }
}
