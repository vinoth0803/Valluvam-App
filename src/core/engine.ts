import * as THREE from 'three';
import { Mascot } from './mascot';
import type { MascotBase } from './mascotBase';
import { PuppetMascot } from './puppetMascot';
import { SpriteMascot } from './spriteMascot';
import { Particles } from './particles';
import { CARD_H, cardTexture, createCard, disposeCard, trimCardCache, type Card } from './cards';
import { sfx } from './audio';
import { FpsProbe, renderProfile, type Quality, type Tier } from './quality';
import { LEVELS, OUTSIDERS } from './levels';
import { catchWord, idleRun, newRun, pickWord, takePeek } from './rules';
import type { EngineCallbacks, GameSnapshot, Kural, LevelConfig, LevelId } from './types';

/**
 * Layer 1 — Game core.
 * Framework-free: owns the Three.js scene, the mascot, falling words and the rules.
 * The React layer drives it with start()/pause()/resume()/toIdle() and listens via callbacks.
 */
export class GameEngine {
  private renderer!: THREE.WebGLRenderer;
  private canvas!: HTMLCanvasElement;
  private antialias = true;
  private quality: Quality;
  private probe: FpsProbe | null = null;
  /** what "auto" decided, once measured */
  private measured: Tier | null = null;
  private detail = 1;
  private reducedMotion = false;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  private mascot: MascotBase;
  private disposed = false;
  private particles: Particles;
  private cards: Card[] = [];
  private timer = new THREE.Timer();
  private ro: ResizeObserver;
  private raf = 0;

  private W = 1;
  private H = 1;
  private spawnY = 0;
  private spawnTopPx = 150;

  private words: string[] = [];
  private outsiders: string[] = [];
  private level: LevelConfig = LEVELS[1];
  private snap: GameSnapshot = idleRun();
  private spawnT = 0;
  private sinceNeed = 0;
  private shake = 0;
  private moved = false;
  private dragging = false;
  private keys: Record<string, boolean> = {};
  private timers: number[] = [];
  private cb: EngineCallbacks = {};

  constructor(
    private container: HTMLElement,
    quality: Quality = 'auto',
  ) {
    this.quality = quality;
    const profile = renderProfile(quality === 'low' ? 'low' : 'high', window.devicePixelRatio);
    this.createRenderer(profile.antialias);
    this.renderer.setPixelRatio(profile.pixelRatio);
    this.detail = profile.detail;
    if (quality === 'auto') this.probe = new FpsProbe();
    this.camera.position.set(0, 0, 16);

    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0xc99a58, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(3, 6, 8);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xffd59a, 0.9);
    rim.position.set(-5, 3, -4);
    this.scene.add(rim);

