/** Minimal MediaRecorder surface, so the lifecycle can be unit-tested without a browser. */
export interface RecorderLike {
  state: string;
  ondataavailable: ((e: { data: Blob }) => void) | null;
  onstop: (() => void) | null;
  start(): void;
  stop(): void;
}

export interface RecordingOptions {
  createRecorder: () => RecorderLike;
  mime: string;
  durationMs: number;
  /** Called with the finished recording; never called after stop(). */
  onComplete: (blob: Blob) => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface RecordingController {
  start(): void;
  /** Tear down: clear the timer, stop an active recorder, and suppress the download. */
  stop(): void;
}

export function createRecordingController(opts: RecordingOptions): RecordingController {
  const setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = opts.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  let recorder: RecorderLike | null = null;
  let timer: unknown = null;
  let destroyed = false;

  return {
    start() {
      if (destroyed) return;
      const chunks: Blob[] = [];
      const r = opts.createRecorder();
      recorder = r;
      r.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      r.onstop = () => {
        timer = null;
        if (destroyed) return;
        opts.onComplete(new Blob(chunks, { type: opts.mime }));
      };
      r.start();
      timer = setTimer(() => {
        timer = null;
        if (r.state === 'recording') r.stop();
      }, opts.durationMs);
    },
    stop() {
      destroyed = true;
      if (timer !== null) {
        clearTimer(timer);
        timer = null;
      }
      if (recorder && recorder.state === 'recording') recorder.stop();
      recorder = null;
    },
  };
}
