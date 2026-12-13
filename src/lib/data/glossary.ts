export type GlossaryCategory = 'Core' | 'Graph' | 'Starlark' | 'Cache' | 'Hardware' | 'Enterprise';

export type GlossaryAlias = string | { text: string; caseSensitive?: boolean };

export interface GlossaryEntry {
  id: string;
  term: string;
  emoji: string;
  metaphor: string;
  category: GlossaryCategory;
  eli4: string;
  inBazel: string;
  aliases: GlossaryAlias[];
}

export const GLOSSARY_TERMS: GlossaryEntry[] = [
  // ── Core ──────────────────────────────────────────────────────────────
  {
    id: 'hermetic',
    term: 'Hermetic (Sealed Kitchen)',
    emoji: '🥣',
    metaphor: 'Sealed lunchbox cooking',
    category: 'Core',
    eli4: 'Imagine baking cookies inside a locked kitchen with ONLY the exact ingredients written on your recipe card. You are not allowed to sneak extra sugar from Mom’s pantry—so every kid in any house bakes the exact same cookie!',
    inBazel: 'Actions see only declared inputs, pinned tools, and sanitized env vars so builds produce identical bytes on every laptop and CI runner.',
    aliases: ['hermeticity', 'hermetic']
  },
  {
    id: 'sandbox',
    term: 'Sandbox (Toy Playpen)',
    emoji: '🏰',
    metaphor: 'Locked Lego playpen',
    category: 'Core',
    eli4: 'Bazel puts each build step inside its own temporary playpen with ONLY the toys it asked for on the list. It cannot bump other builders or grab hidden files off your desk.',
    inBazel: 'Linux namespaces / macOS sandbox-exec mount strict symlinks so undeclared headers fail immediately instead of passing by accident.',
    aliases: ['sandboxing', 'sandboxed', 'sandbox']
  },
  {
    id: 'deterministic',
    term: 'Deterministic (Magic Photocopier)',
    emoji: '🖨️',
    metaphor: 'Same button → same picture',
    category: 'Core',
    eli4: 'If you press the same buttons with the same crayons, you ALWAYS get the exact same drawing every single time—never a surprise squiggle or today’s clock sticker.',
    inBazel: 'Same inputs, flags, and toolchain produce byte-for-byte identical outputs (SHA-256) with no timestamps or random paths leaked in.',
    aliases: ['determinism', 'deterministic', 'reproducible']
  },
  {
    id: 'bazelisk',
    term: 'Bazelisk (Smart Robot Dispenser)',
    emoji: '🤖',
    metaphor: 'Exact-size vending machine',
    category: 'Core',
    eli4: 'Before anyone builds a toy, Bazelisk peeks at the `.bazelversion` sticker on the folder and hands EVERY teammate the exact same robot builder—no guessing or mismatched versions.',
    inBazel: 'Lightweight wrapper CLI reading `.bazelversion`, fetching binaries from GitHub or internal mirrors (`BAZELISK_BASE_URL`), plus `--strict` / `--migrate`.',
    aliases: ['Bazelisk']
  },
  {
    id: 'bzlmod',
    term: 'Bzlmod (Shared Shopping List)',
    emoji: '🛒',
    metaphor: 'Official grocery list',
    category: 'Core',
    eli4: 'When your car needs tires or screws from other toy stores, `MODULE.bazel` writes one clean shopping list so everyone orders the exact same box size.',
    inBazel: 'Bazel’s modern external dependency system (replacing legacy `WORKSPACE`) with lockfiles (`MODULE.bazel.lock`) and Minimal Version Selection.',
    aliases: ['Bzlmod']
  },
  {
    id: 'mvs',
    term: 'Minimal Version Selection (MVS)',
    emoji: '📏',
    metaphor: 'Oldest-new-enough rule',
    category: 'Core',
    eli4: 'If friend A needs toy glue v1.2+ and friend B needs v1.5+, MVS quietly picks v1.5 (the smallest version that keeps everyone happy)—never jumping to risky v2.0 by surprise.',
    inBazel: 'Deterministic dependency resolution algorithm inside Bzlmod that eliminates diamond-version chaos and lockfile churn.',
    aliases: ['Minimal Version Selection', { text: 'MVS', caseSensitive: true }]
  },
  {
    id: 'daemon',
    term: 'Daemon (Background Helper)',
    emoji: '🧠',
    metaphor: 'Helper sitting at the desk',
    category: 'Core',
    eli4: 'A helper stays on duty while you do something else. One dashboard helper watches for warnings; another listens for what the driver wants.',
    inBazel: 'A daemon is a background process. The dashboard’s alert and action services belong to the application. Bazel’s own long-lived build server is a different process: it remembers build state across commands.',
    aliases: ['daemon', 'daemons']
  },
  {
    id: 'monorepo',
    term: 'Monorepo (One Big Toy Box)',
    emoji: '🗄️',
    metaphor: 'All ECUs under one roof',
    category: 'Core',
    eli4: 'Instead of losing 50 different car parts across 50 messy closets, every ECU team keeps their labeled bins inside one giant, tidy warehouse.',
    inBazel: 'Single repository housing shared libraries, toolchains, IDL schemas, and tests built in one unified dependency graph.',
    aliases: ['monorepo']
  },
  {
    id: 'output-base',
    term: 'output_base (Outside Garage)',
    emoji: '🏚️',
    metaphor: 'Sawdust box outside the room',
    category: 'Core',
    eli4: 'All the sawdust, glue spills, and finished cars go into a separate box outside your Git folder so your clean code closet never gets dirty.',
    inBazel: 'Per-workspace external directory under `output_user_root` holding `execroot/`, caches, action logs, and external repos.',
    aliases: ['output_base']
  },
  {
    id: 'execroot',
    term: 'execroot (Clean Workbench)',
    emoji: '🪵',
    metaphor: 'Swept carpenter table',
    category: 'Core',
    eli4: 'Every time a builder robot runs, it sits at a spotless table inside the garage where only the exact boards and hammers for that job appear.',
    inBazel: 'Working directory where compile/codegen actions execute (`$(execpath)` resolves relative to here) before outputs move to `bazel-out/`.',
    aliases: ['execroot']
  },
  {
    id: 'runfiles',
    term: 'Runfiles (Snack Pack for Launch)',
    emoji: '🎒',
    metaphor: 'Packed backpack for trips',
    category: 'Core',
    eli4: 'When your finished robot goes out to play or take a test, runfiles is the little backpack holding ONLY the extra config cards and snacks it is allowed to carry.',
    inBazel: 'Isolated runtime symlink tree (`data = [...]`) visible to `bazel run` and `bazel test` binaries (`$(rootpath)` resolves here).',
    aliases: ['Runfiles', 'runfiles']
  },
  {
    id: 'visibility',
    term: 'Visibility (Clubhouse Password)',
    emoji: '🚪',
    metaphor: 'Keep-out sign on private toys',
    category: 'Core',
    eli4: 'You can lock your secret bedroom toys (`//visibility:private`) and put only your front-door API toy on the porch—so neighbors cannot yank wires out of your robot’s belly.',
    inBazel: 'Compile-time access firewall on targets & packages (`default_visibility`, `__pkg__`, `__subpackages__`) preventing spaghetti coupling.',
    aliases: ['visibility']
  },
  {
    id: 'package-group',
    term: 'package_group (VIP Guest List)',
    emoji: '🪪',
    metaphor: 'Bouncer’s approved list',
    category: 'Core',
    eli4: 'A list tacked on the clubhouse door naming the exact three friends allowed to borrow your special hardware tools—everybody else gets stopped at the door.',
    inBazel: 'Named set of allowed packages referenced by `visibility = [":hal_consumers"]` to enforce architectural boundaries at build time.',
    aliases: ['package_group']
  },
  {
    id: 'implementation-deps',
    term: 'implementation_deps (Secret Pocket)',
    emoji: '🧥',
    metaphor: 'Helper hidden inside coat',
    category: 'Core',
    eli4: 'If your router uses a private helper only inside its `.cc` body (not on its `.h` face), putting it in `implementation_deps` keeps friends from seeing or rebuilding when that secret helper changes.',
    inBazel: '`cc_library` attribute isolating private implementation dependencies from downstream caller compile graphs.',
    aliases: ['implementation_deps']
  },
  {
    id: 'execpath',
    term: '$(execpath) (Workbench Address)',
    emoji: '🛠️',
    metaphor: 'Map inside the factory',
    category: 'Core',
    eli4: 'Tells a factory builder robot where a tool or blueprint sits on its build-time workbench BEFORE the toy is boxed up.',
    inBazel: 'Make variable expanding paths relative to `execroot`—use inside build actions and `genrule`, NEVER for runtime `*_binary` args.',
    aliases: ['$(execpath)', 'execpath']
  },
  {
    id: 'rootpath',
    term: '$(rootpath) (Backpack Address)',
    emoji: '🧭',
    metaphor: 'Map inside the backpack',
    category: 'Core',
    eli4: 'Tells your running toy where to find its config cards inside its packed Runfiles backpack AFTER it leaves the factory.',
    inBazel: 'Make variable expanding paths relative to the Runfiles root—always use inside `args = [...]` / `env = {...}` of `*_binary` and `*_test`.',
    aliases: ['$(rootpath)', 'rootpath']
  },
  {
    id: 'buildifier',
    term: 'buildifier (Neatness Checker)',
    emoji: '🧹',
    metaphor: 'Auto-tidier for recipe cards',
    category: 'Core',
    eli4: 'Automatically straightens crooked lines and checks grammar mistakes on your Bazel recipe cards before anyone reviews your work.',
    inBazel: 'Official Starlark / `BUILD.bazel` formatter and linter used in pre-commit hooks and CI gates.',
    aliases: ['buildifier']
  },
  {
    id: 'clangd',
    term: 'clangd (Smart Code Glasses)',
    emoji: '👓',
    metaphor: 'X-ray glasses for your editor',
    category: 'Core',
    eli4: 'Helps your editor jump straight to the right C++ piece—even files that a robot generated a second ago—without red squiggly lies.',
    inBazel: 'C++ Language Server fed by `hedron_compile_commands` so VS Code / CLion see exact Bazel headers and `select()` flags.',
    aliases: ['clangd']
  },
  {
    id: 'ibazel',
    term: 'ibazel (Watchdog Builder)',
    emoji: '🐶',
    metaphor: 'Alert puppy on Ctrl+S',
    category: 'Core',
    eli4: 'Watches your files like an eager puppy—the second you press Save, it re-runs ONLY the tiny test affected while you watch.',
    inBazel: 'File-watching wrapper around Bazel for instant edit-compile-test feedback loops.',
    aliases: ['ibazel']
  },

  // ── Graph ─────────────────────────────────────────────────────────────
  {
    id: 'skyframe',
    term: 'Skyframe (Smart Lazy Brain)',
    emoji: '🧩',
    metaphor: 'Check-only-what-changed brain',
    category: 'Graph',
    eli4: 'Imagine a giant domino board that remembers EVERY domino’s fingerprint. When you change one card, Skyframe checks only that row and leaves 99% of untouched dominoes fast asleep.',
    inBazel: 'Bazel’s parallel incremental evaluation engine storing memoized `SkyKey -> SkyValue` nodes across Loading, Analysis, and Execution.',
    aliases: ['Skyframe']
  },
  {
    id: 'skymeld',
    term: 'Skymeld (Start Baking Early)',
    emoji: '⏱️',
    metaphor: 'Bake cookies while still mixing',
    category: 'Graph',
    eli4: 'Instead of waiting until ALL 1,000 recipe cards are finished being read before turning on the oven, Skymeld starts baking tray #1 the moment it is ready!',
    inBazel: 'Bazel optimization overlapping Analysis and Execution phases to slash wall-clock build latency.',
    aliases: ['Skymeld']
  },
  {
    id: 'early-cutoff',
    term: 'Early Cutoff (Stop-the-Dominoes)',
    emoji: '🛑',
    metaphor: 'Byte-identical brake pedal',
    category: 'Graph',
    eli4: 'If you fix a typo in a code comment, the compiler quickly checks its SHA-256 fingerprint, sees the real machine bytes are IDENTICAL, and yells “STOP!”—skipping relinking and tests!',
    inBazel: 'Skyframe change pruning: if a re-executed action emits an identical digest, downstream actions stay 100% cached.',
    aliases: ['Early-Cutoff', 'Early Cutoff']
  },
  {
    id: 'dag',
    term: 'DAG (One-Way Domino Arrows)',
    emoji: '🔀',
    metaphor: 'Arrows that never loop in circles',
    category: 'Graph',
    eli4: 'A map of arrows showing which piece must be built before the next piece—with a strict rule that arrows can NEVER go in a circle (no chicken-and-egg loops).',
    inBazel: 'Directed Acyclic Graph across Target, Configured Target, and Action layers; Bazel immediately rejects cycles.',
    aliases: [{ text: 'DAGs', caseSensitive: true }, { text: 'DAG', caseSensitive: true }]
  },
  {
    id: 'aquery',
    term: 'bazel aquery (Action X-Ray)',
    emoji: '🩻',
    metaphor: 'Peek at exact tool commands',
    category: 'Graph',
    eli4: 'Lets you x-ray the exact scissors, flags, and stickers Bazel plans to hand to every worker—WITHOUT turning on a single compiler.',
    inBazel: 'Action Graph query (`bazel aquery`) running Loading + Analysis only, revealing argv, env vars, inputs, and ActionKeys.',
    aliases: ['aquery']
  },
  {
    id: 'cquery',
    term: 'bazel cquery (Variant X-Ray)',
    emoji: '🔭',
    metaphor: 'Peek after picking car trim',
    category: 'Graph',
    eli4: 'Shows you ONLY the exact toys picked after choosing “ARM Chip Mode” or “Host Sim Mode”—hiding all the other unchosen branches.',
    inBazel: 'Configured Target Graph query (`bazel cquery`) running after `select()` and toolchain resolution.',
    aliases: ['cquery']
  },

  // ── Starlark ──────────────────────────────────────────────────────────
  {
    id: 'starlark',
    term: 'Starlark (Safe Recipe Language)',
    emoji: '📜',
    metaphor: 'Locked Python-like recipe language',
    category: 'Starlark',
    eli4: 'Looks like tiny Python, EXCEPT it forbids sneaky clocks, internet calls, random numbers, or infinite `while` loops so the recipe ALWAYS finishes cleanly.',
    inBazel: 'Deterministic, Python-subset configuration and extension language frozen across JVM threads after `.bzl` load.',
    aliases: ['Starlark']
  },
  {
    id: 'depset',
    term: 'depset (Zero-Copy Gift Bag)',
    emoji: '🎁',
    metaphor: 'Bag that points instead of photocopying',
    category: 'Starlark',
    eli4: 'If 50 friends pass toy lists up a chain, copying the whole list every time explodes your memory! A `depset` just clips a name-tag pointer in O(1) and unpacks ONCE at the end.',
    inBazel: 'Immutable DAG collection for transitive headers/inputs; never call `.to_list()` inside rules—pass directly to `ctx.actions.args().add_all()`.',
    aliases: ['depsets', 'depset']
  },
  {
    id: 'provider',
    term: 'Provider (Stamped Output Ticket)',
    emoji: '🎫',
    metaphor: 'Info card passed to next station',
    category: 'Starlark',
    eli4: 'When one Lego machine finishes a wheel, it hands a clean printed ticket (`DefaultInfo`, `CcInfo`, `RoutingCodegenInfo`) to the next machine so nobody has to guess what is inside.',
    inBazel: 'Typed immutable struct returned by rule/aspect implementations carrying outputs and transitive `depset`s.',
    aliases: ['providers', 'provider']
  },
  {
    id: 'aspect',
    term: 'Aspect (Magic X-Ray Sticker)',
    emoji: '🔎',
    metaphor: 'Sticky inspector walking the graph',
    category: 'Starlark',
    eli4: 'Instead of walking to 500 BUILD files and begging every owner to edit them, an Aspect rides along every arrow automatically to stamp an SBOM or IDE index card.',
    inBazel: 'Cross-cutting extension attaching secondary analysis/actions across existing dependency graphs without modifying `BUILD.bazel` files.',
    aliases: ['aspects', 'aspect']
  },
  {
    id: 'symbolic-macro',
    term: 'Symbolic Macro (1-Button Combo Meal)',
    emoji: '🍔',
    metaphor: 'Safe 1-button bundle of targets',
    category: 'Starlark',
    eli4: 'Instead of making every engineer write 30 tricky lines for a library + unit test + visibility rule, `ivi_component()` gives them ONE simple button with typed inputs.',
    inBazel: 'Bazel 8/9 typed `macro()` primitive isolating names (`name + "_test"`), enforcing `visibility`, and keeping lazy evaluation fast.',
    aliases: ['Symbolic Macros', 'Symbolic Macro']
  },
  {
    id: 'finalizer',
    term: 'Rule Finalizer (End-of-Page Inspector)',
    emoji: '📋',
    metaphor: 'Checklist at bottom of page',
    category: 'Starlark',
    eli4: 'A special helper that politely waits until the whole `BUILD.bazel` file finishes listing every toy, THEN runs one tidy audit like checking every test has a tag.',
    inBazel: '`macro(finalizer = True)` allowed to call `native.existing_rules()` safely at the end of package loading.',
    aliases: ['Finalizers', 'Finalizer', 'finalizer=True']
  },
  {
    id: 'tree-artifact',
    term: 'TreeArtifact (Mystery-Count Toy Folder)',
    emoji: '📁',
    metaphor: 'Whole folder treated as one box',
    category: 'Starlark',
    eli4: 'When a code generator creates a surprise number of `.h` and `.cc` files depending on the input XML, TreeArtifact puts the whole output folder in one sealed box.',
    inBazel: '`ctx.actions.declare_directory(...)` modeling dynamic sets of generated files cleanly inside Skyframe and REAPI.',
    aliases: ['TreeArtifacts', 'TreeArtifact', 'declare_directory']
  },
  {
    id: 'genrule',
    term: 'genrule (Emergency Glue Tape)',
    emoji: '🩹',
    metaphor: 'Ad-hoc bash duct tape',
    category: 'Starlark',
    eli4: 'Like grabbing quick duct tape and `/bin/bash` for a tiny 1-off fix—works in a pinch, but breaks across Windows/macOS and turns into spaghetti if copy-pasted.',
    inBazel: 'Built-in shell command rule; replace repeated or complex `genrule` calls with typed hermetic Starlark `rule()` definitions.',
    aliases: ['genrules', 'genrule']
  },
  {
    id: 'genquery',
    term: 'genquery (Graph Photo Snapshot)',
    emoji: '📸',
    metaphor: 'Save dependency query to a file',
    category: 'Starlark',
    eli4: 'Takes a snapshot photo of which bricks depend on which bricks and saves that text list as a real build output you can test or audit.',
    inBazel: 'Built-in general rule executing a Bazel query expression hermetically inside a build action.',
    aliases: ['genquery']
  },
  {
    id: 'select',
    term: 'select() (Fork-in-the-Road Switch)',
    emoji: '🎛️',
    metaphor: 'Pick wire A or wire B by chip',
    category: 'Starlark',
    eli4: 'A railroad track switch inside `BUILD.bazel`: “If we are building for the Toy Laptop, snap on `virtual_bus.cc`; if building for the Real ARM Car, snap on `hw_can.cc`!”',
    inBazel: 'Configurable attribute expression resolved during Analysis against `config_setting` constraints and flags.',
    aliases: ['select()']
  },
  {
    id: 'linkstamp',
    term: 'linkstamp (Date Stamp ONLY on Final Box)',
    emoji: '🏷️',
    metaphor: 'Sticker added at the very last second',
    category: 'Starlark',
    eli4: 'Never write today’s date on 500 car bricks (that ruins caching!). Put the Git stamp sticker ONLY on the final assembled car right as it rolls out the door.',
    inBazel: '`cc_library(linkstamp = "build_info.cc")` injecting volatile `--stamp` / git SHA metadata ONLY during final binary linking.',
    aliases: ['linkstamp']
  },
  {
    id: 'label-flag',
    term: 'label_flag / bool_flag (Dashboard Toggle)',
    emoji: '🎚️',
    metaphor: 'Typed on/off switch in Starlark',
    category: 'Starlark',
    eli4: 'Real dashboard knobs on your build (like turning SecOC security ON or swapping a crypto chip target) instead of messy untyped command-line text flags.',
    inBazel: 'Starlark Build Settings (`bazel_skylib`) selectable via `config_setting`, `.bazelrc`, and transitions.',
    aliases: ['label_flag', 'bool_flag']
  },

  // ── Cache ─────────────────────────────────────────────────────────────
  {
    id: 'bwob',
    term: 'Build without the Bytes (BwoB)',
    emoji: '☁️',
    metaphor: 'Leave heavy scraps in the cloud',
    category: 'Cache',
    eli4: 'Why download 10 gigabytes of middle `.o` sawdust onto your tiny laptop? Just check the cloud knows how to make them, and download ONLY the finished toy at the end!',
    inBazel: '`--remote_download_toplevel` keeps intermediate outputs on Remote Cache/RBE and materializes only top-level targets locally.',
    aliases: ['Build without the Bytes', { text: 'BwoB', caseSensitive: true }]
  },
  {
    id: 'merkle',
    term: 'Merkle Tree (Tamper-Proof Receipt Tree)',
    emoji: '🌳',
    metaphor: 'Fingerprint tree of sorted folders',
    category: 'Cache',
    eli4: 'Every file gets a SHA-256 fingerprint, sorted alphabetically in each folder, and rolled up into one master root fingerprint. If 500MB of compiler files didn’t change, that whole branch keeps the same receipt!',
    inBazel: 'Deterministic REAPI `Directory` hash tree independent of OS `readdir()` order or file timestamps.',
    aliases: ['Merkle Tree', 'Merkle']
  },
  {
    id: 'avalanche',
    term: 'Avalanche Effect (Butterfly Scramble)',
    emoji: '🦋',
    metaphor: '1 tiny dot scrambles the whole code',
    category: 'Cache',
    eli4: 'With SHA-256 locks, sneaking ONE extra space or a different laptop `PATH` letter scrambles half of the secret digits—so the Magic Shelf won’t recognize your brick!',
    inBazel: 'Cryptographic property of SHA-256 explaining why a tiny leaked env var (`--action_env=USER`) causes a 0% Remote Cache hit rate.',
    aliases: ['Avalanche Effect', 'Avalanche']
  },
  {
    id: 'action-cache',
    term: 'Action Cache (Finished-Toy Recipe Book)',
    emoji: '📖',
    metaphor: 'Look up answer before cooking',
    category: 'Cache',
    eli4: 'Before cooking anything, the robot asks: “Has someone already cooked this EXACT recipe + exact ingredients?” If yes, skip the stove and grab the answer key!',
    inBazel: 'REAPI key-value map (`ActionDigest -> ActionResult`) pointing to output blob digests stored inside CAS.',
    aliases: ['Action Cache', 'AC/CAS']
  },
  {
    id: 'cas',
    term: 'CAS (Content-Addressable Cubby Wall)',
    emoji: '🗄️',
    metaphor: 'Cubbies named by their SHA-256',
    category: 'Cache',
    eli4: 'A giant wall of numbered cubbies where every brick’s cubby number IS its own SHA-256 fingerprint. Two identical files always share the exact same cubby once!',
    inBazel: 'Content-Addressable Storage holding deduplicated inputs and built output blobs by `(sha256, size_bytes)`.',
    aliases: [{ text: 'CAS', caseSensitive: true }]
  },
  {
    id: 'reapi',
    term: 'REAPI (Universal Cloud Language)',
    emoji: '🔌',
    metaphor: 'Standard plug for remote workers',
    category: 'Cache',
    eli4: 'A universal plug so Bazel can talk smoothly to ANY Remote Cache or cloud builder robot company (BuildBuddy, EngFlow, NativeLink) without custom adapters.',
    inBazel: 'gRPC Remote Execution API v2 contract defining Action Cache, CAS, and Execution services.',
    aliases: [{ text: 'REAPI', caseSensitive: true }]
  },
  {
    id: 'rbe',
    term: 'RBE (Cloud Robot Army)',
    emoji: '🏭',
    metaphor: 'Hundreds of cloud ovens in parallel',
    category: 'Cache',
    eli4: 'Instead of roasting 2,000 C++ files one-by-one on your hot laptop, RBE sends them to 200 fast Linux robots in the cloud at the exact same second!',
    inBazel: 'Remote Build Execution dispatching sandboxed actions over gRPC to horizontally scaled worker pools.',
    aliases: [{ text: 'RBE', caseSensitive: true }]
  },
  {
    id: 'disk-cache',
    term: '--disk_cache (Laptop SSD Toy Shelf)',
    emoji: '💾',
    metaphor: 'Persistent shelf on your own SSD',
    category: 'Cache',
    eli4: 'Even if you switch Git branches or run `bazel clean`, your own SSD shelf keeps every brick you built yesterday ready in 0.1 seconds!',
    inBazel: 'Local content-addressed Action Cache + CAS folder (`--disk_cache=~/.cache/bazel --disk_cache_gc_max_size=20G`).',
    aliases: ['--disk_cache']
  },
  {
    id: 'ccache',
    term: 'ccache (Old Make-Era Band-Aid)',
    emoji: '🩹',
    metaphor: 'Compiler-only helper from Make days',
    category: 'Cache',
    eli4: 'An old helper that only speeds up raw C/C++ compiles in Make—inside Bazel it pokes holes in your playpen (`~/.ccache`), double-hashes misses, and skips linking and tests.',
    inBazel: 'Avoid wrapping regular `cc_library` actions with `ccache`; use Bazel’s native Combined Cache instead (reserve `ccache` strictly for legacy `rules_foreign_cc`).',
    aliases: ['ccache']
  },
  {
    id: 'sstate',
    term: 'Yocto sstate (Big Image Shelf)',
    emoji: '📦',
    metaphor: 'Coarse recipe-level Linux packages',
    category: 'Cache',
    eli4: 'Great for cooking whole Linux OS rootfs pizzas, where changing a recipe re-cooks the whole coarse package—whereas Bazel caches every single tiny `.o` slice and test!',
    inBazel: 'Yocto Shared State cache: coarse BitBake task granularity (`do_compile`) vs Bazel per-file Action Cache + BwoB.',
    aliases: ['Yocto sstate', 'sstate']
  },

  // ── Hardware ──────────────────────────────────────────────────────────
  {
    id: 'toolchain',
    term: 'Toolchain (Matched Wrench Set)',
    emoji: '🔧',
    metaphor: 'Exact compiler + linker + sysroot',
    category: 'Hardware',
    eli4: 'A sealed suitcase holding the exact wrench, hammer, and ruler needed to build for either your laptop OR a real car chip—never borrowing random tools off the floor.',
    inBazel: 'Declarative `toolchain()` mapping an Execution Platform + Target Platform constraints to pinned compiler/linker binaries.',
    aliases: ['toolchains', 'toolchain']
  },
  {
    id: 'cfg-exec',
    term: 'cfg="exec" (Host-Side Tool Pass)',
    emoji: '💻',
    metaphor: 'Run the helper on MY laptop, not the car chip',
    category: 'Hardware',
    eli4: 'When building firmware for an ARM car chip, your Python code generator still needs to run on your x86 laptop/CI! `cfg="exec"` builds that tool for the host machine.',
    inBazel: 'Execution configuration transition on tool attributes so code generators run on the Execution Platform during cross-compilation.',
    aliases: ['cfg="exec"', "cfg='exec'"]
  },
  {
    id: 'transition',
    term: 'Split Transition (One Command, Many Cars)',
    emoji: '🚗',
    metaphor: 'Build 3 car trims in one shot',
    category: 'Hardware',
    eli4: 'Lets ONE build graph fork into multiple branches at once—like building ARM Powertrain + TriCore + Host Sim all in a single release bundle!',
    inBazel: '1:N configuration transition inside Starlark (`transition()`) flipping `--platforms` cleanly without restarting Bazel.',
    aliases: ['Split Transitions', 'Split Transition', 'transitions', 'transition']
  },
  {
    id: 'aegs',
    term: 'Automatic Execution Groups (AEGs)',
    emoji: '⚙️',
    metaphor: 'Auto-matched workbench per tool',
    category: 'Hardware',
    eli4: 'If one target needs Action A on a Linux C++ robot AND Action B on a special Hardware Signer robot, AEGs automatically put each action on its own matching workbench!',
    inBazel: 'Bazel default behavior assigning a separate execution platform per `toolchain` type passed on `ctx.actions.run()`.',
    aliases: ['Automatic Execution Groups', { text: 'AEGs', caseSensitive: true }, { text: 'AEG', caseSensitive: true }]
  },
  {
    id: 'exec-groups',
    term: 'exec_groups (Custom VIP Workbenches)',
    emoji: '🏗️',
    metaphor: 'Special heavy-RAM or HSM table',
    category: 'Hardware',
    eli4: 'Need ONE step to use 32GB of cloud RAM for heavy linking while other steps use normal small robots? Give that action its own named `exec_group`!',
    inBazel: 'Manual per-action execution group inside `rule(exec_groups = ...)` supporting multiple toolchains and per-action `exec_properties`.',
    aliases: ['exec_groups', 'exec_group']
  },
  {
    id: 'flexlm',
    term: 'FlexLM (Paid Keycard Gate)',
    emoji: '🗝️',
    metaphor: 'Keycard check for proprietary compilers',
    category: 'Hardware',
    eli4: 'Expensive car-chip compilers have to phone a license gatekeeper before compiling. Keep the sandbox locked everywhere, and give ONLY that compiler a scoped pool pass!',
    inBazel: 'Scoped `execution_requirements = {"requires-network": "1", "pool": "licensed_rbe"}` preserving repo-wide filesystem hermeticity.',
    aliases: ['FlexLM']
  },
  {
    id: 'constraint-value',
    term: 'constraint_value (Chip Property Sticker)',
    emoji: '📌',
    metaphor: 'CPU / OS / Variant badge',
    category: 'Hardware',
    eli4: 'Simple stickers like `cpu: arm_r52` or `os: none` stuck onto a `platform()` so Bazel automatically picks the right driver and compiler.',
    inBazel: 'Declarative platform building blocks replacing legacy `--cpu` and `--define` CLI flag soup.',
    aliases: ['constraint_value']
  },
  {
    id: 'can-fd',
    term: 'CAN-FD (Fast Engine Car Wire)',
    emoji: '⚡',
    metaphor: 'High-speed powertrain car bus',
    category: 'Hardware',
    eli4: 'The fast messenger wire inside a real car carrying vehicle sensor alerts (like Tire Pressure 26 PSI) and telemetry between external ECUs and our IVI Sensor HAL.',
    inBazel: 'Abstracted behind `//ivi/hal:sensor_bridge` with `select()` swapping laptop virtual sensors vs ARM64 hardware stubs.',
    aliases: ['CAN-FD']
  },
  {
    id: 'some-ip',
    term: 'SOME/IP (Camera & ADAS Ethernet)',
    emoji: '📷',
    metaphor: 'Ethernet language for smart cameras',
    category: 'Hardware',
    eli4: 'The Ethernet service protocol spoken by cameras, sensors, and cockpit domains so alerts and state reach the IVI ECU cleanly.',
    inBazel: 'Normalized sensor events enter `//ivi/hal:sensor_bridge` and flow to HMI components via `//ivi/ipc:event_bus`.',
    aliases: ['SOME/IP']
  },
  {
    id: 'secoc',
    term: 'SecOC (Secret Password Check)',
    emoji: '🛡️',
    metaphor: 'Car firewall checking MAC signatures',
    category: 'Hardware',
    eli4: 'A tiny cryptographic bouncer checking secret password tags on incoming CAN/Ethernet vehicle messages so spoofed alerts cannot reach `alert_daemon`!',
    inBazel: 'AUTOSAR Secure Onboard Communication firewall guarding sensor inputs before `alert_daemon` publishes HMI popups.',
    aliases: ['SecOC']
  },
  {
    id: 'sil',
    term: 'SIL (Virtual Car Simulator Test)',
    emoji: '🎮',
    metaphor: 'Pretend car running inside CI',
    category: 'Hardware',
    eli4: 'Testing the car brain in a virtual playroom on your laptop or cloud CI—super fast, 100% deterministic, and cached cleanly inside `bazel test`.',
    inBazel: 'Software-in-the-Loop closed-loop tests (`//sim/ivi:ivi_e2e_sil_test`) executed hermetically inside `bazel test //...`.',
    aliases: [{ text: 'SIL', caseSensitive: true }]
  },
  {
    id: 'hil',
    term: 'HIL (Real Track Hardware Bench)',
    emoji: '🏎️',
    metaphor: 'Real metal chips bolted to a rig',
    category: 'Hardware',
    eli4: 'Flashing real metal ECU boards wired to real motors on a physical test bench! Never trap scarce benches inside `bazel test`—hand them a sealed Bazel bundle instead.',
    inBazel: 'Hardware-in-the-Loop testing decoupled as signed provenance bundles (`hil_release_bundle`) queued by an external lab scheduler.',
    aliases: [{ text: 'HIL', caseSensitive: true }]
  },
  {
    id: 'elf',
    term: 'ELF (Compiled Machine Brain File)',
    emoji: '🤖',
    metaphor: 'Final machine-code car brain',
    category: 'Hardware',
    eli4: 'The finished machine-language program that actually runs inside a microcontroller—we compare Make vs Bazel ELF code sections (`.text`, `.rodata`) ignoring sticker dates!',
    inBazel: 'Executable and Linkable Format verified during Make-to-Bazel Shadow Parity with volatile DWARF/__DATE__ noise normalized out.',
    aliases: [{ text: 'ELF', caseSensitive: true }]
  },

  // ── Enterprise ────────────────────────────────────────────────────────
  {
    id: 'bep',
    term: 'BEP (Live Factory Telemetry Stream)',
    emoji: '📡',
    metaphor: 'Real-time scoreboard of every build',
    category: 'Enterprise',
    eli4: 'Every time any teammate or CI builds something, Bazel whispers a tidy diary of every timing, cache hit, and failed test to your company scoreboard.',
    inBazel: 'Build Event Protocol (`--bes_backend`) streaming structured protobuf telemetry for p95 latency, cache hits, and flake tracking.',
    aliases: ['Build Event Protocol', { text: 'BEP', caseSensitive: true }]
  },
  {
    id: 'bes',
    term: 'BES (Scoreboard Dashboard Server)',
    emoji: '📊',
    metaphor: 'Cloud dashboard receiving BEP',
    category: 'Enterprise',
    eli4: 'The big TV scoreboard on the factory wall that collects BEP messages so architects immediately spot slow builds or flaky tests across 100 repos.',
    inBazel: 'Build Event Service endpoint (`--bes_backend=grpcs://...`) storing logs, Invocation links, and CI analytics.',
    aliases: ['Build Event Service', { text: 'BES', caseSensitive: true }]
  },
  {
    id: 'lts',
    term: 'LTS (3-Year Rock-Steady Version)',
    emoji: '🏔️',
    metaphor: 'Long-term supported car-program release',
    category: 'Enterprise',
    eli4: 'Like buying a trusty family minivan that gets bug-fix checkups for 3 full years—perfect for shipping real vehicle programs with zero surprise breakage.',
    inBazel: 'Long Term Support release (Active ~12 mo + Maintenance ~24 mo) pinned in `.bazelversion`.',
    aliases: [{ text: 'LTS', caseSensitive: true }]
  },
  {
    id: 'rolling',
    term: 'Rolling Release (Canary Sneak-Peek)',
    emoji: '🐤',
    metaphor: 'Fresh bi-weekly preview in canary CI',
    category: 'Enterprise',
    eli4: 'Getting a tiny sneak peek at next year’s Bazel robot every two weeks in ONE harmless overnight test—so future upgrades never ambush you!',
    inBazel: 'Nightly non-blocking CI job running `USE_BAZEL_VERSION=rolling` to catch `--incompatible_*` breaks months before LTS release.',
    aliases: [{ text: 'Rolling', caseSensitive: true }]
  },
  {
    id: 'iso-26262',
    term: 'ISO 26262 (Car Safety Audit Rulebook)',
    emoji: '🚒',
    metaphor: 'Life-critical car software safety proof',
    category: 'Enterprise',
    eli4: 'Strict safety rules for cars so brake and steering software can prove years later EXACTLY which compiler, input file, and test passed before shipping.',
    inBazel: 'Automotive functional safety standard supported by pinned Bzlmod digests, BEP test logs, and normalized ELF parity.',
    aliases: ['ISO 26262']
  },
  {
    id: 'ivi',
    term: 'IVI (In-Vehicle Infotainment ECU)',
    emoji: '🚘',
    metaphor: 'Dashboard screen & smart car cockpit brain',
    category: 'Hardware',
    eli4: 'The computer powering your car’s dashboard screen, error popups, and touch controls—while background daemons listen to car sensors and execute your taps safely!',
    inBazel: 'Modeled end-to-end in `ivi-ecu-project/` with 2 HMI apps, 2 background daemons, sensor HAL, and 1 packed image target.',
    aliases: ['IVI ECU', { text: 'IVI', caseSensitive: true }]
  },
  {
    id: 'hmi',
    term: 'HMI (Human-Machine Interface)',
    emoji: '🖥️',
    metaphor: 'The screens & popups the driver sees and taps',
    category: 'Hardware',
    eli4: 'All the visual screens inside the car—like gauges (`cluster_ui`) and warning banners (`popup_overlay`)—that show alerts and send driver button taps back to daemons.',
    inBazel: 'Separate granular Bazel packages (`//ivi/hmi/cluster_ui`, `//ivi/hmi/popup_overlay`) isolated from raw hardware drivers.',
    aliases: [{ text: 'HMI', caseSensitive: true }]
  },
  {
    id: 'ipc',
    term: 'IPC (Inter-Process Communication)',
    emoji: '📬',
    metaphor: 'Walkie-talkie mailbox between apps',
    category: 'Hardware',
    eli4: 'Because HMI screens and background daemons run as separate programs, IPC lets `alert_daemon` send “Tire 26 PSI!” to `popup_overlay` without crashing if one app restarts.',
    inBazel: 'Shared event contract generated from `//idl:ivi_events.json` and carried over `//ivi/ipc:event_bus`.',
    aliases: [{ text: 'IPC', caseSensitive: true }]
  },
  {
    id: 'systemd',
    term: 'systemd Service Unit (.service)',
    emoji: '🎛️',
    metaphor: 'Startup card saying which background app starts when',
    category: 'Hardware',
    eli4: 'A small text card telling embedded Linux “start `alert_daemon`, start `action_daemon`, and auto-restart `popup_overlay` if it ever exits!”',
    inBazel: 'Packaged directly next to each binary under `/etc/systemd/system/*.service` inside `ivi_pkg_layer()`.',
    aliases: ['systemd', '.service']
  },
  {
    id: 'rootfs',
    term: 'rootfs / App Partition Image',
    emoji: '🧳',
    metaphor: 'One packed suitcase ready to flash onto the car',
    category: 'Hardware',
    eli4: 'Instead of copying 20 loose executables by hand, Yocto builds the base Linux OS and Bazel packs all HMI apps, daemons, units & configs into ONE sealed suitcase!',
    inBazel: 'Assembled deterministically by `//ivi/image:ivi_system_bundle` (`ivi_system_bundle.tar` + SHA-256 `manifest.json`).',
    aliases: ['rootfs', 'SquashFS', 'pkg_tar']
  },
  {
    id: 'sbom',
    term: 'SBOM (Toy Nutrition Label)',
    emoji: '🥫',
    metaphor: 'Exact ingredient list inside the firmware',
    category: 'Enterprise',
    eli4: 'A nutrition label stamped on your finished car brain listing every single library, version, and source file inside—generated automatically by a Bazel Aspect!',
    inBazel: 'Software Bill of Materials emitted across `//ivi/image:ivi_demo` via `ivi_sbom_aspect` without touching `BUILD.bazel`.',
    aliases: [{ text: 'SBOM', caseSensitive: true }]
  },
  {
    id: 'slsa',
    term: 'SLSA (Tamper-Proof Birth Certificate)',
    emoji: '🔏',
    metaphor: 'Signed proof of who built this binary',
    category: 'Enterprise',
    eli4: 'A wax seal proving your finished car software was truly baked by the trusted CI oven from exact Git commits—not tampered with on someone’s laptop.',
    inBazel: 'Supply-chain provenance attestations generated from CI BEP + immutable REAPI digests.',
    aliases: [{ text: 'SLSA', caseSensitive: true }]
  },
  {
    id: 'execution-requirements',
    term: 'execution_requirements (VIP Action Pass)',
    emoji: '🎟️',
    metaphor: 'Special pass for ONE action only',
    category: 'Enterprise',
    eli4: 'Lets you whisper special instructions on ONE single action (like “let ONLY this FlexLM compiler use pool X”) instead of loosening rules for the whole factory.',
    inBazel: 'Per-action dictionary on `ctx.actions.run` / `tags` controlling worker pools, network, memory, and sandbox rules safely.',
    aliases: ['execution_requirements']
  },
  {
    id: 'gcs',
    term: 'GCS (Google Cloud Storage Toy Vault)',
    emoji: '🪣',
    metaphor: 'Google’s giant cloud storage bucket',
    category: 'Cache',
    eli4: 'A giant locked toy warehouse on Google Cloud where Bazel can talk directly over HTTPS using `--google_default_credentials`—so small teams get a shared Magic Toy Shelf with zero extra servers!',
    inBazel: 'Used either directly as an HTTP cache (`https://storage.googleapis.com/<bucket>`) or as cold CAS backing behind `bazel-remote` / NativeLink on GKE.',
    aliases: ['Google Cloud Storage', { text: 'GCS', caseSensitive: true }]
  },
  {
    id: 's3',
    term: 'Amazon S3 (AWS Storage Vault)',
    emoji: '📦',
    metaphor: 'AWS cloud warehouse needing a translator',
    category: 'Cache',
    eli4: 'Amazon’s giant toy warehouse! Because S3 asks for special AWS SigV4 handshakes, we park a tiny translator (`bazel-remote` or NativeLink) in front so Bazel talks gRPC fast and S3 pays zero NAT fees over a VPC Endpoint.',
    inBazel: 'Cold CAS blob backing behind `bazel-remote` (`--s3.auth_method=iam_role`) or NativeLink on EKS/ECS, paired with a 14–30 day S3 Lifecycle TTL.',
    aliases: ['Amazon S3', { text: 'S3', caseSensitive: true }]
  },
  {
    id: 'gke',
    term: 'GKE (Google’s Robot Kitchen Manager)',
    emoji: '🚢',
    metaphor: 'Managed Kubernetes cluster on GCP',
    category: 'Enterprise',
    eli4: 'Google’s Kubernetes manager that keeps your RBE scheduler awake on steady computers while spinning up cheap Spot robot workers whenever 20 PRs land at once.',
    inBazel: 'Google Kubernetes Engine hosting `bazel-remote`, Buildbarn, NativeLink, or BuildBuddy BYOC with Workload Identity + Spot node pools.',
    aliases: [{ text: 'GKE', caseSensitive: true }]
  },
  {
    id: 'eks',
    term: 'EKS (AWS’s Robot Kitchen Manager)',
    emoji: '🛸',
    metaphor: 'Managed Kubernetes cluster on AWS',
    category: 'Enterprise',
    eli4: 'Amazon’s Kubernetes manager running your RBE brain and connecting seamlessly to S3 over an internal VPC highway using keyless IAM badges (IRSA / Pod Identity).',
    inBazel: 'Amazon Elastic Kubernetes Service hosting REAPI v2 servers + Karpenter Spot workers inside your private AWS VPC.',
    aliases: [{ text: 'EKS', caseSensitive: true }]
  },
  {
    id: 'karpenter',
    term: 'Karpenter (45-Second Spot Robot Spawner)',
    emoji: '⚡',
    metaphor: 'Just-in-time AWS EC2 auto-scaler',
    category: 'Enterprise',
    eli4: 'A speedy helper in AWS EKS: the instant a huge C++ build queue starts, Karpenter orders fresh Spot instances in ~45 seconds, then packs them away when idle so you pay $0 overnight!',
    inBazel: 'Kubernetes node autoscaler scheduling `c7a`/`c7i` Spot RBE workers with fast local NVMe scratch disks.',
    aliases: ['Karpenter']
  },
  {
    id: 'workload-identity',
    term: 'Workload Identity / IRSA (Keyless Robot Badge)',
    emoji: '🪪',
    metaphor: 'No taped password JSON keys',
    category: 'Enterprise',
    eli4: 'Instead of taping secret password files onto CI servers where they can leak, the cloud hands each robot a short-lived digital badge proving it belongs to the CI pod!',
    inBazel: 'GKE Workload Identity Federation & AWS EKS IRSA / Pod Identity granting least-privilege read/write access to GCS or S3 CAS buckets.',
    aliases: ['Workload Identity', { text: 'IRSA', caseSensitive: true }]
  },
  {
    id: 'reapi-servers',
    term: 'Buildbarn / NativeLink / BuildBuddy',
    emoji: '🏗️',
    metaphor: 'The engines behind --remote_executor',
    category: 'Enterprise',
    eli4: 'Open-source or managed robot managers that speak Bazel’s REAPI language—you can run Buildbarn (Go) or NativeLink (Rust) in your own cloud, or BuildBuddy/EngFlow BYOC with built-in UI!',
    inBazel: 'Standard REAPI v2 servers implementing Action Cache, CAS, and Remote Execution workers across GCP GKE and AWS EKS.',
    aliases: ['Buildbarn', 'NativeLink', 'BuildBuddy', 'EngFlow']
  },
  {
    id: 'bcr',
    term: 'Private BCR (Internal Toy Store Catalog)',
    emoji: '🏬',
    metaphor: 'Company-only registry mirror for modules',
    category: 'Enterprise',
    eli4: 'Like the official Lego catalog, EXCEPT inside your company firewall so teams share internal `rules_autosar` and `av_rules_ecu` modules without ever putting company secrets on the public internet!',
    inBazel: 'Private Bazel Central Registry added via `--registry=https://bcr.internal.corp/modules` before the public BCR.',
    aliases: ['Private BCR', { text: 'BCR', caseSensitive: true }]
  },
  {
    id: 'arxml',
    term: 'ARXML (AUTOSAR Car Blueprint XML)',
    emoji: '📐',
    metaphor: 'Big XML map of every ECU signal',
    category: 'Hardware',
    eli4: 'The official AUTOSAR architect drawing saying which car sensor talks to which ECU port and how many milliseconds fast it must answer.',
    inBazel: 'Compiled hermetically via custom `rule()` + `cfg="exec"` generators into C++ structs and RTE headers.',
    aliases: [{ text: 'ARXML', caseSensitive: true }]
  },
  {
    id: 'dbc',
    term: 'DBC (CAN Bus Dictionary)',
    emoji: '📖',
    metaphor: 'Secret decoder ring for CAN wires',
    category: 'Hardware',
    eli4: 'A dictionary translating raw 0s and 1s zipping down a car’s CAN wire into human numbers like “Tire Pressure = 26 PSI” or “Coolant = 112°C”.',
    inBazel: 'Turned into generated C++ encode/decode headers using `dbc_cc_library` rules and `AvSignalInfo` depsets.',
    aliases: [{ text: 'DBC', caseSensitive: true }]
  },
  {
    id: 'a2l',
    term: 'A2L (ECU Tuning Map)',
    emoji: '🎛️',
    metaphor: 'Treasure map of ECU variables in RAM',
    category: 'Hardware',
    eli4: 'Tells car-tuning engineers at the test track the EXACT memory address inside the chip to inspect steering gain or engine torque live while driving!',
    inBazel: 'Software components pass `.a2l` fragments via `postorder` `depset`s to an `a2l_address_patch` rule after ELF linking.',
    aliases: [{ text: 'A2L', caseSensitive: true }, '.a2l']
  },
  {
    id: 'asil',
    term: 'ASIL-D (Highest Car Safety Grade)',
    emoji: '🛟',
    metaphor: 'Strictest airplane-grade safety rules for brakes & steering',
    category: 'Enterprise',
    eli4: 'Automotive safety grades from QM up to ASIL-D (brakes, steering, AEB collision braking). Highest grade bans risky compiler shortcuts and forces 100% traceability!',
    inBazel: 'Enforced cleanly by Symbolic Macros (`av_safety_swc(asil="ASIL-D")`) locking copts, static checks, and mandatory SIL tags.',
    aliases: ['ASIL-D', 'ASIL-B', { text: 'ASIL', caseSensitive: true }]
  }
];

export const GLOSSARY_BY_ID: Record<string, GlossaryEntry> = Object.fromEntries(
  GLOSSARY_TERMS.map((entry) => [entry.id, entry])
);

export function getGlossaryTerm(id: string): GlossaryEntry | undefined {
  return GLOSSARY_BY_ID[id];
}
