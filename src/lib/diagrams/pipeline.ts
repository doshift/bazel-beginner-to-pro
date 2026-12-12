import type { DiagramSpec } from './types';

/**
 * Gated AI Make-to-Bazel migration pipeline (activity diagram) for LabAiGatedMigration.
 * `hallucinationSim` is the lab's toggle; only tones, labels, sublabels and the retry edge's
 * visibility change with it, never the structure. A box's top line in the old drawing
 * (e.g. "1. GROUND TRUTH") is the first sublabel line.
 */
export function pipelineSpec(hallucinationSim: boolean): DiagramSpec {
  const sim = hallucinationSim;
  return {
    id: 'ai-gated-pipeline',
    title: 'Deterministically Gated AI Migration Pipeline',
    direction: 'RIGHT',
    nodes: [
      {
        id: 'ground',
        label: 'AST & Compile DB',
        sublabel: '1. GROUND TRUTH\nExtracts real srcs,\nheaders & flags',
        tone: 'accent',
        selectable: false,
        width: 190,
        height: 96
      },
      {
        id: 'agent',
        label: 'AI Coding Agent',
        sublabel: '2. UNTRUSTED PROPOSER\nDrafts BUILD.bazel using\nGolden Symbolic Macros',
        tone: 'purple',
        selectable: false,
        width: 210,
        height: 96
      },
      {
        id: 'oracle',
        label: '3. DETERMINISTIC ORACLE',
        sublabel: [
          '✓ buildifier --mode=check',
          sim ? '✕ bazel build: INVALID DEP!' : '✓ bazel build (strict DAG)',
          sim ? '· bazel test (blocked)' : '✓ bazel test (SIL suite)',
          sim ? '· ELF parity (blocked)' : '✓ verify_elf_parity.py'
        ].join('\n'),
        tone: sim ? 'bad' : 'good',
        selectable: false,
        width: 240,
        height: 120
      },
      {
        id: 'merge',
        label: sim ? 'PR BLOCKED' : 'Clean PR Ready',
        sublabel: `4. HUMAN MERGE\n${sim ? 'Zero noise sent to devs!' : 'Zero hallucinated deps'}`,
        tone: sim ? 'neutral' : 'good',
        selectable: false,
        width: 190,
        height: 84
      },
      {
        id: 'telemetry',
        label: 'MEASURABLE AI QUALITY & ROI TELEMETRY (VP DASHBOARD)',
        tone: 'accent',
        pack: true,
        selectable: false
      },
      { id: 'm_completion', label: 'Workflow Completion %', tone: 'good', parent: 'telemetry', selectable: false, width: 190 },
      { id: 'm_acceptance', label: 'PR Acceptance / Edit Ratio', tone: 'neutral', parent: 'telemetry', selectable: false, width: 190 },
      { id: 'm_hallucination', label: 'Hallucination Rate (Oracle)', tone: 'warn', parent: 'telemetry', selectable: false, width: 190 },
      { id: 'm_time', label: 'Median Time Saved', tone: 'purple', parent: 'telemetry', selectable: false, width: 190 }
    ],
    edges: [
      { id: 'ground-agent', source: 'ground', target: 'agent', tone: 'neutral' },
      { id: 'agent-oracle', source: 'agent', target: 'oracle', tone: 'neutral' },
      { id: 'oracle-merge', source: 'oracle', target: 'merge', tone: sim ? 'neutral' : 'good', dashed: sim },
      {
        id: 'oracle-agent-retry',
        source: 'oracle',
        target: 'agent',
        label: 'AUTO-RETRY WITH BAZEL ERROR',
        tone: 'bad',
        hidden: !sim
      }
    ]
  };
}
