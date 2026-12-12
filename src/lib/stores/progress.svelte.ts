import { browser } from '$app/env';
import { SPRINT_STEPS } from '#lib/data/sprint';
import { PROGRESS_KEY, parseProgress, serializeProgress, withDone } from '#lib/progress';

class ProgressStore {
  #done = $state<string[]>([]);

  constructor() {
    if (browser) {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(PROGRESS_KEY);
      } catch {
        // blocked storage (SecurityError); start empty
      }
      this.#done = parseProgress(
        raw,
        SPRINT_STEPS.map((t) => t.id),
      );
    }
  }

  get done(): string[] {
    return this.#done;
  }

  isDone(id: string): boolean {
    return this.#done.includes(id);
  }

  toggle(id: string): void {
    this.#done = this.isDone(id) ? this.#done.filter((d) => d !== id) : [...this.#done, id];
    this.#save();
  }

  markDone(id: string): void {
    if (this.isDone(id)) return;
    this.#done = withDone(this.#done, id);
    this.#save();
  }

  #save(): void {
    if (!browser) return;
    try {
      localStorage.setItem(PROGRESS_KEY, serializeProgress(this.#done));
    } catch {
      // storage unavailable or full; keep in-memory state
    }
  }
}

export const progress = new ProgressStore();
