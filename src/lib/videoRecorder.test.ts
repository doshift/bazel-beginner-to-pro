import { describe, expect, it, vi } from 'vitest';
import { createRecordingController, type RecorderLike } from './videoRecorder';

function setup() {
  const recorder: RecorderLike & { stopCalls: number } = {
    state: 'inactive',
    stopCalls: 0,
    ondataavailable: null,
    onstop: null,
    start() {
      this.state = 'recording';
    },
    stop() {
      this.stopCalls++;
      this.state = 'inactive';
      this.onstop?.();
    },
  };
  let timerFn: (() => void) | null = null;
  const setTimer = vi.fn((fn: () => void) => {
    timerFn = fn;
    return 42;
  });
  const clearTimer = vi.fn();
  const onComplete = vi.fn();
  const ctl = createRecordingController({
    createRecorder: () => recorder,
    mime: 'video/webm',
    durationMs: 5000,
    onComplete,
    setTimer,
    clearTimer,
  });
  return { recorder, ctl, setTimer, clearTimer, onComplete, fire: () => timerFn?.() };
}

describe('createRecordingController', () => {
  it('stop() before the timeout triggers no download', () => {
    const { ctl, recorder, onComplete, fire } = setup();
    ctl.start();
    ctl.stop();
    expect(recorder.stopCalls).toBe(1);
    fire();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('timeout elapsing downloads once with a Blob', () => {
    const { ctl, recorder, onComplete, setTimer, fire } = setup();
    ctl.start();
    expect(setTimer).toHaveBeenCalledWith(expect.any(Function), 5000);
    recorder.ondataavailable?.({ data: new Blob(['abc']) });
    fire();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(onComplete.mock.calls[0][0].size).toBe(3);
    ctl.stop();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('stop() clears the pending timer', () => {
    const { ctl, clearTimer } = setup();
    ctl.start();
    ctl.stop();
    expect(clearTimer).toHaveBeenCalledWith(42);
  });
});
