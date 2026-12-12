import { browser } from '$app/env';
import type { Role } from '#lib/types/bazel';

const ROLE_KEY = 'bazel-mastery-role';
const ROLES: readonly Role[] = ['architect', 'lead', 'developer'];

function isRole(v: unknown): v is Role {
  return typeof v === 'string' && (ROLES as readonly string[]).includes(v);
}

class RoleStore {
  value = $state<Role | null>(null);

  constructor() {
    if (browser) {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(ROLE_KEY);
      } catch {
        // blocked storage (SecurityError); stay unset
      }
      this.value = isRole(stored) ? stored : null;
    }
  }

  set(r: Role | null): void {
    this.value = isRole(r) ? r : null;
    if (!browser) return;
    try {
      if (this.value) localStorage.setItem(ROLE_KEY, this.value);
      else localStorage.removeItem(ROLE_KEY);
    } catch {
      // storage unavailable; keep in-memory state
    }
  }
}

export const role = new RoleStore();
