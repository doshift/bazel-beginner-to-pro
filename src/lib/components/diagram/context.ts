import { getContext, setContext } from 'svelte';

const SELECT_KEY = Symbol('diagram-select');

type SelectFn = (id: string) => void;

/** FlowDiagram shares its selection callback with node components (used for Enter/Space). */
export function setDiagramSelect(fn: SelectFn): void {
  setContext(SELECT_KEY, fn);
}

export function getDiagramSelect(): SelectFn {
  return getContext<SelectFn | undefined>(SELECT_KEY) ?? (() => {});
}
