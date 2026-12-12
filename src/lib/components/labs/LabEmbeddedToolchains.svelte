<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  let mode = $state<'good' | 'bad'>('good');
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5">
      <Button type="button" onclick={() => (mode = 'good')} size="sm" variant="outline" class={mode === 'good' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : ''}>
        ✓ Good Pattern: Platforms + cfg="exec" + Scoped License Pool
      </Button>
      <Button type="button" onclick={() => (mode = 'bad')} size="sm" variant="outline" class={mode === 'bad' ? 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300 dark:border-red-500/50 dark:bg-red-500/15 dark:hover:bg-red-500/25' : ''}>
        ✕ Anti-Pattern: --spawn_strategy=local + Flag Soup
      </Button>
    </div>
  </div>

  {#if mode === 'good'}
    <svg viewBox="0 0 860 310" class="block h-auto w-full select-none" role="img" aria-label="Good Embedded Toolchain Architecture">
      <!-- Host Exec Lane -->
      <rect x="20" y="20" width="820" height="118" rx="7" fill="rgba(179,146,240,0.08)" stroke="#b392f0" stroke-dasharray="5 3" />
      <text x="34" y="42" fill="#b392f0" font-size="11" font-family="monospace">EXECUTION PLATFORM (linux_x86_64 CI / RBE Worker) — Tools run here via cfg="exec"</text>

      <rect x="40" y="58" width="215" height="64" rx="6" fill="#21262f" stroke="#b392f0" stroke-width="2" />
      <text x="147" y="84" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">ARXML / Simulink Codegen</text>
      <text x="147" y="104" fill="#b392f0" font-size="10" font-family="monospace" text-anchor="middle">declare_directory (TreeArtifact)</text>

      <rect x="315" y="58" width="230" height="64" rx="6" fill="rgba(63,185,80,0.12)" stroke="#3fb950" stroke-width="2" />
      <text x="430" y="84" fill="#3fb950" font-size="12" font-weight="600" text-anchor="middle">Proprietary Compiler Sandbox</text>
      <text x="430" y="104" fill="#cbd5e1" font-size="10" text-anchor="middle">FS Sandbox ON · requires-network=1</text>

      <rect x="605" y="58" width="215" height="64" rx="6" fill="#21262f" stroke="#e3b341" stroke-width="2" />
      <text x="712" y="84" fill="#e3b341" font-size="12" font-weight="600" text-anchor="middle">Local FlexLM Proxy Pool</text>
      <text x="712" y="104" fill="#94a3b8" font-size="10" text-anchor="middle">Scoped RBE worker pool</text>

      <line x1="255" y1="90" x2="315" y2="90" stroke="#b392f0" stroke-width="2" />
      <line x1="545" y1="90" x2="605" y2="90" stroke="#e3b341" stroke-width="2" stroke-dasharray="4 3" />

      <!-- Target Platform Lane -->
      <rect x="20" y="162" width="820" height="126" rx="7" fill="rgba(76,154,255,0.08)" stroke="#4c9aff" />
      <text x="34" y="184" fill="#4c9aff" font-size="11" font-family="monospace">TARGET PLATFORMS (1:N Split Transition builds multiple ECU variants in 1 graph)</text>

      <rect x="45" y="204" width="225" height="66" rx="6" fill="#21262f" stroke="#4c9aff" stroke-width="2" />
      <text x="157" y="231" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">ecu_adas_arm_r52</text>
      <text x="157" y="250" fill="#94a3b8" font-size="10" text-anchor="middle">select() -> can_driver_r52.c</text>

      <rect x="315" y="204" width="225" height="66" rx="6" fill="#21262f" stroke="#4c9aff" stroke-width="2" />
      <text x="427" y="231" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">ecu_powertrain_tricore</text>
      <text x="427" y="250" fill="#94a3b8" font-size="10" text-anchor="middle">select() -> can_driver_tc39.c</text>

      <rect x="585" y="204" width="230" height="66" rx="6" fill="rgba(63,185,80,0.12)" stroke="#3fb950" stroke-width="2" />
      <text x="700" y="231" fill="#3fb950" font-size="12" font-weight="600" text-anchor="middle">linux_sil_simulator</text>
      <text x="700" y="250" fill="#94a3b8" font-size="10" text-anchor="middle">Runs fast bazel test SIL on host</text>

      <line x1="430" y1="122" x2="157" y2="204" stroke="#3fb950" stroke-width="1.8" />
      <line x1="430" y1="122" x2="427" y2="204" stroke="#3fb950" stroke-width="1.8" />
      <line x1="430" y1="122" x2="700" y2="204" stroke="#3fb950" stroke-width="1.8" />
    </svg>
  {:else}
    <svg viewBox="0 0 860 280" class="block h-auto w-full select-none" role="img" aria-label="Anti-Pattern Broken Embedded Setup">
      <rect x="20" y="25" width="820" height="230" rx="8" fill="rgba(248,81,73,0.08)" stroke="#f85149" stroke-width="2" />
      <text x="38" y="52" fill="#f85149" font-size="12" font-family="monospace">ANTI-PATTERN: --spawn_strategy=local + --cpu / --copt FLAG SOUP</text>

      <rect x="45" y="80" width="235" height="145" rx="6" fill="#21262f" stroke="#f85149" stroke-width="2" />
      <text x="162" y="112" fill="#f85149" font-size="12.5" font-weight="600" text-anchor="middle">1. Global Sandbox OFF</text>
      <text x="162" y="138" fill="#cbd5e1" font-size="11" text-anchor="middle">Undeclared headers pass</text>
      <text x="162" y="158" fill="#cbd5e1" font-size="11" text-anchor="middle">locally & fail in CI.</text>
      <text x="162" y="182" fill="#f85149" font-size="10.5" text-anchor="middle">Hermeticity destroyed!</text>

      <rect x="312" y="80" width="235" height="145" rx="6" fill="#21262f" stroke="#f85149" stroke-width="2" />
      <text x="429" y="112" fill="#f85149" font-size="12.5" font-weight="600" text-anchor="middle">2. --copt Leaks to Host</text>
      <text x="429" y="138" fill="#cbd5e1" font-size="11" text-anchor="middle">ARM flags leak into host</text>
      <text x="429" y="158" fill="#cbd5e1" font-size="11" text-anchor="middle">codegen tools -> crash!</text>
      <text x="429" y="182" fill="#f85149" font-size="10.5" text-anchor="middle">No exec/target split</text>

      <rect x="580" y="80" width="235" height="145" rx="6" fill="#21262f" stroke="#f85149" stroke-width="2" />
      <text x="697" y="112" fill="#f85149" font-size="12.5" font-weight="600" text-anchor="middle">3. Cache Thrashing</text>
      <text x="697" y="138" fill="#cbd5e1" font-size="11" text-anchor="middle">Every --define=VAR flag</text>
      <text x="697" y="158" fill="#cbd5e1" font-size="11" text-anchor="middle">invalidates analysis graph.</text>
      <text x="697" y="182" fill="#f85149" font-size="10.5" text-anchor="middle">Slow multi-ECU builds</text>
    </svg>
  {/if}
</div>
