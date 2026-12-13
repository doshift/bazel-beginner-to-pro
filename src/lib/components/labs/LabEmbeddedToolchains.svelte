<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { activateOnKey } from '#lib/a11y';
  import { LICENSED_WORKER_PLATFORM } from '#lib/data/patterns';

  type Mode = 'good' | 'bad';
  type GoodNodeId = 'codegen' | 'compiler' | 'flexlm' | 'ecu_adas' | 'ecu_powertrain' | 'sil_sim';

  let mode = $state<Mode>('good');
  let selectedId = $state<GoodNodeId>('compiler');

  const NODE_DETAILS: Record<
    GoodNodeId,
    { title: string; badge: string; why: string; filename: string; code: string }
  > = {
    codegen: {
      title: '1. Host Codegen (cfg = "exec")',
      badge: 'Execution platform',
      why: 'Build the routing generator for the machine that runs the action. In the bundled project this is the local machine; a remote build may use a different worker.',
      filename: 'bzl/routing_codegen.bzl',
      code: `_generator = attr.label(
    default = Label("//tools/codegen:gen_routing"),
    executable = True,
    cfg = "exec",
)`
    },
    compiler: {
      title: '2. Proprietary Compiler Sandbox (FS Isolation ON)',
      badge: 'Hermetic Compile Action',
      why: 'Keep filesystem sandboxing ON globally so undeclared headers fail immediately. Scope network + pool access ONLY to the compiler action that actually calls FlexLM.',
      filename: 'platforms/BUILD.bazel (illustrative execution platform)',
      code: LICENSED_WORKER_PLATFORM
    },
    flexlm: {
      title: '3. Local FlexLM License Proxy Pool',
      badge: 'Scoped RBE Pool',
      why: 'Dedicated RBE workers sit next to a local FlexLM proxy cache, preventing license-seat starvation during parallel 100-core CI builds without opening raw internet access.',
      filename: '.bazelrc (CI RBE Pool)',
      code: `# Example endpoint; provision and authenticate workers separately.
build:ci --remote_executor=grpcs://rbe.corp.internal
# Register the licensed execution platform; constrain the compiler toolchain to it.`
    },
    ecu_adas: {
      title: 'Target A: IVI Cockpit SoC (ARM64)',
      badge: 'Bundled ARM64 variant: host demo',
      why: 'The project inherits the host CPU and adds its own IVI constraint. select() picks hw_can_sensor_stub.cc. A production ARM64 build would also add a cross-compiler, Wayland/Qt SDK and display board support.',
      filename: 'platforms/BUILD.bazel',
      code: `platform(
    name = "ivi_arm64_sim",
    parents = ["@platforms//host"],
    constraint_values = [":target_ivi_arm64"],
)`
    },
    ecu_powertrain: {
      title: 'Target B: Companion Instrument MCU (TriCore)',
      badge: 'Target Platform · 1:N Split',
      why: 'In a production design, a split transition builds both the ARM64 IVI partition and companion MCU safety monitor in one Bazel invocation.',
      filename: 'bzl/multi_ecu_bundle.bzl (illustrative transition)',
      code: `def _split_ecu(settings, attr):
    return {
        "ivi_arm64": {"//command_line_option:platforms": "//platforms:ivi_arm64"},
        "mcu_tc3":   {"//command_line_option:platforms": "//platforms:mcu_tricore"},
    }`
    },
    sil_sim: {
      title: 'Target C: Host Linux SIL Simulator',
      badge: 'Fast bazel test //...',
      why: 'Swaps hardware CAN sensor registers for VirtualLaptopSensorSim via select() so HMI & daemon teams run closed-loop 26 PSI alert + tap tests in 0.2s.',
      filename: 'ivi/hal/BUILD.bazel',
      code: `cc_library(
    name = "sensor_bridge",
    srcs = select({
        "//platforms:is_ivi_arm64": ["hw_can_sensor_stub.cc"],
        "//conditions:default": ["virtual_sensors.cc"],
    }),
)`
    }
  };

  const active = $derived(NODE_DETAILS[selectedId]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <p class="mb-3 text-sm">This is a proposed fleet architecture, not a running hardware lab. The supplied IVI project demonstrates sensor driver selection locally; licensed workers, cross-compilers and physical benches are separate infrastructure.</p>
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" onclick={() => (mode = 'good')} size="sm" variant="outline" class={mode === 'good' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300' : ''}>
        ✓ Good Pattern: Platforms + cfg="exec" + Scoped License Pool
      </Button>
      <Button type="button" onclick={() => (mode = 'bad')} size="sm" variant="outline" class={mode === 'bad' ? 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300' : ''}>
        ✕ Anti-Pattern: --spawn_strategy=local + Flag Soup
      </Button>
    </div>
    <Badge variant="outline" class="font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
      {mode === 'good' ? 'Click any box to inspect code' : '3 Failure Modes'}
    </Badge>
  </div>

  {#if mode === 'good'}
    <!-- Two Clean Swimlanes: Execution Platform (Top) -> Target ECU Platforms (Bottom) -->
    <svg viewBox="0 0 920 278" class="block h-auto w-full select-none" role="img" aria-label="Good embedded cross-compilation and FlexLM license sandbox architecture">
      <!-- Top Lane: Execution Platform -->
      <rect x="10" y="10" width="900" height="114" rx="8" fill="rgba(179,146,240,0.08)" stroke="#6d5699" stroke-width="1.5" stroke-dasharray="5 3" />
      <text x="24" y="30" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">EXECUTION PLATFORM (linux_x86_64 CI / RBE Host) — Build Tools &amp; Licensed Compilers Run Here</text>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Host Codegen cfg=exec" onclick={() => (selectedId = 'codegen')} onkeydown={activateOnKey(() => (selectedId = 'codegen'))}>
        <rect x="26" y="44" width="248" height="66" rx="6" fill="rgba(179,146,240,0.18)" stroke={selectedId === 'codegen' ? '#ffffff' : '#b392f0'} stroke-width={selectedId === 'codegen' ? '2.5' : '1.6'} />
        <text x="150" y="68" text-anchor="middle" fill="#c4b5fd" font-size="12" font-family="monospace" font-weight="700">1. Codegen (cfg="exec")</text>
        <text x="150" y="88" text-anchor="middle" fill="#e2e8f0" font-size="11">ivi_events.json → ivi_events.h</text>
      </g>

      <line x1="274" y1="77" x2="322" y2="77" stroke="#c4b5fd" stroke-width="2" />
      <polygon points="322,77 314,73 314,81" fill="#c4b5fd" />

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Compiler Sandbox with FS ON" onclick={() => (selectedId = 'compiler')} onkeydown={activateOnKey(() => (selectedId = 'compiler'))}>
        <rect x="324" y="44" width="276" height="66" rx="6" fill="rgba(63,185,80,0.18)" stroke={selectedId === 'compiler' ? '#ffffff' : '#3fb950'} stroke-width={selectedId === 'compiler' ? '2.5' : '1.6'} />
        <text x="462" y="68" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">2. Compiler Sandbox (FS ON)</text>
        <text x="462" y="88" text-anchor="middle" fill="#e2e8f0" font-size="11">exec_properties → licensed worker pool</text>
      </g>

      <line x1="600" y1="77" x2="648" y2="77" stroke="#e3b341" stroke-width="2" stroke-dasharray="4 3" />
      <polygon points="648,77 640,73 640,81" fill="#e3b341" />

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Scoped FlexLM RBE Proxy Pool" onclick={() => (selectedId = 'flexlm')} onkeydown={activateOnKey(() => (selectedId = 'flexlm'))}>
        <rect x="650" y="44" width="244" height="66" rx="6" fill="rgba(227,179,65,0.18)" stroke={selectedId === 'flexlm' ? '#ffffff' : '#e3b341'} stroke-width={selectedId === 'flexlm' ? '2.5' : '1.6'} />
        <text x="772" y="68" text-anchor="middle" fill="#e3b341" font-size="12" font-family="monospace" font-weight="700">3. Scoped FlexLM Pool</text>
        <text x="772" y="88" text-anchor="middle" fill="#e2e8f0" font-size="11">Limit concurrent jobs to licensed seats</text>
      </g>

      <!-- Arrows Down From Compiler -> 3 Target Platforms -->
      <line x1="410" y1="110" x2="155" y2="180" stroke="#4c9aff" stroke-width="2" />
      <polygon points="155,180 164,179 159,172" fill="#4c9aff" />
      <line x1="462" y1="110" x2="462" y2="180" stroke="#4c9aff" stroke-width="2" />
      <polygon points="462,180 458,172 466,172" fill="#4c9aff" />
      <line x1="514" y1="110" x2="765" y2="180" stroke="#3fb950" stroke-width="2" />
      <polygon points="765,180 760,172 756,179" fill="#3fb950" />

      <!-- Bottom Lane: Target Platforms -->
      <rect x="10" y="146" width="900" height="122" rx="8" fill="rgba(76,154,255,0.08)" stroke="#315282" stroke-width="1.5" stroke-dasharray="5 3" />
      <text x="24" y="166" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">TARGET ECU PLATFORMS (1:N Split Transition Builds All Variants in One Graph)</text>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Target IVI ARM64 SoC" onclick={() => (selectedId = 'ecu_adas')} onkeydown={activateOnKey(() => (selectedId = 'ecu_adas'))}>
        <rect x="26" y="182" width="268" height="72" rx="6" fill="rgba(76,154,255,0.18)" stroke={selectedId === 'ecu_adas' ? '#ffffff' : '#4c9aff'} stroke-width={selectedId === 'ecu_adas' ? '2.5' : '1.6'} />
        <text x="160" y="208" text-anchor="middle" fill="#7cc0ff" font-size="12.5" font-family="monospace" font-weight="700">ivi_arm64_sim (IVI SoC demo)</text>
        <text x="160" y="229" text-anchor="middle" fill="#e2e8f0" font-size="11.5">select() → hw_can_sensor_stub.cc</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Target Powertrain TriCore" onclick={() => (selectedId = 'ecu_powertrain')} onkeydown={activateOnKey(() => (selectedId = 'ecu_powertrain'))}>
        <rect x="326" y="182" width="268" height="72" rx="6" fill="rgba(76,154,255,0.18)" stroke={selectedId === 'ecu_powertrain' ? '#ffffff' : '#4c9aff'} stroke-width={selectedId === 'ecu_powertrain' ? '2.5' : '1.6'} />
        <text x="460" y="208" text-anchor="middle" fill="#7cc0ff" font-size="12.5" font-family="monospace" font-weight="700">pt_tricore (Powertrain)</text>
        <text x="460" y="229" text-anchor="middle" fill="#e2e8f0" font-size="11.5">select() → can_driver_tc39.c</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Host Linux SIL Simulator" onclick={() => (selectedId = 'sil_sim')} onkeydown={activateOnKey(() => (selectedId = 'sil_sim'))}>
        <rect x="626" y="182" width="268" height="72" rx="6" fill="rgba(63,185,80,0.18)" stroke={selectedId === 'sil_sim' ? '#ffffff' : '#3fb950'} stroke-width={selectedId === 'sil_sim' ? '2.5' : '1.6'} />
        <text x="760" y="208" text-anchor="middle" fill="#3fb950" font-size="12.5" font-family="monospace" font-weight="700">host_sim (SIL Suite)</text>
        <text x="760" y="229" text-anchor="middle" fill="#e2e8f0" font-size="11.5">select() → virtual_sensors.cc</text>
      </g>
    </svg>

    <div class="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
      <div class="rounded border border-l-[3px] border-border border-l-primary bg-card p-3.5">
        <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <strong class="text-[14px]">{active.title}</strong>
          <Badge variant="outline" class="font-mono text-[10.5px]">{active.badge}</Badge>
        </div>
        <p class="m-0 text-[13px] text-muted-foreground leading-relaxed"><GlossaryText text={active.why} /></p>
      </div>
      <CodeBlock variant="good" filename={active.filename} code={active.code} />
    </div>
  {:else}
    <!-- Anti-Pattern Visual Failure Chain -->
    <svg viewBox="0 0 920 190" class="block h-auto w-full select-none" role="img" aria-label="Anti-pattern broken embedded flags and disabled sandbox">
      <rect x="10" y="12" width="900" height="166" rx="8" fill="rgba(248,81,73,0.08)" stroke="#f85149" stroke-width="1.6" />
      <text x="26" y="36" fill="#f85149" font-size="12" font-family="monospace" font-weight="700">✕ ANTI-PATTERN: --spawn_strategy=local + --cpu / --copt / --define FLAG SOUP</text>

      <rect x="26" y="54" width="272" height="106" rx="6" fill="rgba(248,81,73,0.16)" stroke="#f85149" stroke-width="1.5" />
      <text x="162" y="80" text-anchor="middle" fill="#f85149" font-size="12.5" font-family="monospace" font-weight="700">1. Global Sandbox OFF</text>
      <text x="162" y="104" text-anchor="middle" fill="#e2e8f0" font-size="11.5">Undeclared headers pass</text>
      <text x="162" y="122" text-anchor="middle" fill="#e2e8f0" font-size="11.5">on laptops &amp; fail in CI!</text>
      <text x="162" y="144" text-anchor="middle" fill="#fca5a5" font-size="10.5">Concurrent actions corrupt workspace</text>

      <rect x="324" y="54" width="272" height="106" rx="6" fill="rgba(248,81,73,0.16)" stroke="#f85149" stroke-width="1.5" />
      <text x="460" y="80" text-anchor="middle" fill="#f85149" font-size="12.5" font-family="monospace" font-weight="700">2. --copt Leaks to Host</text>
      <text x="460" y="104" text-anchor="middle" fill="#e2e8f0" font-size="11.5">-mcpu=cortex-r52 leaks into</text>
      <text x="460" y="122" text-anchor="middle" fill="#e2e8f0" font-size="11.5">host codegen tools → crash!</text>
      <text x="460" y="144" text-anchor="middle" fill="#fca5a5" font-size="10.5">Zero exec vs target separation</text>

      <rect x="622" y="54" width="272" height="106" rx="6" fill="rgba(248,81,73,0.16)" stroke="#f85149" stroke-width="1.5" />
      <text x="758" y="80" text-anchor="middle" fill="#f85149" font-size="12.5" font-family="monospace" font-weight="700">3. Analysis Cache Thrash</text>
      <text x="758" y="104" text-anchor="middle" fill="#e2e8f0" font-size="11.5">Every --define=VAR change</text>
      <text x="758" y="122" text-anchor="middle" fill="#e2e8f0" font-size="11.5">wipes Skyframe Analysis RAM</text>
      <text x="758" y="144" text-anchor="middle" fill="#fca5a5" font-size="10.5">Cannot build multi-ECU bundles</text>
    </svg>
  {/if}
</div>