    this.mascot = new Mascot(this.scene, { detail: this.detail });
    this.particles = new Particles(this.scene);

    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(container);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    this.layout();
    this.loop();
    this.mascot.root.visible = false; // until we know which mascot to show
    this.loadMascot();
  }

  /* ---------------- quality ---------------- */

  /** (re)create the canvas and WebGL context: antialiasing can only be chosen at creation */
  private createRenderer(antialias: boolean) {
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.canvas.remove(); // its input listeners go with it
    }
    const canvas = document.createElement('canvas');
    this.container.appendChild(canvas);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    this.canvas = canvas;
    this.antialias = antialias;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
  }

  private applyTier(tier: Tier) {
    const profile = renderProfile(tier, window.devicePixelRatio);
    if (profile.antialias !== this.antialias) this.createRenderer(profile.antialias);
    this.renderer.setPixelRatio(profile.pixelRatio);
    if (profile.detail !== this.detail) {
      this.detail = profile.detail;
      // the segment count only matters for the procedural mascot
      if (this.mascot instanceof Mascot) this.replaceMascot(new Mascot(this.scene, { detail: this.detail }));
    }
    this.canvas.dataset.quality = tier;
    this.layout();
  }

  /** best mascot available: rigged model, else the picture in parts, else the whole picture, else the built-in shapes */
  private async loadMascot() {
    const base = import.meta.env.BASE_URL;
    const choices = [
      async () => (await import('./gltfMascot')).GltfMascot.load(this.scene, `${base}models/valluvar.glb`),
      () => PuppetMascot.load(this.scene, base),
      () => SpriteMascot.load(this.scene, `${base}mascot/valluvar.webp`),
    ];
    for (const load of choices) {
      try {
        const mascot = await load();
        if (this.disposed) mascot.dispose();
        else this.replaceMascot(mascot);
        return;
      } catch {
        /* not there, or it cannot be read: try the next */
      }
    }
    this.mascot.root.visible = true;
  }

  private replaceMascot(next: MascotBase) {
    next.x = this.mascot.x;
    next.tx = this.mascot.tx;
    this.mascot.dispose();
    this.mascot = next;
    this.layout();
  }

  setQuality(quality: Quality) {
    if (quality === this.quality) return;
    this.quality = quality;
    this.probe = quality === 'auto' && !this.measured ? new FpsProbe() : null;
    this.applyTier(quality === 'auto' ? (this.measured ?? 'high') : quality);
  }

  /** no camera shake, fewer particles, no pop on caught words */
  setReducedMotion(on: boolean) {
    this.reducedMotion = on;
    this.particles.density = on ? 0.2 : 1;
  }

  /* ---------------- public API ---------------- */

  setCallbacks(cb: EngineCallbacks) {
    this.cb = cb;
  }

  /** pixel distance from the container top to the bottom of the Kural panel */
  setSpawnTop(px: number) {
    this.spawnTopPx = px;
    this.layout();
  }

  get state(): GameSnapshot {
    return { ...this.snap };
  }

  /** reveal-the-Kural help; false if this run has none left */
  peek(): boolean {
    const run = takePeek(this.snap, this.level);
    if (!run) return false;
    this.snap = run;
    this.emit();
    return true;
  }

  start(kural: Kural, levelId: LevelId) {
    this.clearTimers();
    this.clearCards();
    trimCardCache();
    this.particles.clear();
    this.mascot.reset();
    this.words = [...kural.lines[0], ...kural.lines[1]];
    this.outsiders = OUTSIDERS.filter((w) => !this.words.includes(w));
    this.level = LEVELS[levelId];
    this.snap = newRun();
    this.spawnT = 0.7;
    this.sinceNeed = 0;
    this.moved = false;
    this.emit();
  }

  pause() {
    if (this.snap.status !== 'play') return;
    this.snap.status = 'paused';
    this.emit();
  }

  resume() {
    if (this.snap.status !== 'paused') return;
    this.snap.status = 'play';
    this.timer.reset(); // swallow the time spent paused
    this.emit();
  }

  /** back to the menu: mascot idles, no words */
  toIdle() {
    this.clearTimers();
    this.cards.forEach((c) => {
      if (c.state === 'fall') {
        c.state = 'fade';
        c.t = 0;
      }
    });
    this.snap = idleRun();
    this.emit();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.clearTimers();
    this.ro.disconnect();
    this.unbindInput();
    this.clearCards();
    this.particles.clear();
    this.renderer.dispose();
    this.canvas.remove();
    this.mascot.dispose();
    this.timer.dispose();
  }

  /* ---------------- layout ---------------- */

  private layout() {
    const w = this.container.clientWidth || 1,
      h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.H = 2 * this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.W = this.H * this.camera.aspect;
    const baseY = -this.H / 2 + 0.095 * this.H;
    this.mascot.setGround(baseY, this.W / 2 - 0.7);
    this.spawnY = this.H / 2 - (this.spawnTopPx / h) * this.H - 0.55;
  }

  /* ---------------- input ---------------- */

  private onDown = (e: PointerEvent) => {
    this.dragging = true;
    this.aimAt(e.clientX);
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  private onMove = (e: PointerEvent) => {
    if (this.dragging || e.pointerType === 'mouse') this.aimAt(e.clientX);
  };
  private onUp = () => {
    this.dragging = false;
  };
  private onKey = (e: KeyboardEvent) => {
    this.keys[e.key] = e.type === 'keydown';
  };

  private unbindInput() {
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
  }

  private aimAt(clientX: number) {
    const r = this.container.getBoundingClientRect();
    this.mascot.aim(((((clientX - r.left) / r.width) * 2 - 1) * this.W) / 2);
    this.markMoved();
  }
  private markMoved() {
    if (!this.moved && this.snap.status === 'play') {
      this.moved = true;
      this.cb.onFirstMove?.();
    }
  }

  /* ---------------- rules ---------------- */

  private emit() {
    this.cb.onState?.({ ...this.snap });
  }

  private pickX(w: number) {
    const lo = -this.W / 2 + w / 2 + 0.1,
      hi = this.W / 2 - w / 2 - 0.1;
    for (let i = 0; i < 14; i++) {
      const x = lo + Math.random() * Math.max(0, hi - lo);
      const free = this.cards.every(
        (o) => o.state !== 'fall' || o.y < this.spawnY - 2.2 || Math.abs(o.x - x) > (o.w + w) / 2 + 0.2,
      );
      if (free) return x;
    }
    return null;
  }

  private spawn() {
    const L = this.level;
    const active = this.cards.filter((c) => c.state === 'fall');
    if (active.length >= L.maxActive) return;
    const text = pickWord({
      words: this.words,
      idx: this.snap.idx,
      outsiders: this.outsiders.slice(0, L.outsiders),
      onScreen: new Set(active.map((c) => c.text)),
      sinceNeed: this.sinceNeed,
    });
    if (text === null) return;
    const maxW = this.W * 0.58;
    const x = this.pickX(Math.min(CARD_H * cardTexture(text).aspect, maxW));
    if (x === null) return;
    this.cards.push(createCard(this.scene, text, x, this.spawnY, maxW));
    if (text === this.words[this.snap.idx]) this.sinceNeed = 0;
  }

  private catchCard(c: Card) {
    const wordIndex = this.snap.idx;
    const { run, outcome } = catchWord(this.snap, this.words, c.text);
    if (outcome === 'ignored') return;
    this.snap = run;
    c.t = 0;

    if (outcome === 'correct' || outcome === 'complete') {
      c.state = 'caught';
      this.mascot.happy();
      sfx.good();
      this.particles.burst(this.mascot.x, this.mascot.catchY + 0.3, 14, [0xffd34d, 0xffb020, 0xffffff], 2);
      this.cb.onCorrect?.(wordIndex);
      if (outcome === 'complete') this.finish();
      else this.emit();
      return;
    }

    c.state = 'wrong';
    c.mesh.material.color.set(0xff8a8a);
    this.mascot.oops();
    this.shake = this.reducedMotion ? 0 : 0.35;
    sfx.bad();
    this.cb.onWrong?.(run.lives);
    this.emit();
    if (outcome === 'over') {
      this.later(() => {
        sfx.over();
        this.cb.onGameOver?.({ ...this.snap });
      }, 900);
    }
  }

  /** the Kural is complete: clear the sky and celebrate */
  private finish() {
    this.cards.forEach((c) => {
      if (c.state === 'fall') {
        c.state = 'fade';
        c.t = 0;
      }
    });
    this.emit();
    this.later(() => {
      this.mascot.celebrate();
      sfx.win();
      this.particles.burst(
        this.mascot.x,
        this.mascot.catchY,
        50,
        [0xff5d5d, 0xffd34d, 0x4fc36b, 0x4aa8ff, 0xc27aff],
        5,
      );
    }, 350);
    this.later(() => this.cb.onComplete?.({ ...this.snap }), 2100);
  }

  /* ---------------- loop ---------------- */

  private later(fn: () => void, ms: number) {
    this.timers.push(window.setTimeout(fn, ms));
  }
  private clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
  private clearCards() {
    this.cards.forEach((c) => disposeCard(this.scene, c));
    this.cards = [];
  }

  private loop = (now?: number) => {
    this.raf = requestAnimationFrame(this.loop);
    this.timer.update(now);
    const verdict = this.probe?.sample(this.timer.getDelta());
    if (verdict) {
      this.probe = null;
      this.measured = verdict;
      this.applyTier(verdict);
    }
    const dt = Math.min(this.timer.getDelta(), 0.05),
      t = this.timer.getElapsed();
    const paused = this.snap.status === 'paused';

    if (!paused) {
      const dir = (this.keys.ArrowRight || this.keys.d ? 1 : 0) - (this.keys.ArrowLeft || this.keys.a ? 1 : 0);
      if (dir) {
        this.mascot.aim(this.mascot.tx + dir * 9 * dt);
        this.markMoved();
      }

      if (this.snap.status === 'play') {
        this.sinceNeed += dt;
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
          this.spawn();
          this.spawnT = this.level.interval * (0.8 + Math.random() * 0.4);
        }
      }
      this.updateCards(dt, t);
      this.particles.update(dt);
    }

    let near: Card | null = null,
      nd = 1e9;
    for (const c of this.cards) {
      if (c.state !== 'fall') continue;
      const d = Math.hypot(c.x - this.mascot.x, c.y - this.mascot.catchY);
      if (d < nd) {
        nd = d;
        near = c;
      }
    }
    this.mascot.update(paused ? 0 : dt, t, near);

    this.shake = Math.max(0, this.shake - dt);
    this.camera.position.x = (Math.random() - 0.5) * this.shake * 0.5;
    this.camera.position.y = (Math.random() - 0.5) * this.shake * 0.3;
    this.renderer.render(this.scene, this.camera);
  };

  private updateCards(dt: number, t: number) {
    const speed = this.level.speed,
      topY = this.mascot.catchY,
      playing = this.snap.status === 'play';
    for (let i = this.cards.length - 1; i >= 0; i--) {
      const c = this.cards[i],
        m = c.mesh;
      c.t += dt;
      if (c.state === 'fall' || c.state === 'missed') {
        c.y -= speed * dt;
        m.rotation.z = Math.sin(t * 2 + c.phase) * 0.06;
        const bottom = c.y - c.h / 2;
        if (
          c.state === 'fall' &&
          playing &&
          bottom <= topY &&
          bottom > topY - 0.7 &&
          Math.abs(c.x - this.mascot.x) < c.w / 2 + 0.45
        )
          this.catchCard(c);
        else if (c.state === 'fall' && bottom <= topY - 0.7) {
          c.state = 'missed';
          c.t = 0;
          if (playing && c.text === this.words[this.snap.idx]) this.cb.onMissed?.(this.snap.idx);
        }
        if (c.state === 'missed') m.material.opacity = Math.max(0, 1 - c.t * 2.5);
      } else if (c.state === 'caught') {
        const p = Math.min(1, c.t / 0.35);
        c.y += dt * 3;
        if (!this.reducedMotion) m.scale.setScalar(1 + p * 0.5);
        m.material.opacity = 1 - p;
      } else if (c.state === 'wrong') {
        c.y -= dt * 4;
        c.x += Math.sin(c.t * 40) * 0.02;
        m.rotation.z += dt * 4;
        m.material.opacity = Math.max(0, 1 - c.t * 1.6);
      } else if (c.state === 'fade') {
        m.material.opacity = Math.max(0, 1 - c.t * 3);
      }
      m.position.set(c.x, c.y, 1);
      if ((m.material.opacity <= 0.01 && c.t > 0.1) || c.y < -this.H / 2 - 1) {
        disposeCard(this.scene, c);
        this.cards.splice(i, 1);
      }
    }
  }
}
