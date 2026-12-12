/** Returns a keydown handler that runs `fn` on Enter or Space (for non-button interactive elements). */
export function activateOnKey(fn: () => void): (e: KeyboardEvent) => void {
  return (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };
}
