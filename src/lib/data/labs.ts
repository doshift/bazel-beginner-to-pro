import type { Role, VisualLabId } from '#lib/types/bazel';

export const LABS: { id: VisualLabId; title: string; subtitle: string; roles: Role[] }[] = [
  { id: 'c4-blueprint', title: 'C4 Architecture Blueprint', subtitle: 'L1 Context -> L4 Skyframe', roles: ['architect', 'developer'] },
  { id: 'internals-structure', title: 'Languages & Directory Layout', subtitle: 'C++/Java/Starlark + Repo & Output Trees', roles: ['architect', 'developer'] },
  { id: 'starlark-syntax', title: 'Starlark Language & Syntax', subtitle: 'MODULE · BUILD · Rules · Macros · Aspects', roles: ['architect', 'developer', 'lead'] },
  { id: 'skyframe-dags', title: '3-Layer DAGs & Pruning', subtitle: 'Early-Cutoff Simulator', roles: ['architect', 'developer'] },
  { id: 'cache-bwob', title: 'Combined Cache & BwoB', subtitle: '4-Tier Decision Simulator', roles: ['developer', 'lead'] },
  { id: 'hash-math-merkle', title: 'SHA-256 Merkle & Hash Math', subtitle: 'Live Hashing + Avalanche Effect', roles: ['developer', 'lead'] },
  { id: 'cache-comparison', title: 'Bazel vs Yocto vs ccache', subtitle: 'Cache Showdown + Wiring ccache', roles: ['developer', 'lead'] },
  { id: 'embedded-toolchains', title: 'Embedded Toolchains & FlexLM', subtitle: 'Host Exec vs ARM Target', roles: ['architect'] },
  { id: 'make-parity-hil', title: 'Make Parity, ISO 26262 & HIL', subtitle: 'Normalized ELF & 3 Phases', roles: ['architect', 'lead'] },
  { id: 'ai-gated-migration', title: 'Gated AI Migration Oracle', subtitle: 'Hallucination Catch & ROI', roles: ['architect', 'lead'] }
];
