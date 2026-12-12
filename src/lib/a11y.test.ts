import { describe, expect, it, vi } from 'vitest';
import { activateOnKey } from '#lib/a11y';

function fakeEvent(key: string) {
  const e = { key, preventDefault: vi.fn() };
  return e as unknown as KeyboardEvent & { preventDefault: ReturnType<typeof vi.fn> };
}

describe('activateOnKey', () => {
  it('calls fn and prevents default on Enter', () => {
    const fn = vi.fn();
    const e = fakeEvent('Enter');
    activateOnKey(fn)(e);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).toHaveBeenCalledTimes(1);
  });
  it('calls fn on Space', () => {
    const fn = vi.fn();
    const e = fakeEvent(' ');
    activateOnKey(fn)(e);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).toHaveBeenCalledTimes(1);
  });
  it('ignores other keys', () => {
    const fn = vi.fn();
    const e = fakeEvent('a');
    activateOnKey(fn)(e);
    expect(fn).not.toHaveBeenCalled();
    expect(e.preventDefault).not.toHaveBeenCalled();
  });
});
