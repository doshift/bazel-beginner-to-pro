/**
 * True only after the root layout has mounted in the browser. Progress and role
 * are read from localStorage at store construction, so prerendered HTML (empty)
 * can differ from the first client render. UI that depends on them renders only
 * once this is true, which keeps hydration identical to the server output.
 */
class MountedFlag {
  value = $state(false);
}

export const mounted = new MountedFlag();
