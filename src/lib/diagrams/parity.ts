import type { DiagramSpec } from './types';

/**
 * Make-to-Bazel migration, ELF parity and SIL/HIL boundary (component diagram) for
 * LabMakeParityHil. `normalized` is the lab's toggle; the boxes inside the parity group differ
 * between the two views, so toggling it re-runs the layout (it is a different drawing).
 */
export function paritySpec(normalized: boolean): DiagramSpec {
  const parity = (id: string, label: string, tone: 'good' | 'bad' | 'accent' | 'neutral', width = 190, sublabel?: string) => ({
    id,
    label,
    sublabel,
    tone,
    parent: 'parity',
    selectable: false,
    width,
    ...(sublabel ? { height: 64 } : {})
  });
  return {
    id: normalized ? 'make-parity-normalized' : 'make-parity-raw',
    title: 'Make to Bazel Migration and Parity Architecture',
    direction: 'RIGHT',
    nodes: [
      {
        id: 'phase1',
        label: 'Pin Toolchains & Assess',
        sublabel: 'PHASE 1 · FOUNDATION\nPackage compilers + score Make repos',
        tone: 'accent',
        selectable: false,
        width: 270,
        height: 84
      },
      {
        id: 'phase2',
        label: 'Dual CI Shadow Parity',
        sublabel: 'PHASE 2 · 2-4 WK SHADOW\nMake vs Bazel ELF + SIL verification',
        tone: 'warn',
        selectable: false,
        width: 270,
        height: 84
      },
      {
        id: 'phase3',
        label: 'Cutover & Delete Make',
        sublabel: 'PHASE 3 · HARD RETIRE\nDelete Makefiles within 1 sprint',
        tone: 'good',
        selectable: false,
        width: 270,
        height: 84
      },
      {
        id: 'parity',
        label: normalized ? '✓ NORMALIZED ELF PARITY CHECK' : '✕ RAW SHA-256 CHECK (FALSE FAILURE)',
        tone: normalized ? 'good' : 'bad',
        pack: true,
        selectable: false
      },
      ...(normalized
        ? [
            parity('parity_text', '.text (Machine Code) ==', 'good'),
            parity('parity_data', '.rodata & .data ==', 'good'),
            parity('parity_sym', 'Symbol Table + .a2l ==', 'good'),
            parity('parity_flags', '-ffile-prefix-map + ZERO_AR_DATE', 'accent', 250),
            parity(
              'parity_note',
              'Strips non-deterministic paths/timestamps so CI proves',
              'good',
              400,
              'true functional & safety parity automatically on every PR.'
            )
          ]
        : [
            parity('mismatch_date', 'MISMATCH #1: __DATE__ / __TIME__ differs every second', 'bad', 440),
            parity('mismatch_dwarf', 'MISMATCH #2: DWARF debug embeds /home/make vs bazel-out/', 'bad', 440),
            parity('mismatch_ar', 'MISMATCH #3: ar archive embeds file mtime headers', 'bad', 440),
            parity('parity_hint', 'Toggle "Normalized ELF Parity" above to see the fix.', 'neutral', 440)
          ]),
      { id: 'boundary', label: 'TESTING BOUNDARY & ISO 26262 PROVENANCE', tone: 'purple', pack: true, selectable: false },
      {
        id: 'sil',
        label: 'Inside bazel test',
        sublabel: 'Unit + SIL (Cached & RBE)',
        tone: 'good',
        parent: 'boundary',
        selectable: false,
        width: 200
      },
      {
        id: 'hil',
        label: 'Decoupled HIL Rig',
        sublabel: 'Consumes Signed Bundle',
        tone: 'warn',
        parent: 'boundary',
        selectable: false,
        width: 200
      },
      {
        id: 'provenance',
        label: 'BEP + Pinned Toolchain Digests -> SLSA / SBOM',
        sublabel: 'Cryptographic link: Git SHA + Compiler + Flags + SIL/HIL Evidence',
        tone: 'accent',
        parent: 'boundary',
        selectable: false,
        width: 430
      }
    ],
    edges: [
      { id: 'phase1-phase2', source: 'phase1', target: 'phase2', tone: 'neutral' },
      { id: 'phase2-phase3', source: 'phase2', target: 'phase3', tone: 'neutral' }
    ]
  };
}

/** The default (normalized) view. */
export const PARITY_SPEC: DiagramSpec = paritySpec(true);
