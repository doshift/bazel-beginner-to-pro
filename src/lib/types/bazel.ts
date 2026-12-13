export type WorkbenchView = 'sprint' | 'animations' | 'labs' | 'patterns' | 'whiteboard' | 'tools';

export type VisualLabId =
  | 'install-setup'
  | 'command-execution-flow'
  | 'c4-blueprint'
  | 'internals-structure'
  | 'starlark-syntax'
  | 'gateway-ecu-walkthrough'
  | 'skyframe-dags'
  | 'release-lifecycle'
  | 'starlark-debug-lab'
  | 'build-encyclopedia'
  | 'cache-bwob'
  | 'hash-math-merkle'
  | 'cache-comparison'
  | 'embedded-toolchains'
  | 'extending-pro'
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

export type LessonId = VisualLabId | 'fleet-decision';

export interface SyntaxTask {
  prompt: string;
  answer: string;
  explanation: string;
}

type PictureSymbol = 'sensor' | 'file' | 'label' | 'tool' | 'screen' | 'service' | 'archive'
  | 'worker' | 'report' | 'cache' | 'board' | 'check' | 'hold' | 'code';
type PictureNode = [symbol: PictureSymbol, label: string];
export type ChapterPicture = (
  | { kind: 'flow' | 'fork' | 'join'; nodes: [PictureNode, PictureNode, PictureNode]; arrows: [string, string]; focus?: string }
  | { kind: 'sequence'; focus: string }
) & { takeaway: string };

export interface SprintStep {
  id: string;
  day: 1 | 2;
  level: Level;
  roles: Role[];
  blockNumber: number;
  durationLabel: string;
  title: string;
  story: string;
  lessonId: LessonId;
  visualGoal: string;
  picture: ChapterPicture;
  concepts: [heading: string, explanation: string][];
  prediction: string;
  handoff: string;
  labLinks: { labId: VisualLabId; label: string }[];
  videoId?: AnimationVideoId;
  patternIds: string[];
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
  practice: SyntaxTask;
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
