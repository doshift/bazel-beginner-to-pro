export type WorkbenchView = 'sprint' | 'animations' | 'labs' | 'patterns' | 'whiteboard' | 'tools';

export type VisualLabId =
  | 'c4-blueprint'
  | 'internals-structure'
  | 'starlark-syntax'
  | 'skyframe-dags'
  | 'cache-bwob'
  | 'hash-math-merkle'
  | 'cache-comparison'
  | 'embedded-toolchains'
  | 'make-parity-hil'
  | 'ai-gated-migration';

export type AnimationVideoId =
  | 'starlark-syntax-video'
  | 'skyframe-cutoff-video'
  | 'merkle-avalanche-video'
  | 'cache-showdown-video'
  | 'ccache-in-bazel-video';

export type PatternCategory =
  | 'structure'
  | 'caching'
  | 'starlark'
  | 'platforms'
  | 'testing-ci'
  | 'migration-ai';

export type PatternSeverity = 'critical' | 'high' | 'medium';

export type VisualDiagramKind =
  | 'monolithic-vs-granular'
  | 'split-include-vs-colocated'
  | 'public-vs-visibility'
  | 'host-vs-hermetic'
  | 'shared-write-vs-combined'
  | 'ccache-vs-bazel-cache'
  | 'timestamps-vs-linkstamp'
  | 'list-on2-vs-depset'
  | 'genrule-vs-starlark'
  | 'flag-soup-vs-platforms'
  | 'no-sandbox-vs-license-pool'
  | 'hil-in-bazel-vs-bundle'
  | 'dual-build-vs-retirement'
  | 'blind-llm-vs-oracle';

export interface GateQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type Level = 1 | 2 | 3 | 4;
export type Role = 'architect' | 'lead' | 'developer';

export interface SprintStep {
  id: string;
  day: 1 | 2;
  level: Level;
  roles: Role[];
  blockNumber: number;
  durationLabel: string;
  title: string;
  visualGoal: string;
  keyTakeaways: string[];
  labLinks: { labId: VisualLabId; label: string }[];
  videoId?: AnimationVideoId;
  patternIds: string[];
  handsOnCmds?: { cmd: string; note: string }[];
  gateQuestion: GateQuestion;
}

export type Topic = SprintStep;

export interface PatternEntry {
  id: string;
  title: string;
  category: PatternCategory;
  roles: Role[];
  severity: PatternSeverity;
  diagramKind: VisualDiagramKind;
  oneLiner: string;
  antiPattern: {
    title: string;
    filename: string;
    code: string;
    redFlags: string[];
  };
  goodPattern: {
    title: string;
    filename: string;
    code: string;
    wins: string[];
  };
  auditCmd: string;
}

export interface WhiteboardDrill {
  id: string;
  order: number;
  title: string;
  timeMinutes: number;
  labId: VisualLabId;
  roles: Role[];
  prompt: string;
  mustDrawChecklist: string[];
  principalProbes: { question: string; crispAnswer: string }[];
}

export interface DiagnosticCase {
  id: string;
  symptom: string;
  area: 'Cache' | 'Analysis OOM' | 'Sandbox / License' | 'Make Parity' | 'Flaky CI';
  cause: string;
  cmd: string;
  fix: string;
}

export interface BazelrcOptions {
  enableDiskCache: boolean;
  diskCacheMaxSizeGb: number;
  enableRemoteCache: boolean;
  remoteEndpoint: string;
  readOnlyDevs: boolean;
  enableBwob: boolean;
  strictHermetic: boolean;
  enableExecLog: boolean;
  enableBes: boolean;
}

export interface AnimationChapter {
  timeSec: number;
  title: string;
  caption: string;
}

export interface AnimationVideoSpec {
  id: AnimationVideoId;
  order: number;
  title: string;
  subtitle: string;
  durationSec: number;
  badge: string;
  chapters: AnimationChapter[];
}
