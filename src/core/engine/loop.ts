export interface FixedLoopCallbacks {
  update: (dt: number) => void;
  render: (alpha: number) => void;
}

/**
 * Fixed-timestep simulation loop (60 Hz) with clamped frame deltas
 * so tab switches never spike physics or queue timers.
 */
export class FixedLoop {
  readonly stepSeconds: number;
  private accumulator = 0;
  private lastTime = 0;
  private rafId: number | null = null;
  private running = false;
  private paused = false;
  private speed = 1;
  private fpsSamples = 0;
  private fpsTimer = 0;
  fps = 60;

  private readonly callbacks: FixedLoopCallbacks;

  constructor(callbacks: FixedLoopCallbacks, hz = 60) {
    this.callbacks = callbacks;
    this.stepSeconds = 1 / hz;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  isPaused(): boolean {
    return this.paused;
  }

  setSpeed(multiplier: number): void {
    this.speed = Math.max(0.25, Math.min(4, multiplier));
  }

  getSpeed(): number {
    return this.speed;
  }

  private tick = (now: number): void => {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const clampedDt = Math.min(rawDt, 0.1);

    this.fpsSamples += 1;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.fps = Math.round(this.fpsSamples / this.fpsTimer);
      this.fpsSamples = 0;
      this.fpsTimer = 0;
    }

    if (!this.paused) {
      this.accumulator += clampedDt * this.speed;
      while (this.accumulator >= this.stepSeconds) {
        this.callbacks.update(this.stepSeconds);
        this.accumulator -= this.stepSeconds;
      }
    }

    const alpha = this.accumulator / this.stepSeconds;
    this.callbacks.render(alpha);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
