import { getGlossaryTerm, type GlossaryEntry } from '#lib/data/glossary';

export interface TooltipRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
}

class GlossaryTooltipState {
  term = $state<GlossaryEntry | null>(null);
  rect = $state<TooltipRect | null>(null);
  pinned = $state(false);
  triggerEl: HTMLElement | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  open(termId: string, el: HTMLElement, pin = false): void {
    this.cancelClose();
    const entry = getGlossaryTerm(termId);
    if (!entry) return;
    const r = el.getBoundingClientRect();
    this.term = entry;
    this.rect = {
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
      width: r.width
    };
    this.pinned = pin;
    this.triggerEl = el;
  }

  togglePin(termId: string, el: HTMLElement): void {
    if (this.pinned && this.triggerEl === el) {
      this.close();
    } else {
      this.open(termId, el, true);
    }
  }

  scheduleClose(): void {
    if (this.pinned) return;
    this.cancelClose();
    this.closeTimer = setTimeout(() => {
      this.close();
    }, 130);
  }

  cancelClose(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }

  close(): void {
    this.cancelClose();
    this.term = null;
    this.rect = null;
    this.pinned = false;
    this.triggerEl = null;
  }
}

export const glossaryTooltip = new GlossaryTooltipState();
