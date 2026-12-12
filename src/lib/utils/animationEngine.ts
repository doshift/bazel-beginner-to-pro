import type { AnimationVideoId, AnimationVideoSpec } from '#lib/types/bazel';

export const ANIMATION_VIDEOS: AnimationVideoSpec[] = [
  {
    id: 'starlark-syntax-video',
    order: 1,
    title: 'Starlark Language & Bazel File Syntax',
    subtitle: 'MODULE.bazel · BUILD.bazel · .bzl Rules, Providers & Macros',
    durationSec: 28,
    badge: 'Syntax & Language',
    chapters: [
      {
        timeSec: 0,
        title: '1. Why Starlark?',
        caption: 'Bazel files are written exclusively in Starlark — a deterministic, sandboxed Python dialect with NO file I/O, NO network, NO while loops, and NO classes.'
      },
      {
        timeSec: 7,
        title: '2. MODULE.bazel',
        caption: 'MODULE.bazel sits at repo root. bazel_dep() pins external rulesets via Minimal Version Selection (MVS), while use_extension() fetches hermetic toolchains.'
      },
      {
        timeSec: 14,
        title: '3. BUILD.bazel & Labels',
        caption: 'BUILD.bazel defines granular targets (cc_library, cc_test), strict package visibility, and select() branches. Every target has an immutable Label: //pkg:target.'
      },
      {
        timeSec: 21,
        title: '4. .bzl Rules & External Tools',
        caption: 'Custom .bzl rules declare outputs, merge O(1) depsets, and invoke real tools written in Python, Go, C++, or Rust using cfg="exec"!'
      }
    ]
  },
  {
    id: 'skyframe-cutoff-video',
    order: 2,
    title: 'Skyframe 3-Layer DAG & Early-Cutoff Pruning',
    subtitle: 'Loading → Analysis → Execution → SHA-256 Change Cutoff',
    durationSec: 26,
    badge: 'Core Engine',
    chapters: [
      {
        timeSec: 0,
        title: '1. Loading & Analysis',
        caption: 'Skyframe parses BUILD files into a Target Graph, resolves platforms & select() into Configured Targets, and emits a lazy bipartite Action Graph.'
      },
      {
        timeSec: 7,
        title: '2. Comment Edit Dirties Leaf',
        caption: 'A developer adds a 1-line comment to fixed_point.cc. Skyframe walks reverse edges upward and marks CppCompile, CppLink, and Test as potentially dirty.'
      },
      {
        timeSec: 14,
        title: '3. Deterministic Compile Runs',
        caption: 'CppCompile re-runs inside the sandbox and produces fixed_point.o. Because comments do not alter machine code, fixed_point.o has the EXACT same SHA-256!'
      },
      {
        timeSec: 20,
        title: '4. Early-Cutoff Shield Fires!',
        caption: 'Skyframe detects identical output SHA-256 and activates Early Cutoff: CppLink and ecu_test are PRUNED (skipped completely), saving minutes!'
      }
    ]
  },
  {
    id: 'merkle-avalanche-video',
    order: 3,
    title: 'SHA-256 Merkle Hashing & The Avalanche Miss',
    subtitle: 'FileNode → Sorted Dir → Input Root + Command → 256-Bit Key',
    durationSec: 28,
    badge: 'Caching Math',
    chapters: [
      {
        timeSec: 0,
        title: '1. Digest Tuple D(m)',
        caption: 'Every file is hashed into D(m) = (SHA256(m), size_bytes). Timestamps (mtime) and absolute paths are discarded; only content and exec bit survive.'
      },
      {
        timeSec: 7,
        title: '2. Sorted Merkle Tree',
        caption: 'Directory entries are sorted lexicographically by UTF-8 name so Linux, macOS, and Windows hash identically. Untouched 500MB toolchains keep their hash!'
      },
      {
        timeSec: 14,
        title: '3. Action Digest Key',
        caption: 'Command proto (argv + sorted env + platform) merges with Input Root Digest to produce one 256-bit Action Digest key for O(1) AC lookup.'
      },
      {
        timeSec: 21,
        title: '4. Leaked PATH Avalanche',
        caption: 'Leak just one character in PATH and the Strict Avalanche Criterion flips ~128 of 256 bits (50%), turning a 100% cache hit into a total cache miss!'
      }
    ]
  },
  {
    id: 'cache-showdown-video',
    order: 4,
    title: 'Bazel AC/CAS vs. Yocto sstate vs. ccache vs. sccache',
    subtitle: 'Granularity, Hash Equivalence, Sandboxing & Automotive Fit',
    durationSec: 28,
    badge: 'Comparison',
    chapters: [
      {
        timeSec: 0,
        title: '1. Four Caching Paradigms',
        caption: 'Compare how ccache, sccache, Yocto sstate-cache + HashEquiv, and Bazel AC+CAS handle a single comment edit in a C++ ECU library.'
      },
      {
        timeSec: 7,
        title: '2. ccache & sccache (Compiler Only)',
        caption: 'ccache (local) and sccache (remote) intercept individual compiler calls (.cc -> .o). They cannot cache linking, codegen, Python scripts, or tests.'
      },
      {
        timeSec: 14,
        title: '3. Yocto sstate + HashEquiv',
        caption: 'Yocto caches BitBake recipe tasks (do_compile, do_package). Its Hash Equivalence server maps identical output hashes to a shared unihash to skip downstream recipes!'
      },
      {
        timeSec: 21,
        title: '4. Bazel AC+CAS + Skyframe',
        caption: 'Bazel caches EVERY build action across C++, Python, Go, codegen, and SIL tests with strict OS sandboxing, BwoB, and per-file Early Cutoff.'
      }
    ]
  },
  {
    id: 'ccache-in-bazel-video',
    order: 5,
    title: 'Can You Use ccache Inside Bazel? (Trade-Offs & Wiring)',
    subtitle: 'Why Sandbox Conflicts Happen · rules_foreign_cc Exception · Native Fix',
    durationSec: 26,
    badge: 'Architecture',
    chapters: [
      {
        timeSec: 0,
        title: '1. The Sandbox Collision',
        caption: 'Inside Bazel, every CppCompile runs in an isolated sandbox. When ccache tries to read/write ~/.ccache, the sandbox blocks it — forcing you to weaken hermeticity.'
      },
      {
        timeSec: 7,
        title: '2. Double-Hashing Penalty',
        caption: 'Bazel already hashes all headers & sources into Action Digest. Running ccache adds a second preprocessor/hash pass on misses and does ZERO work on Bazel hits.'
      },
      {
        timeSec: 14,
        title: '3. Valid Exception & Wiring',
        caption: 'Only wire ccache during legacy migration inside rules_foreign_cc (Make/CMake sub-builds) using a wrapper script, CCACHE_NOHASHDIR=1, and --sandbox_writable_path.'
      },
      {
        timeSec: 20,
        title: '4. Recommended Native Fix',
        caption: 'Instead of ccache, split targets into granular cc_library packages and enable Bazel --disk_cache + --remote_cache + BwoB for fast, 100% hermetic caching.'
      }
    ]
  }
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 2
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  progress = 1,
  dashed = false
): void {
  const p = clamp01(progress);
  if (p <= 0) return;
  const cx = x1 + (x2 - x1) * p;
  const cy = y1 + (y2 - y1) * p;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  if (dashed) ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  if (p > 0.15) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = 8;
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - head * Math.cos(angle - Math.PI / 6), cy - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(cx - head * Math.cos(angle + Math.PI / 6), cy - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPacket(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number,
  color: string,
  label?: string
): void {
  if (t < 0 || t > 1) return;
  const x = x1 + (x2 - x1) * t;
  const y = y1 + (y2 - y1) * t;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (label) {
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 12);
  }
  ctx.restore();
}

function drawHeader(ctx: CanvasRenderingContext2D, W: number, badge: string, title: string, stepText: string): void {
  ctx.fillStyle = '#0f1217';
  ctx.fillRect(0, 0, W, 460);

  // Subtle engineering grid
  ctx.strokeStyle = 'rgba(76, 154, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 460);
    ctx.stroke();
  }
  for (let gy = 0; gy < 460; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Top bar
  ctx.fillStyle = '#181d25';
  ctx.fillRect(0, 0, W, 52);
  ctx.strokeStyle = '#2c3442';
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.lineTo(W, 52);
  ctx.stroke();

  roundRect(ctx, 18, 13, 136, 26, 4, 'rgba(76, 154, 255, 0.16)', '#4c9aff', 1.2);
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#4c9aff';
  ctx.textAlign = 'center';
  ctx.fillText(badge.toUpperCase(), 86, 30);

  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillStyle = '#edf2f7';
  ctx.textAlign = 'left';
  ctx.fillText(title, 170, 31);

  ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#3fb950';
  ctx.textAlign = 'right';
  ctx.fillText(stepText, W - 20, 30);
}

// ===========================================================================
// SCENE 1: STARLARK LANGUAGE & BAZEL SYNTAX
// ===========================================================================
function renderStarlarkScene(ctx: CanvasRenderingContext2D, W: number, t: number): void {
  const phase = t < 7 ? 0 : t < 14 ? 1 : t < 21 ? 2 : 3;
  const stepNames = ['SCENE 1/4 · WHY STARLARK?', 'SCENE 2/4 · MODULE.bazel', 'SCENE 3/4 · BUILD.bazel', 'SCENE 4/4 · .bzl RULES & TOOLS'];
  drawHeader(ctx, W, 'Starlark Syntax', 'Language & Syntax for Writing Bazel Files', stepNames[phase]);

  if (phase === 0) {
    const p = easeOutCubic(t / 1.4);
    roundRect(ctx, 36, 84, 370, 326, 8, '#171c24', '#4c9aff', 2);
    ctx.fillStyle = '#4c9aff';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('STARLARK (Python Dialect for Bazel)', 56, 114);

    const allowed = [
      '✓ Pure functions, lists, dicts, tuples, depsets',
      '✓ List comprehensions & deterministic dicts',
      '✓ Frozen immutable globals across threads',
      '✓ Zero side effects during Loading/Analysis'
    ];
    ctx.font = '500 13px -apple-system, Inter, sans-serif';
    allowed.forEach((line, idx) => {
      const a = clamp01((t - 0.5 - idx * 0.65) / 0.5);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#3fb950';
      ctx.fillText(line, 56, 152 + idx * 34);
    });
    ctx.globalAlpha = 1;

    // Banned Box
    roundRect(ctx, 434, 84, 430, 175, 8, 'rgba(248,81,73,0.09)', '#f85149', 2);
    ctx.fillStyle = '#f85149';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText('✕ INTENTIONALLY BANNED IN STARLARK', 454, 114);
    const banned = [
      '✕ No while loops / recursion (guaranteed termination)',
      '✕ No open(), os.system(), or network sockets',
      '✕ No class / exceptions (try/except) / time.now()'
    ];
    ctx.font = '500 13px -apple-system, Inter, sans-serif';
    banned.forEach((line, idx) => {
      const a = clamp01((t - 2.6 - idx * 0.6) / 0.5);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(line, 454, 150 + idx * 32);
    });
    ctx.globalAlpha = 1;

    // Other Languages Box
    const p2 = easeOutCubic((t - 4.2) / 1.0);
    ctx.globalAlpha = p2;
    roundRect(ctx, 434, 278, 430, 132, 8, 'rgba(179,146,240,0.1)', '#b392f0', 2);
    ctx.fillStyle = '#b392f0';
    ctx.font = '700 12.5px ui-monospace, monospace';
    ctx.fillText('WHERE PYTHON, GO, C++, RUST FIT:', 454, 306);
    ctx.fillStyle = '#dbe3f0';
    ctx.font = '500 12.5px -apple-system, Inter, sans-serif';
    ctx.fillText('Write build FILES in Starlark ONLY.', 454, 336);
    ctx.fillText('Write codegen/linters/CLIs in Python, Go, C++, Rust', 454, 360);
    ctx.fillText('and execute them from Starlark via cfg = "exec"!', 454, 384);
    ctx.globalAlpha = 1;
    void p;
  } else if (phase === 1) {
    const lt = t - 7;
    roundRect(ctx, 36, 78, 520, 342, 8, '#12161d', '#3fb950', 2);
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MODULE.bazel  (Root External Dependencies — Bzlmod)', 54, 104);

    const lines = [
      'module(name = "sdv_ecu", version = "1.0.0")',
      '',
      'bazel_dep(name = "rules_cc", version = "0.1.1")',
      'bazel_dep(name = "platforms", version = "0.0.11")',
      'bazel_dep(name = "googletest", version = "1.15.2",',
      '          dev_dependency = True)',
      '',
      'arm = use_extension("//toolchains:ext.bzl", "arm")',
      'arm.download(name = "arm_13_2", sha256 = "7a1d...")',
      'use_repo(arm, "arm_13_2")',
      'register_toolchains("@arm_13_2//:all")'
    ];

    const activeGroup = lt < 2 ? 0 : lt < 4.5 ? 1 : 2;
    const hlY = activeGroup === 0 ? 120 : activeGroup === 1 ? 168 : 292;
    const hlH = activeGroup === 0 ? 32 : activeGroup === 1 ? 104 : 104;
    roundRect(ctx, 46, hlY, 500, hlH, 5, 'rgba(63,185,80,0.14)', 'rgba(63,185,80,0.5)', 1.2);

    ctx.font = '500 12.5px ui-monospace, monospace';
    lines.forEach((ln, i) => {
      ctx.fillStyle = ln.includes('bazel_dep') || ln.includes('use_extension') || ln.includes('register_toolchains') ? '#79c0ff' : '#dce4f0';
      ctx.fillText(ln, 58, 140 + i * 24);
    });

    // Right callout cards
    const cards = [
      { y: 92, title: 'module(...)', desc: 'Identifies your workspace root.\nReplaces legacy WORKSPACE.' },
      { y: 192, title: 'bazel_dep + MVS', desc: 'Deterministic Minimal Version\nSelection pinned in .lock file.' },
      { y: 300, title: 'use_extension()', desc: 'Fetches pinned SHA-256\ncompilers, pip, npm, Go mods.' }
    ];
    cards.forEach((c, idx) => {
      const on = activeGroup === idx;
      roundRect(ctx, 586, c.y, 278, 86, 6, on ? 'rgba(76,154,255,0.16)' : '#1a1f28', on ? '#4c9aff' : '#303746', on ? 2.2 : 1.2);
      ctx.fillStyle = on ? '#4c9aff' : '#94a3b8';
      ctx.font = '700 12.5px ui-monospace, monospace';
      ctx.fillText(c.title, 602, c.y + 26);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 12px -apple-system, Inter, sans-serif';
      c.desc.split('\n').forEach((d, j) => ctx.fillText(d, 602, c.y + 48 + j * 18));
    });
  } else if (phase === 2) {
    const lt = t - 14;
    roundRect(ctx, 36, 78, 520, 342, 8, '#12161d', '#4c9aff', 2);
    ctx.fillStyle = '#4c9aff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ecu/control/BUILD.bazel  (Declarative Target Graph)', 54, 104);

    const lines = [
      'load("@rules_cc//cc:defs.bzl", "cc_library", "cc_test")',
      'package(default_visibility = ["//visibility:private"])',
      '',
      'cc_library(',
      '    name = "pid",',
      '    srcs = select({":arm": ["pid_arm.cc"],',
      '                   "//conditions:default": ["pid.cc"]}),',
      '    hdrs = ["pid.h"],',
      '    deps = ["//ecu/math:fixed_point"],',
      '    visibility = ["//ecu/app:__pkg__"],',
      ')'
    ];

    const step = lt < 2.2 ? 0 : lt < 4.5 ? 1 : 2;
    const hlY = step === 0 ? 120 : step === 1 ? 216 : 310;
    const hlH = step === 0 ? 54 : step === 1 ? 92 : 60;
    roundRect(ctx, 46, hlY, 500, hlH, 5, 'rgba(76,154,255,0.16)', 'rgba(76,154,255,0.55)', 1.2);

    ctx.font = '500 12px ui-monospace, monospace';
    lines.forEach((ln, i) => {
      ctx.fillStyle = ln.includes('load(') || ln.includes('select(') || ln.includes('cc_library') ? '#e3b341' : '#dce4f0';
      ctx.fillText(ln, 56, 140 + i * 24);
    });

    // Label Anatomy Box
    roundRect(ctx, 586, 86, 278, 152, 6, '#1a1f28', '#e3b341', 1.8);
    ctx.fillStyle = '#e3b341';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('CANONICAL LABEL ANATOMY', 602, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText('@repo //ecu/math :fixed_point', 602, 146);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11.5px -apple-system, sans-serif';
    ctx.fillText('• @repo: external Bzlmod module', 602, 174);
    ctx.fillText('• //ecu/math: package directory', 602, 196);
    ctx.fillText('• :fixed_point: target inside BUILD', 602, 218);

    roundRect(ctx, 586, 258, 278, 148, 6, 'rgba(63,185,80,0.1)', '#3fb950', 1.8);
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('KEY BUILD GUARANTEES', 602, 284);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 12px -apple-system, sans-serif';
    ctx.fillText('✓ Private by default firewall', 602, 314);
    ctx.fillText('✓ hdrs (public API) vs srcs (private)', 602, 340);
    ctx.fillText('✓ select() resolves per platform', 602, 366);
  } else {
    const lt = t - 21;
    roundRect(ctx, 36, 78, 495, 342, 8, '#12161d', '#b392f0', 2);
    ctx.fillStyle = '#b392f0';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('bzl/arxml_codegen.bzl  (Custom Rule + O(1) depset)', 54, 104);

    const lines = [
      'def _impl(ctx):',
      '    out = ctx.actions.declare_directory("gen")',
      '    args = ctx.actions.args()',
      '    args.add_all(depset(ctx.files.srcs))',
      '    ctx.actions.run(',
      '        outputs = [out],',
      '        executable = ctx.executable._gen,',
      '        arguments = [args],',
      '    )',
      '    return [DefaultInfo(files = depset([out]))]',
      'arxml_gen = rule(_impl, attrs={',
      '    "_gen": attr.label(executable=True, cfg="exec")})'
    ];
    ctx.font = '500 11.8px ui-monospace, monospace';
    lines.forEach((ln, i) => {
      ctx.fillStyle = ln.includes('declare_directory') || ln.includes('depset') || ln.includes('cfg="exec"') ? '#3fb950' : '#dce4f0';
      ctx.fillText(ln, 54, 134 + i * 23);
    });

    // Animated execution bridge to Python/Go/C++
    roundRect(ctx, 566, 92, 298, 128, 7, '#1a1f28', '#4c9aff', 2);
    ctx.fillStyle = '#4c9aff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('EXECUTION BRIDGE (cfg="exec")', 584, 120);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 12px -apple-system, sans-serif';
    ctx.fillText('Starlark NEVER parses ARXML directly.', 584, 148);
    ctx.fillText('It schedules your Python / Go / C++', 584, 170);
    ctx.fillText('binary inside a hermetic sandbox!', 584, 192);

    drawArrow(ctx, 531, 240, 566, 290, '#3fb950', easeOutCubic(lt / 1.5));
    drawPacket(ctx, 531, 240, 566, 290, (lt * 0.6) % 1, '#3fb950');

    roundRect(ctx, 566, 250, 298, 152, 7, 'rgba(63,185,80,0.1)', '#3fb950', 2);
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('3 EXTENSIBILITY PRIMITIVES', 584, 278);
    ctx.fillStyle = '#e8ecf3';
    ctx.font = '500 12px -apple-system, sans-serif';
    ctx.fillText('• rule(): defines new build actions', 584, 308);
    ctx.fillText('• macro(): Bazel 8+ typed team API', 584, 336);
    ctx.fillText('• aspect(): cross-cutting lint / SBOM', 584, 364);
  }
}

// ===========================================================================
// SCENE 2: SKYFRAME 3-LAYER DAG & EARLY-CUTOFF SHIELD
// ===========================================================================
function renderSkyframeScene(ctx: CanvasRenderingContext2D, W: number, t: number): void {
  const phase = t < 7 ? 0 : t < 14 ? 1 : t < 20 ? 2 : 3;
  const labels = ['1/4 · BUILD DAG READY', '2/4 · COMMENT EDIT DIRTIES GRAPH', '3/4 · COMPILE EMITS SAME SHA-256', '4/4 · EARLY-CUTOFF SHIELD!'];
  drawHeader(ctx, W, 'Skyframe DAG', 'Incremental Evaluation & Early-Cutoff Change Pruning', labels[phase]);

  // Draw 4 core nodes
  const srcColor = phase >= 1 ? '#f85149' : '#3fb950';
  const compColor = phase === 0 ? '#3fb950' : phase === 1 ? '#e3b341' : phase === 2 ? '#e3b341' : '#3fb950';
  const linkColor = phase === 0 ? '#3fb950' : phase === 1 ? '#e3b341' : phase === 3 ? '#3fb950' : '#64748b';
  const testColor = phase === 0 ? '#3fb950' : phase === 1 ? '#e3b341' : phase === 3 ? '#3fb950' : '#64748b';

  // Connections
  drawArrow(ctx, 195, 190, 265, 190, srcColor, 1);
  drawArrow(ctx, 435, 190, 525, 190, phase === 3 ? '#3fb950' : compColor, 1, phase === 3);
  drawArrow(ctx, 685, 190, 740, 190, testColor, 1, phase === 3);

  // Untouched sibling path
  roundRect(ctx, 35, 310, 160, 68, 6, 'rgba(63,185,80,0.1)', '#3fb950', 1.8);
  ctx.fillStyle = '#fff';
  ctx.font = '600 12.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('control.cc', 115, 338);
  ctx.fillStyle = '#3fb950';
  ctx.font = '600 10.5px ui-monospace, monospace';
  ctx.fillText('100% CACHED', 115, 360);
  drawArrow(ctx, 195, 344, 525, 224, '#3fb950', 1, true);

  // Node 1: fixed_point.cc
  roundRect(ctx, 35, 145, 160, 92, 7, phase >= 1 ? 'rgba(248,81,73,0.16)' : 'rgba(63,185,80,0.12)', srcColor, 2.2);
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText('fixed_point.cc', 115, 178);
  ctx.fillStyle = srcColor;
  ctx.font = '600 10.5px ui-monospace, monospace';
  ctx.fillText(phase >= 1 ? '+ // safety comment' : 'sha256: cd4a75...', 115, 200);
  ctx.fillText(phase >= 1 ? 'DIRTY FILE' : 'CLEAN', 115, 220);

  // Node 2: CppCompile
  roundRect(ctx, 265, 145, 170, 92, 7, phase === 2 ? 'rgba(227,179,65,0.2)' : '#1c212b', compColor, 2.2);
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText('CppCompile', 350, 178);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 11px ui-monospace, monospace';
  ctx.fillText('-> fixed_point.o', 350, 198);
  ctx.fillStyle = compColor;
  ctx.fillText(phase === 0 ? 'CACHED' : phase === 1 ? 'MARKED DIRTY' : phase === 2 ? 'RE-RUNNING...' : 'DONE: SAME SHA!', 350, 220);

  // Node 3: CppLink
  roundRect(ctx, 525, 145, 160, 92, 7, phase === 3 ? 'rgba(63,185,80,0.2)' : '#1c212b', linkColor, 2.2);
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText('CppLink', 605, 178);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 11px ui-monospace, monospace';
  ctx.fillText('-> ecu_fw.elf', 605, 198);
  ctx.fillStyle = linkColor;
  ctx.fillText(phase === 1 ? 'MAYBE DIRTY' : phase === 3 ? 'PRUNED (SKIP!)' : 'CACHED', 605, 220);

  // Node 4: Test
  roundRect(ctx, 740, 145, 130, 92, 7, phase === 3 ? 'rgba(63,185,80,0.2)' : '#1c212b', testColor, 2.2);
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText('ecu_test', 805, 178);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 11px ui-monospace, monospace';
  ctx.fillText('SIL Suite', 805, 198);
  ctx.fillStyle = testColor;
  ctx.fillText(phase === 1 ? 'MAYBE DIRTY' : phase === 3 ? 'PRUNED (SKIP!)' : 'CACHED', 805, 220);

  // Animated packets per phase
  if (phase === 1) {
    const p = ((t - 7) % 3) / 3;
    drawPacket(ctx, 195, 190, 265, 190, clamp01(p * 3), '#f85149', 'DIRTY');
    drawPacket(ctx, 435, 190, 525, 190, clamp01((p - 0.33) * 3), '#e3b341', 'rdeps');
    drawPacket(ctx, 685, 190, 740, 190, clamp01((p - 0.66) * 3), '#e3b341');
  } else if (phase === 2) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);
    ctx.strokeStyle = `rgba(227, 179, 65, ${0.3 + pulse * 0.6})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(259, 139, 182, 104);
    roundRect(ctx, 240, 262, 420, 44, 6, '#18241d', '#3fb950', 1.6);
    ctx.fillStyle = '#3fb950';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillText('old fixed_point.o == new fixed_point.o (sha256: 9f86d08...)', 450, 288);
  } else if (phase === 3) {
    // Glowing Early Cutoff Shield at x=480
    const s = easeOutCubic((t - 20) / 0.8);
    ctx.save();
    ctx.globalAlpha = s;
    roundRect(ctx, 452, 108, 56, 166, 28, 'rgba(63,185,80,0.22)', '#3fb950', 3);
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText('CUT', 480, 184);
    ctx.fillText('OFF', 480, 200);
    roundRect(ctx, 270, 326, 560, 54, 6, 'rgba(63,185,80,0.14)', '#3fb950', 1.8);
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 13px -apple-system, Inter, sans-serif';
    ctx.fillText('✓ Early Cutoff saved CppLink + SIL Test (0s spent downstream!)', 550, 358);
    ctx.restore();
  }
}

// ===========================================================================
// SCENE 3: SHA-256 MERKLE TREE & LIVE AVALANCHE BIT GRID
// ===========================================================================
function renderMerkleAvalancheScene(ctx: CanvasRenderingContext2D, W: number, t: number): void {
  const phase = t < 7 ? 0 : t < 14 ? 1 : t < 21 ? 2 : 3;
  const labels = ['1/4 · FILE DIGEST TUPLE', '2/4 · SORTED MERKLE TREE', '3/4 · 256-BIT ACTION KEY', '4/4 · AVALANCHE BIT-FLIP!'];
  drawHeader(ctx, W, 'SHA-256 Math', 'Merkle Tree Hashing & The Strict Avalanche Criterion', labels[phase]);

  if (phase < 3) {
    // Progressive 4-column Merkle cascade
    const p1 = easeOutCubic(t / 1.5);
    const p2 = easeOutCubic((t - 7) / 1.5);
    const p3 = easeOutCubic((t - 14) / 1.5);

    ctx.textAlign = 'center';
    // Col 1: Leaf Files
    ctx.globalAlpha = p1;
    roundRect(ctx, 28, 95, 170, 74, 6, 'rgba(76,154,255,0.14)', '#4c9aff', 2);
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('fixed_point.cc', 113, 124);
    ctx.fillStyle = '#4c9aff';
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillText('cd4a75c4... (86 B)', 113, 148);

    roundRect(ctx, 28, 195, 170, 74, 6, 'rgba(63,185,80,0.12)', '#3fb950', 2);
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('fixed_point.h', 113, 224);
    ctx.fillStyle = '#3fb950';
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillText('a5a724cc... (40 B)', 113, 248);

    roundRect(ctx, 28, 305, 170, 74, 6, 'rgba(63,185,80,0.12)', '#3fb950', 2);
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('toolchain/ (500MB)', 113, 334);
    ctx.fillStyle = '#3fb950';
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillText('fc8471c7... (UNTOUCHED)', 113, 358);
    ctx.globalAlpha = 1;

    // Col 2: Sorted Dirs
    if (phase >= 1) {
      ctx.globalAlpha = p2;
      drawArrow(ctx, 198, 132, 246, 165, '#4c9aff', p2);
      drawArrow(ctx, 198, 232, 246, 185, '#3fb950', p2);
      roundRect(ctx, 246, 135, 185, 86, 6, 'rgba(227,179,65,0.14)', '#e3b341', 2);
      ctx.fillStyle = '#e3b341';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('SORTED UTF-8 DIR', 338, 160);
      ctx.fillStyle = '#fff';
      ctx.font = '700 12.5px ui-monospace, monospace';
      ctx.fillText('Dir("math")', 338, 182);
      ctx.fillStyle = '#e3b341';
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.fillText('0ecc92d6... (186 B)', 338, 204);

      drawArrow(ctx, 431, 178, 478, 196, '#e3b341', p2);
      drawArrow(ctx, 198, 342, 478, 222, '#3fb950', p2);

      roundRect(ctx, 478, 155, 175, 86, 6, 'rgba(76,154,255,0.16)', '#4c9aff', 2);
      ctx.fillStyle = '#fff';
      ctx.font = '700 12.5px ui-monospace, monospace';
      ctx.fillText('D_input_root', 565, 188);
      ctx.fillStyle = '#4c9aff';
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.fillText('457649d0... (171 B)', 565, 212);
      ctx.globalAlpha = 1;
    }

    // Col 3: Command + Final Action Digest
    if (phase >= 2) {
      ctx.globalAlpha = p3;
      roundRect(ctx, 478, 286, 175, 86, 6, 'rgba(179,146,240,0.15)', '#b392f0', 2);
      ctx.fillStyle = '#fff';
      ctx.font = '700 12.5px ui-monospace, monospace';
      ctx.fillText('D_cmd (Command)', 565, 316);
      ctx.fillStyle = '#b392f0';
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.fillText('-O2 · PATH=/bin', 565, 338);
      ctx.fillText('febe244b...', 565, 356);

      drawArrow(ctx, 653, 198, 695, 240, '#4c9aff', p3);
      drawArrow(ctx, 653, 328, 695, 275, '#b392f0', p3);

      roundRect(ctx, 695, 200, 180, 110, 8, 'rgba(63,185,80,0.18)', '#3fb950', 2.5);
      ctx.fillStyle = '#3fb950';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('O(1) CACHE KEY', 785, 228);
      ctx.fillStyle = '#fff';
      ctx.font = '700 14px ui-monospace, monospace';
      ctx.fillText('D_action', 785, 254);
      ctx.fillStyle = '#3fb950';
      ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.fillText('3f6019abbefc...', 785, 280);
      ctx.globalAlpha = 1;
    }
  } else {
    // Phase 4: Visual 256-bit (16x16) Avalanche Grid!
    const lt = t - 21;
    const flipProgress = easeOutCubic(lt / 2.2);

    ctx.textAlign = 'left';
    roundRect(ctx, 32, 74, 370, 146, 6, '#161b23', '#3fb950', 1.8);
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('CI BUILD (Hermetic PATH=/bin:/usr/bin)', 48, 100);
    ctx.fillStyle = '#dce4f0';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillText('D_action = 3f6019abbefccd9c...', 48, 132);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12px -apple-system, sans-serif';
    ctx.fillText('All source & compiler bytes identical.', 48, 166);
    ctx.fillText('Stored in remote Action Cache (AC).', 48, 190);

    roundRect(ctx, 32, 240, 370, 168, 6, 'rgba(248,81,73,0.1)', '#f85149', 2);
    ctx.fillStyle = '#f85149';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('DEV LAPTOP (Leaked PATH=/Users/dev:...)', 48, 268);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillText('D_action = a21f07f026969b49...', 48, 300);
    ctx.fillStyle = '#f85149';
    ctx.font = '700 14px ui-monospace, monospace';
    const shownFlipped = Math.round(128 * flipProgress);
    ctx.fillText(`FLIPPED: ${shownFlipped} / 256 BITS (${((shownFlipped / 256) * 100).toFixed(1)}%)`, 48, 342);
    ctx.fillStyle = '#e8ecf3';
    ctx.font = '500 12px -apple-system, sans-serif';
    ctx.fillText('Fix: common --incompatible_strict_action_env', 48, 380);

    // 16x16 Bit Grid on Right
    roundRect(ctx, 434, 74, 430, 334, 6, '#12161d', '#454e5f', 1.8);
    ctx.fillStyle = '#e8ecf3';
    ctx.font = '700 11.5px ui-monospace, monospace';
    ctx.fillText('256-BIT ACTION DIGEST COMPARISON (16 × 16 BITS)', 454, 100);

    const startX = 468;
    const startY = 118;
    const cell = 17;
    const gap = 5;
    for (let i = 0; i < 256; i++) {
      const col = i % 16;
      const row = Math.floor(i / 16);
      // Deterministic pseudo-random 50% bit flip pattern (exact 128 bits)
      const shouldFlip = ((i * 73 + 19) % 2) === 0;
      const flippedNow = shouldFlip && (i / 256) <= flipProgress;
      const x = startX + col * (cell + gap);
      const y = startY + row * (cell + 2);
      ctx.fillStyle = flippedNow ? '#f85149' : '#23422c';
      ctx.fillRect(x, y, cell, cell - 2);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px ui-monospace, monospace';
    ctx.fillText('Green = Unchanged bit   ·   Red = Flipped bit (~50% Avalanche)', 454, 396);
  }
}

// ===========================================================================
// SCENE 4: BAZEL vs YOCTO SSTATE vs CCACHE vs SCCACHE RACE
// ===========================================================================
function renderCacheShowdownScene(ctx: CanvasRenderingContext2D, W: number, t: number): void {
  const phase = t < 7 ? 0 : t < 14 ? 1 : t < 21 ? 2 : 3;
  drawHeader(ctx, W, 'Cache Showdown', 'Bazel AC/CAS vs. Yocto sstate vs. ccache vs. sccache', `SCENE ${phase + 1}/4`);

  const rows = [
    {
      name: 'ccache',
      color: '#f85149',
      scope: 'Single C/C++ .cc -> .o (Local)',
      steps: [
        { label: 'Compile .o', status: 'HIT', w: 120 },
        { label: 'Link .elf', status: 'RE-RUN (No cache)', w: 170 },
        { label: 'Codegen / Test', status: 'RE-RUN (No cache)', w: 200 }
      ]
    },
    {
      name: 'sccache',
      color: '#e3b341',
      scope: 'C/C++/Rust .o (Local + S3/GCS)',
      steps: [
        { label: 'Compile .o', status: 'REMOTE HIT', w: 130 },
        { label: 'Link .elf', status: 'RE-RUN (No cache)', w: 165 },
        { label: 'Codegen / Test', status: 'RE-RUN (No cache)', w: 195 }
      ]
    },
    {
      name: 'Yocto sstate',
      color: '#b392f0',
      scope: 'BitBake Recipe Tasks + HashEquiv',
      steps: [
        { label: 'do_compile', status: 'RE-RUN (Recipe)', w: 155 },
        { label: 'HashEquiv', status: 'unihash MATCH!', w: 160 },
        { label: 'Downstream Recipes', status: 'SSTATE HIT (SKIP!)', w: 175 }
      ]
    },
    {
      name: 'Bazel AC+CAS',
      color: '#3fb950',
      scope: 'Every Action (Sandboxed + BwoB)',
      steps: [
        { label: 'Compile .o', status: 'RE-RUN (1 file)', w: 145 },
        { label: 'Early Cutoff', status: 'SAME SHA-256!', w: 150 },
        { label: 'Link + Codegen + SIL', status: '100% PRUNED / HIT!', w: 195 }
      ]
    }
  ];

  const highlightIdx = phase === 0 ? -1 : phase === 1 ? 0 : phase === 2 ? 2 : 3;

  rows.forEach((r, idx) => {
    const y = 74 + idx * 92;
    const isHi = highlightIdx === idx || (phase === 1 && idx === 1);
    roundRect(ctx, 24, y, 852, 78, 7, isHi ? 'rgba(255,255,255,0.05)' : '#161b23', isHi ? r.color : '#2c3442', isHi ? 2.4 : 1.4);

    ctx.textAlign = 'left';
    ctx.fillStyle = r.color;
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.fillText(r.name, 40, y + 32);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px -apple-system, sans-serif';
    ctx.fillText(r.scope, 40, y + 54);

    let cx = 278;
    const animSweep = clamp01((t - idx * 0.4) / 2.0);
    r.steps.forEach((s, si) => {
      const boxP = clamp01(animSweep * 3 - si);
      const isGood = s.status.includes('HIT') || s.status.includes('MATCH') || s.status.includes('SAME') || s.status.includes('PRUNED');
      const fillC = isGood ? 'rgba(63,185,80,0.16)' : 'rgba(248,81,73,0.14)';
      const strokeC = isGood ? '#3fb950' : '#f85149';
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * boxP;
      roundRect(ctx, cx, y + 14, s.w, 50, 5, fillC, strokeC, 1.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillText(s.label, cx + s.w / 2, y + 34);
      ctx.fillStyle = strokeC;
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText(s.status, cx + s.w / 2, y + 52);
      ctx.restore();
      cx += s.w + 18;
    });
  });
}

// ===========================================================================
// SCENE 5: CAN YOU USE CCACHE INSIDE BAZEL?
// ===========================================================================
function renderCcacheInBazelScene(ctx: CanvasRenderingContext2D, W: number, t: number): void {
  const phase = t < 7 ? 0 : t < 14 ? 1 : t < 20 ? 2 : 3;
  const labels = ['1/4 · SANDBOX COLLISION', '2/4 · DOUBLE-HASH OVERHEAD', '3/4 · ONLY VALID EXCEPTION', '4/4 · NATIVE BAZEL FIX'];
  drawHeader(ctx, W, 'ccache in Bazel', 'Can You Use ccache Inside Bazel? Trade-Offs & Wiring', labels[phase]);

  if (phase < 2) {
    // Left: Bazel Sandbox rejecting ~/.ccache
    roundRect(ctx, 36, 84, 490, 326, 8, '#161b23', '#f85149', 2.2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f85149';
    ctx.font = '700 12.5px ui-monospace, monospace';
    ctx.fillText('BAZEL LINUX SANDBOX (Isolated Filesystem)', 56, 114);

    roundRect(ctx, 64, 145, 200, 74, 6, '#212733', '#4c9aff', 1.8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('1. Bazel SHA-256', 164, 174);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px -apple-system, sans-serif';
    ctx.fillText('Already hashed all headers!', 164, 198);

    roundRect(ctx, 300, 145, 200, 74, 6, 'rgba(248,81,73,0.14)', '#f85149', 1.8);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('2. ccache Wrapper', 400, 174);
    ctx.fillStyle = '#f85149';
    ctx.font = '500 11px -apple-system, sans-serif';
    ctx.fillText('Hashes AGAIN (-E pass)!', 400, 198);

    drawArrow(ctx, 264, 182, 300, 182, '#e3b341', 1);

    // Host ~/.ccache outside sandbox
    roundRect(ctx, 600, 138, 255, 108, 7, '#1c212b', '#e3b341', 2);
    ctx.fillStyle = '#e3b341';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText('Host ~/.ccache/', 727, 172);
    ctx.fillStyle = '#f85149';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('✕ READ/WRITE BLOCKED!', 727, 202);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px -apple-system, sans-serif';
    ctx.fillText('Unless sandbox is weakened', 727, 224);

    // Bouncing packet hitting sandbox wall at x=526
    const cycle = (t % 2) / 2;
    const px = cycle < 0.5 ? 500 + cycle * 2 * 24 : 524 - (cycle - 0.5) * 2 * 24;
    ctx.beginPath();
    ctx.arc(px, 182, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#f85149';
    ctx.fill();

    // Summary box bottom
    roundRect(ctx, 64, 264, 436, 120, 6, 'rgba(248,81,73,0.09)', 'rgba(248,81,73,0.45)', 1.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f85149';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText(phase === 0 ? 'WHY IT IS USUALLY AN ANTI-PATTERN:' : 'PERFORMANCE REALITY:', 82, 290);
    ctx.fillStyle = '#dce4f0';
    ctx.font = '500 12.5px -apple-system, sans-serif';
    ctx.fillText('• Forces --sandbox_writable_path or --spawn_strategy=local', 82, 318);
    ctx.fillText('• Double-hashes on misses; never invoked on Bazel hits', 82, 342);
    ctx.fillText('• Cannot cache linking, ARXML codegen, Python, or SIL tests', 82, 366);
  } else if (phase === 2) {
    // Phase 3: Valid Exception + Exact Wiring
    roundRect(ctx, 36, 82, 400, 330, 8, 'rgba(227,179,65,0.09)', '#e3b341', 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e3b341';
    ctx.font = '700 12.5px ui-monospace, monospace';
    ctx.fillText('ONLY VALID USE CASE: rules_foreign_cc', 56, 112);
    ctx.fillStyle = '#dce4f0';
    ctx.font = '500 12.5px -apple-system, sans-serif';
    ctx.fillText('During Make/CMake -> Bazel migration, an opaque', 56, 146);
    ctx.fillText('legacy sub-project runs as 1 giant Bazel action.', 56, 170);
    ctx.fillText('Wiring ccache inside that wrapper speeds up', 56, 194);
    ctx.fillText('iterative edits until it is split into cc_library.', 56, 218);

    roundRect(ctx, 56, 250, 360, 140, 6, '#12161d', '#454e5f', 1.4);
    ctx.fillStyle = '#3fb950';
    ctx.font = '600 11.5px ui-monospace, monospace';
    ctx.fillText('# .bazelrc (Required ccache flags)', 70, 276);
    ctx.fillStyle = '#dce4f0';
    ctx.fillText('build --sandbox_writable_path=$HOME/.ccache', 70, 300);
    ctx.fillText('build --action_env=CCACHE_DIR=$HOME/.ccache', 70, 322);
    ctx.fillText('build --action_env=CCACHE_NOHASHDIR=1', 70, 344);
    ctx.fillText('build --action_env=CCACHE_BASEDIR=/', 70, 366);

    roundRect(ctx, 464, 82, 400, 330, 8, '#12161d', '#4c9aff', 2);
    ctx.fillStyle = '#4c9aff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('tools/ccache_wrapper.sh (Toolchain Wrapper)', 484, 112);
    ctx.fillStyle = '#dce4f0';
    ctx.font = '500 12px ui-monospace, monospace';
    const wLines = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      'export CCACHE_NOHASHDIR=1',
      'export CCACHE_SLOPPINESS=time_macros',
      'exec /usr/bin/ccache \\',
      '     "$REAL_COMPILER" "$@"',
      '',
      '# Or quick prototype test:',
      '# CC=tools/ccache_wrapper.sh bazel build //...'
    ];
    wLines.forEach((l, i) => ctx.fillText(l, 484, 148 + i * 26));
  } else {
    // Phase 4: Native Bazel Replacement
    roundRect(ctx, 36, 84, 828, 326, 8, 'rgba(63,185,80,0.09)', '#3fb950', 2.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3fb950';
    ctx.font = '700 16px -apple-system, Inter, sans-serif';
    ctx.fillText('✓ THE PRINCIPAL RECOMMENDATION: REPLACE ccache WITH NATIVE BAZEL CACHING', 450, 128);

    const cols = [
      { x: 64, t: '1. Granular cc_library', d: '1 library per folder.\nOnly edited files rebuild.' },
      { x: 332, t: '2. Local --disk_cache', d: 'Replaces ~/.ccache.\nSurvives bazel clean\n& branch switches!' },
      { x: 600, t: '3. Shared --remote_cache', d: 'CI populates AC+CAS.\nDevs read via BwoB.\n100% sandboxed!' }
    ];
    cols.forEach((c) => {
      roundRect(ctx, c.x, 166, 236, 152, 7, '#161b23', '#3fb950', 1.8);
      ctx.fillStyle = '#3fb950';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.fillText(c.t, c.x + 118, 200);
      ctx.fillStyle = '#dce4f0';
      ctx.font = '500 12.5px -apple-system, sans-serif';
      c.d.split('\n').forEach((ln, j) => ctx.fillText(ln, c.x + 118, 234 + j * 24));
    });

    ctx.fillStyle = '#4c9aff';
    ctx.font = '600 12.5px ui-monospace, monospace';
    ctx.fillText('build --disk_cache=~/.cache/bazel-disk --remote_cache=grpcs://cache.corp --remote_download_toplevel', 450, 368);
  }
}

export function renderAnimationFrame(
  ctx: CanvasRenderingContext2D,
  videoId: AnimationVideoId,
  width: number,
  currentTimeSec: number
): void {
  if (videoId === 'starlark-syntax-video') {
    renderStarlarkScene(ctx, width, currentTimeSec);
  } else if (videoId === 'skyframe-cutoff-video') {
    renderSkyframeScene(ctx, width, currentTimeSec);
  } else if (videoId === 'merkle-avalanche-video') {
    renderMerkleAvalancheScene(ctx, width, currentTimeSec);
  } else if (videoId === 'cache-showdown-video') {
    renderCacheShowdownScene(ctx, width, currentTimeSec);
  } else {
    renderCcacheInBazelScene(ctx, width, currentTimeSec);
  }
}
