<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  type InstallTab = 'bazelisk' | 'os-guides' | 'docker-source' | 'completion-ide';
  type BazeliskMode = 'laptop' | 'ci' | 'airgap';
  type OsKind = 'macos' | 'ubuntu' | 'windows' | 'suse-community';

  let tab = $state<InstallTab>('bazelisk');
  let bazeliskMode = $state<BazeliskMode>('laptop');
  let os = $state<OsKind>('macos');

  const OS_GUIDES: Record<
    OsKind,
    {
      title: string;
      badge: string;
      checklist: { item: string; why: string }[];
      cmds: string;
      gotchas: string[];
      embeddedNote: string;
    }
  > = {
    macos: {
      title: 'macOS (Apple Silicon & Intel) — /install/os-x',
      badge: 'Homebrew + Xcode CLT',
      checklist: [
        { item: 'Xcode CLT', why: 'clang, ld & ar' },
        { item: 'brew install bazelisk', why: 'Reads .bazelversion' },
        { item: 'BUILD.bazel naming', why: 'Avoids APFS build/ clash' }
      ],
      cmds: `xcode-select --install
brew install bazelisk
cd ivi-ecu-project && bazel --version`,
      gotchas: [
        'Use BUILD.bazel (never bare BUILD) because macOS APFS is case-insensitive and collides with build/ directories.',
        'Uninstall standalone brew bazel if installing bazelisk (both own /opt/homebrew/bin/bazel).'
      ],
      embeddedNote: 'macOS laptops hit local --disk_cache cleanly, while Linux CI populates the remote cache for Linux-hosted ARM cross-compiles.'
    },
    ubuntu: {
      title: 'Ubuntu / Debian Linux — /install/ubuntu',
      badge: 'Recommended CI Host',
      checklist: [
        { item: 'Bazelisk or APT repo', why: 'Pinned CLI binary' },
        { item: 'build-essential + python3', why: 'Host C++/Python tools' },
        { item: 'User Namespaces ON', why: 'Strict linux-sandbox' }
      ],
      cmds: `# Recommended: Bazelisk static binary
curl -Lo /usr/local/bin/bazel https://github.com/bazelbuild/bazelisk/releases/latest/download/bazelisk-linux-amd64
chmod +x /usr/local/bin/bazel

# Required for C/C++ builds on fresh Ubuntu CI agents:
sudo apt update && sudo apt install -y build-essential python3 zip unzip`,
      gotchas: [
        'Enable unprivileged user namespaces on Linux so linux-sandbox isolates every compile action strictly.',
        'APT also publishes side-by-side distro packages (bazel-8.x, bazel-9.x), though Bazelisk + .bazelversion stays cleaner.'
      ],
      embeddedNote: 'Ubuntu Linux x86_64 is the gold-standard Execution Platform for RBE pools and proprietary embedded compilers (Armclang / GHS / Tasking).'
    },
    windows: {
      title: 'Windows 10/11 — /install/windows',
      badge: 'MSYS2 + MSVC + Symlinks',
      checklist: [
        { item: 'Bazelisk (winget/scoop)', why: 'Version wrapper' },
        { item: 'VS C++ + BAZEL_VC', why: 'MSVC compiler path' },
        { item: 'MSYS2 + BAZEL_SH', why: 'bash.exe for sh_test' },
        { item: 'Dev Mode + Long Paths', why: 'Fast symlink runfiles' }
      ],
      cmds: `winget install Bazel.Bazelisk
$env:BAZEL_SH = "C:\\msys64\\usr\\bin\\bash.exe"
$env:BAZEL_VC = "C:\\Program Files\\Microsoft Visual Studio\\2022\\BuildTools\\VC"
# Enable Developer Mode (symlinks) + Win32 Long Paths + exclude _bazel_* in Defender!`,
      gotchas: [
        'Without Developer Mode, Bazel copies files instead of symlinking runfiles — severely slowing builds.',
        'Keep --output_user_root=C:/b short on Windows to avoid MAX_PATH (260 char) failures in deep C++ trees.'
      ],
      embeddedNote: 'For automotive teams on Windows laptops, run Linux devcontainers (WSL2 / Docker) so Action Digests match Linux CI remote cache!'
    },
    'suse-community': {
      title: 'mise, openSUSE & Community Packages — /install/mise · /install/suse',
      badge: 'mise · openSUSE · Arch · Nix',
      checklist: [
        { item: 'mise use -g bazelisk', why: 'Polyglot tool pin' },
        { item: 'zypper install bazel', why: 'openSUSE Leap/Tumbleweed' },
        { item: 'Fedora / Arch / Nix / FreeBSD', why: 'Community + arm64/riscv64' }
      ],
      cmds: `# Option 1: mise polyglot version manager (/install/mise)
mise use -g bazelisk

# Option 2: openSUSE Tumbleweed / Leap (/install/suse)
sudo zypper install bazel`,
      gotchas: [
        'mise automatically installs Bazelisk AND honors your repo’s .bazelversion alongside Node/Python/Go.',
        'Community packages (Arch/Fedora/FreeBSD/Nix) can lag official LTS patches — prefer Bazelisk.'
      ],
      embeddedNote: 'On ARM64 Linux servers (Graviton) or custom architectures (ppc64le/s390x/riscv64), bootstrap from bazel-<ver>-dist.zip if prebuilt binaries are absent.'
    }
  };

  const BAZELISK_CMDS: Record<BazeliskMode, string> = {
    laptop: `# Developer Laptop: commit .bazelversion once -> zero "wrong bazel" bugs!
$ cat .bazelversion
9.3.3
$ bazelisk --strict test //...    # Preview upcoming Major LTS flags early
$ bazelisk --migrate test //...   # Bisect failing --incompatible_* flags`,
    ci: `# Cloud CI: test canary Bazel builds without changing .bazelversion
$ USE_BAZEL_VERSION=rolling bazel test //...     # Latest bi-weekly HEAD
$ USE_BAZEL_VERSION=last_green bazel test //...  # Most recent passing CI commit`,
    airgap: `# Air-Gapped Enterprise: fetch Bazel strictly from internal Artifactory mirror
export BAZELISK_BASE_URL="https://artifactory.corp.internal/bazel-releases"
$ bazel test //...   # Zero public GitHub internet access required!`
  };

  const CODE_DOCKER_SOURCE = `# Docker CI (/install/docker-container): mount persistent cache outside container!
docker run --rm -v "$PWD:/src/ws" -v "/tmp/bazel_cache:/cache" -w /src/ws \\
  gcr.io/bazel-public/bazel:latest --output_user_root=/cache test //...

# Bootstrap From Source (/install/compile-source): zero-Bazel air-gapped build
unzip bazel-9.3.3-dist.zip && env EXTRA_BAZEL_ARGS="--tool_java_runtime_version=local_jdk" bash ./compile.sh`;

  const CODE_COMPLETION_IDE = `# 1. Bash / Zsh Tab Completion (/install/completion): auto-completes //ivi/daemons/...
source /etc/bash_completion.d/bazel   # Zsh: add _bazel script to fpath + compinit

# 2. VS Code / CLion + clangd (/install/ide): resolves generated headers like idl/ivi_events.h
$ bazel run @hedron_compile_commands//:refresh_all

# 3. Continuous Watch Mode (ibazel): auto-rebuilds & retests on every file save!
$ ibazel test //ivi/daemons/alert_daemon:alert_daemon_test`;

  const activeOs = $derived(OS_GUIDES[os]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'bazelisk' ? 'default' : 'outline'} onclick={() => (tab = 'bazelisk')}>
        1. Bazelisk &amp; Mirrors
      </Button>
      <Button type="button" size="sm" variant={tab === 'os-guides' ? 'default' : 'outline'} onclick={() => (tab = 'os-guides')}>
        2. OS Guides (macOS · Linux · Win · mise)
      </Button>
      <Button type="button" size="sm" variant={tab === 'docker-source' ? 'default' : 'outline'} onclick={() => (tab = 'docker-source')}>
        3. Docker CI &amp; Source Bootstrap
      </Button>
      <Button type="button" size="sm" variant={tab === 'completion-ide' ? 'default' : 'outline'} onclick={() => (tab = 'completion-ide')}>
        4. Completion, IDEs &amp; ibazel
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
      100% of bazel.build/install/*
    </Badge>
  </div>

  {#if tab === 'bazelisk'}
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="xs" variant={bazeliskMode === 'laptop' ? 'default' : 'outline'} onclick={() => (bazeliskMode = 'laptop')}>Developer Laptop</Button>
      <Button type="button" size="xs" variant={bazeliskMode === 'ci' ? 'default' : 'outline'} onclick={() => (bazeliskMode = 'ci')}>Cloud Canary CI</Button>
      <Button type="button" size="xs" variant={bazeliskMode === 'airgap' ? 'default' : 'outline'} onclick={() => (bazeliskMode = 'airgap')}>Air-Gapped Artifactory Mirror</Button>
    </div>

    <svg viewBox="0 0 920 124" class="block h-auto w-full select-none" role="img" aria-label="Bazelisk version resolution flow">
      <rect x="8" y="16" width="198" height="88" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.8" />
      <text x="107" y="42" text-anchor="middle" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">1. INVOKE bazel</text>
      <text x="107" y="64" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">
        {bazeliskMode === 'laptop' ? 'Dev runs bazel test' : bazeliskMode === 'ci' ? 'CI Canary Runner' : 'Air-Gapped Runner'}
      </text>
      <text x="107" y="84" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Launcher = Bazelisk wrapper</text>

      <line x1="206" y1="60" x2="236" y2="60" stroke="#4c9aff" stroke-width="2" />
      <polygon points="236,60 228,56 228,64" fill="#4c9aff" />

      <rect x="238" y="16" width="212" height="88" rx="7" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="1.8" />
      <text x="344" y="42" text-anchor="middle" fill="#e3b341" font-size="11.5" font-family="monospace" font-weight="700">2. READ VERSION PIN</text>
      <text x="344" y="64" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">
        {bazeliskMode === 'ci' ? 'USE_BAZEL_VERSION=rolling' : '.bazelversion → 9.3.3'}
      </text>
      <text x="344" y="84" text-anchor="middle" fill="#cbd5e1" font-size="10.5">
        {bazeliskMode === 'ci' ? 'Overrides pin for nightly canary' : 'Committed in Git root'}
      </text>

      <line x1="450" y1="60" x2="480" y2="60" stroke="#4c9aff" stroke-width="2" />
      <polygon points="480,60 472,56 472,64" fill="#4c9aff" />

      <rect x="482" y="16" width="212" height="88" rx="7" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.8" />
      <text x="588" y="42" text-anchor="middle" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">3. FETCH OR CACHE HIT</text>
      <text x="588" y="64" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">
        {bazeliskMode === 'airgap' ? 'BAZELISK_BASE_URL' : '~/.cache/bazelisk/'}
      </text>
      <text x="588" y="84" text-anchor="middle" fill="#cbd5e1" font-size="10.5">
        {bazeliskMode === 'airgap' ? 'Internal Artifactory (0 GitHub)' : 'Downloads once, cached forever'}
      </text>

      <line x1="694" y1="60" x2="724" y2="60" stroke="#3fb950" stroke-width="2" />
      <polygon points="724,60 716,56 716,64" fill="#3fb950" />

      <rect x="726" y="16" width="186" height="88" rx="7" fill="rgba(63,185,80,0.18)" stroke="#3fb950" stroke-width="1.8" />
      <text x="819" y="42" text-anchor="middle" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">4. EXACT EXEC</text>
      <text x="819" y="64" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">100% Identical</text>
      <text x="819" y="84" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Zero version drift!</text>
    </svg>

    <CodeBlock variant="good" filename="Bazelisk Commands (/install/bazelisk)" code={BAZELISK_CMDS[bazeliskMode]} />

  {:else if tab === 'os-guides'}
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={os === 'macos' ? 'default' : 'outline'} onclick={() => (os = 'macos')}>macOS (/install/os-x)</Button>
      <Button type="button" size="sm" variant={os === 'ubuntu' ? 'default' : 'outline'} onclick={() => (os = 'ubuntu')}>Ubuntu / Linux (/install/ubuntu)</Button>
      <Button type="button" size="sm" variant={os === 'windows' ? 'default' : 'outline'} onclick={() => (os = 'windows')}>Windows (/install/windows)</Button>
      <Button type="button" size="sm" variant={os === 'suse-community' ? 'default' : 'outline'} onclick={() => (os = 'suse-community')}>mise · openSUSE · Community</Button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2">
      <strong class="text-[14px]">{activeOs.title}</strong>
      <Badge variant="outline" class="font-mono text-[10.5px]">{activeOs.badge}</Badge>
    </div>

    <!-- Visual Prerequisite Strip -->
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {#each activeOs.checklist as c, i (c.item)}
        <div class="rounded border border-border bg-card px-3 py-2">
          <div class="font-mono text-[11px] font-bold text-[#3fb950]">✓ {i + 1}. {c.item}</div>
          <div class="text-[12px] text-muted-foreground"><GlossaryText text={c.why} /></div>
        </div>
      {/each}
    </div>

    <CodeBlock variant="good" filename="Setup Commands" code={activeOs.cmds} />

    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
      <div class="rounded border border-l-[3px] border-border border-l-[#e3b341] bg-card p-3">
        <div class="mb-1 font-mono text-[10.5px] uppercase text-[#e3b341]">OS-Specific Gotchas</div>
        <ul class="m-0 list-disc pl-[18px] text-[12.5px] text-muted-foreground [&>li]:mb-1">
          {#each activeOs.gotchas as g (g)}<li><GlossaryText text={g} /></li>{/each}
        </ul>
      </div>
      <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card p-3">
        <div class="mb-1 font-mono text-[10.5px] uppercase text-[#3fb950]">CI/CD &amp; Embedded Architect Note</div>
        <p class="m-0 text-[12.5px] text-muted-foreground"><GlossaryText text={activeOs.embeddedNote} /></p>
      </div>
    </div>

  {:else if tab === 'docker-source'}
    <!-- Two-Lane Visual Diagram: Docker CI vs Air-Gapped Source Bootstrap -->
    <svg viewBox="0 0 920 176" class="block h-auto w-full select-none" role="img" aria-label="Docker CI container vs air-gapped source bootstrap">
      <!-- Lane 1: Docker CI -->
      <text x="12" y="20" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">A. HERMETIC DOCKER CI (/install/docker-container) — Persistent Cache Volume Prevents Re-Downloading</text>
      <rect x="12" y="30" width="230" height="52" rx="6" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="127" y="53" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">Host Git Repo ($PWD)</text>
      <text x="127" y="71" text-anchor="middle" fill="#cbd5e1" font-size="10.5">-v $PWD:/src/ws</text>

      <line x1="242" y1="56" x2="296" y2="56" stroke="#4c9aff" stroke-width="2" />
      <polygon points="296,56 288,52 288,60" fill="#4c9aff" />

      <rect x="298" y="30" width="300" height="52" rx="6" fill="rgba(63,185,80,0.16)" stroke="#3fb950" stroke-width="1.6" />
      <text x="448" y="53" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">gcr.io/bazel-public/bazel</text>
      <text x="448" y="71" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Runs hermetic bazel test //...</text>

      <line x1="598" y1="56" x2="652" y2="56" stroke="#3fb950" stroke-width="2" />
      <polygon points="652,56 644,52 644,60" fill="#3fb950" />

      <rect x="654" y="30" width="254" height="52" rx="6" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="1.6" />
      <text x="781" y="53" text-anchor="middle" fill="#e3b341" font-size="12" font-family="monospace" font-weight="700">--output_user_root=/cache</text>
      <text x="781" y="71" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Survives container teardown!</text>

      <!-- Lane 2: Source Bootstrap -->
      <text x="12" y="106" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">B. BOOTSTRAP FROM SOURCE (/install/compile-source) — Air-Gapped Safety Qualification or ARM64/RISC-V</text>
      <rect x="12" y="116" width="230" height="50" rx="6" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.6" />
      <text x="127" y="139" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">bazel-9.3.3-dist.zip</text>
      <text x="127" y="156" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Official self-contained archive</text>

      <line x1="242" y1="141" x2="296" y2="141" stroke="#b392f0" stroke-width="2" />
      <polygon points="296,141 288,137 288,145" fill="#b392f0" />

      <rect x="298" y="116" width="300" height="50" rx="6" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.6" />
      <text x="448" y="139" text-anchor="middle" fill="#c4b5fd" font-size="12" font-family="monospace" font-weight="700">bash ./compile.sh</text>
      <text x="448" y="156" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Uses local_jdk + C++ compiler (0 Bazel needed)</text>

      <line x1="598" y1="141" x2="652" y2="141" stroke="#3fb950" stroke-width="2" />
      <polygon points="652,141 644,137 644,145" fill="#3fb950" />

      <rect x="654" y="116" width="254" height="50" rx="6" fill="rgba(63,185,80,0.18)" stroke="#3fb950" stroke-width="1.6" />
      <text x="781" y="139" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">output/bazel Binary</text>
      <text x="781" y="156" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Audited, reproducible binary</text>
    </svg>

    <CodeBlock variant="good" filename="Docker CI + Air-Gapped Source Bootstrap" code={CODE_DOCKER_SOURCE} />

  {:else}
    <!-- Visual IDE Sync + ibazel Loop SVG -->
    <svg viewBox="0 0 920 144" class="block h-auto w-full select-none" role="img" aria-label="IDE clangd sync and ibazel continuous watch loop">
      <rect x="12" y="20" width="248" height="96" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="136" y="45" text-anchor="middle" fill="#7cc0ff" font-size="12" font-family="monospace" font-weight="700">IDE / EDITOR</text>
      <text x="136" y="67" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">VS Code / CLion / IntelliJ</text>
      <text x="136" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Jump-to-def on generated .h</text>
      <text x="136" y="105" text-anchor="middle" fill="#94a3b8" font-size="10">(Xcode / Vim / Emacs / BSP)</text>

      <line x1="260" y1="68" x2="328" y2="68" stroke="#4c9aff" stroke-width="2" />
      <polygon points="328,68 320,64 320,72" fill="#4c9aff" />
      <polygon points="260,68 268,64 268,72" fill="#4c9aff" />

      <rect x="330" y="20" width="256" height="96" rx="7" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.6" />
      <text x="458" y="45" text-anchor="middle" fill="#c4b5fd" font-size="12" font-family="monospace" font-weight="700">compile_commands.json</text>
      <text x="458" y="67" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">clangd Language Server</text>
      <text x="458" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Reads exact Bazel flags &amp; select()</text>
      <text x="458" y="105" text-anchor="middle" fill="#94a3b8" font-size="10">+ Bash/Zsh tab completion</text>

      <line x1="586" y1="68" x2="646" y2="68" stroke="#3fb950" stroke-width="2" />
      <polygon points="646,68 638,64 638,72" fill="#3fb950" />

      <rect x="648" y="20" width="260" height="96" rx="7" fill="rgba(63,185,80,0.18)" stroke="#3fb950" stroke-width="1.8" />
      <text x="778" y="45" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">ibazel WATCH LOOP</text>
      <text x="778" y="67" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">Save File → Auto-Test</text>
      <text x="778" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Instant Skyframe incremental loop</text>
      <text x="778" y="105" text-anchor="middle" fill="#94a3b8" font-size="10">0 manual command re-typing</text>
    </svg>

    <CodeBlock variant="good" filename="Completion (/install/completion), IDE Sync (/install/ide) & ibazel" code={CODE_COMPLETION_IDE} />
  {/if}
</div>
