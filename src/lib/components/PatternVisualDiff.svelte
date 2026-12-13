<script lang="ts">
  import type { VisualDiagramKind } from '#lib/types/bazel';

  interface Props {
    kind: VisualDiagramKind;
    side: 'anti' | 'good';
    description: string;
  }

  let { kind, side, description }: Props = $props();
</script>

<div class="diagram-canvas dark mb-3">
  <svg viewBox="{side === 'anti' ? 0 : 433} 0 428 190" class="block h-auto w-full overflow-hidden select-none" role="img" aria-label={description}>
    <!-- Left BAD panel -->
    <rect x="6" y="6" width="415" height="178" rx="6" fill="rgba(248,81,73,0.06)" stroke="rgba(248,81,73,0.45)" stroke-width="1.5" />
    <text x="20" y="26" fill="#f85149" font-size="11" font-family="monospace" font-weight="700">✕ ANTI-PATTERN (AVOID)</text>

    <!-- Right GOOD panel -->
    <rect x="439" y="6" width="415" height="178" rx="6" fill="rgba(63,185,80,0.06)" stroke="rgba(63,185,80,0.45)" stroke-width="1.5" />
    <text x="453" y="26" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">✓ GOOD PATTERN (ADOPT)</text>

    {#if kind === 'monolithic-vs-granular'}
      <rect x="65" y="48" width="290" height="78" rx="6" fill="#2b1a1c" stroke="#f85149" stroke-width="2" />
      <text x="210" y="80" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">//ivi:all_ivi</text>
      <text x="210" y="102" fill="#f85149" font-size="10.5" text-anchor="middle">glob collects HMI + daemon files into 1 library</text>
      <text x="210" y="156" fill="#94a3b8" font-size="11" text-anchor="middle">Editing 1 popup invalidates background daemons</text>

      <rect x="462" y="48" width="110" height="44" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="1.8" />
      <text x="517" y="74" fill="#3fb950" font-size="11" text-anchor="middle">sensor_bridge</text>
      <rect x="592" y="48" width="110" height="44" rx="5" fill="#2c2617" stroke="#e3b341" stroke-width="1.8" />
      <text x="647" y="74" fill="#e3b341" font-size="11" text-anchor="middle">alert_daemon</text>
      <rect x="722" y="48" width="110" height="44" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="1.8" />
      <text x="777" y="74" fill="#3fb950" font-size="11" text-anchor="middle">ivi_e2e_sil_test</text>
      <path d="M590 70h-15l4 -3m-4 3l4 3 M720 70h-15l4 -3m-4 3l4 3" fill="none" stroke="#94a3b8" />
      <rect x="550" y="114" width="190" height="36" rx="5" fill="#21262f" stroke="#4c9aff" />
      <text x="645" y="136" fill="#e8ecf3" font-size="11" text-anchor="middle">Arrow = declares a dependency</text>

    {:else if kind === 'split-include-vs-colocated'}
      <rect x="28" y="46" width="115" height="44" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="85" y="72" fill="#f85149" font-size="11" text-anchor="middle">include/*.h</text>
      <rect x="158" y="46" width="110" height="44" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="213" y="72" fill="#f85149" font-size="11" text-anchor="middle">src/*.cc</text>
      <rect x="283" y="46" width="115" height="44" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="340" y="72" fill="#f85149" font-size="11" text-anchor="middle">tests/*.cc</text>
      <text x="210" y="138" fill="#f85149" font-size="11" text-anchor="middle">Broad -I include hacks · Broken package boundaries</text>

      <rect x="462" y="46" width="175" height="62" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="549" y="70" fill="#3fb950" font-size="11" font-weight="600" text-anchor="middle">ivi/daemons/alert_daemon/</text>
      <text x="549" y="92" fill="#cbd5e1" font-size="10" text-anchor="middle">BUILD.bazel · alert_daemon.h</text>
      <rect x="658" y="46" width="175" height="62" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="745" y="70" fill="#3fb950" font-size="11.5" font-weight="600" text-anchor="middle">same package</text>
      <text x="745" y="92" fill="#cbd5e1" font-size="10" text-anchor="middle">alert_daemon.cc + .service + test</text>
      <text x="647" y="142" fill="#3fb950" font-size="11" text-anchor="middle">Strict hdrs/srcs · Zero -I hacks · Clean ownership</text>

    {:else if kind === 'public-vs-visibility'}
      <rect x="35" y="52" width="120" height="44" rx="5" fill="#21262f" stroke="#94a3b8" />
      <text x="95" y="78" fill="#e8ecf3" font-size="10" text-anchor="middle">//ivi/hmi/popup_overlay</text>
      <rect x="245" y="52" width="145" height="44" rx="5" fill="#2b1a1c" stroke="#f85149" stroke-width="2" />
      <text x="317" y="78" fill="#f85149" font-size="10" text-anchor="middle">//ivi/hal:sensor_bridge</text>
      <line x1="155" y1="74" x2="245" y2="74" stroke="#f85149" stroke-width="2.2" />
      <text x="210" y="142" fill="#f85149" font-size="11" text-anchor="middle">Public: HMI UI bypasses daemons to read raw CAN</text>

      <rect x="454" y="52" width="155" height="44" rx="5" fill="#21262f" stroke="#4c9aff" />
      <text x="531" y="78" fill="#e8ecf3" font-size="10.5" text-anchor="middle">//ivi/daemons/alert_daemon</text>
      <rect x="658" y="52" width="180" height="44" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="748" y="78" fill="#3fb950" font-size="10.5" text-anchor="middle">//ivi/hal:sensor_bridge</text>
      <path d="M609 74h47l-6 -4m6 4l-6 4" fill="none" stroke="#3fb950" stroke-width="2" />
      <text x="646" y="135" fill="#3fb950" font-size="11" text-anchor="middle">Allowed: daemons + //sim/ivi (hal_consumers)</text>
      <text x="646" y="155" fill="#cbd5e1" font-size="11" text-anchor="middle">Rejected at analysis: //ivi/hmi/popup_overlay</text>

    {:else if kind === 'host-vs-hermetic'}
      <rect x="35" y="48" width="160" height="42" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="115" y="73" fill="#e8ecf3" font-size="11" text-anchor="middle">Laptop: /usr/bin/gcc 11</text>
      <rect x="235" y="48" width="160" height="42" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="315" y="73" fill="#e8ecf3" font-size="11" text-anchor="middle">CI: /usr/bin/gcc 13</text>
      <text x="210" y="135" fill="#f85149" font-size="11.5" font-weight="600" text-anchor="middle">Same path does not guarantee the same compiler</text>

      <rect x="520" y="46" width="255" height="44" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="647" y="72" fill="#3fb950" font-size="11.5" font-weight="600" text-anchor="middle">Pinned Bzlmod Toolchain (SHA-256)</text>
      <text x="647" y="122" fill="#cbd5e1" font-size="11" text-anchor="middle">Strict Action Env · Same binary on Dev + CI</text>
      <text x="647" y="148" fill="#3fb950" font-size="11.5" font-weight="600" text-anchor="middle">Identical Digests -> High Cache Sharing</text>

    {:else if kind === 'shared-write-vs-combined'}
      <rect x="35" y="55" width="135" height="46" rx="5" fill="#21262f" stroke="#f85149" />
      <text x="102" y="82" fill="#e8ecf3" font-size="11" text-anchor="middle">200 Dev Laptops</text>
      <rect x="245" y="55" width="150" height="46" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="320" y="82" fill="#f85149" font-size="11" text-anchor="middle">Shared Remote Cache</text>
      <line x1="170" y1="78" x2="245" y2="78" stroke="#f85149" stroke-width="2.2" />
      <text x="207" y="68" fill="#f85149" font-size="9.5" text-anchor="middle">WIP WRITE</text>
      <text x="210" y="142" fill="#f85149" font-size="11" text-anchor="middle">LRU churn · VPN saturation · Poison risk</text>

      <rect x="460" y="48" width="110" height="44" rx="5" fill="#21262f" stroke="#4c9aff" />
      <text x="515" y="74" fill="#e8ecf3" font-size="11" text-anchor="middle">Devs (R/W SSD)</text>
      <rect x="605" y="48" width="110" height="44" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="660" y="74" fill="#3fb950" font-size="11" text-anchor="middle">Remote (BwoB)</text>
      <rect x="745" y="48" width="90" height="44" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="790" y="74" fill="#3fb950" font-size="11" text-anchor="middle">CI (Writer)</text>
      <line x1="570" y1="70" x2="605" y2="70" stroke="#4c9aff" stroke-width="2" stroke-dasharray="4 3" />
      <line x1="745" y1="70" x2="715" y2="70" stroke="#3fb950" stroke-width="2.2" />
      <text x="647" y="138" fill="#3fb950" font-size="11" text-anchor="middle">Devs READ remote + WRITE local --disk_cache</text>

    {:else if kind === 'ccache-vs-bazel-cache'}
      <rect x="30" y="48" width="160" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="110" y="70" fill="#f85149" font-size="11" text-anchor="middle">Bazel Sandbox</text>
      <text x="110" y="88" fill="#cbd5e1" font-size="9.5" text-anchor="middle">2x Hash -> Blocked!</text>
      <rect x="235" y="48" width="160" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" stroke-dasharray="4 3" />
      <text x="315" y="70" fill="#e3b341" font-size="11" text-anchor="middle">Host ~/.ccache</text>
      <text x="315" y="88" fill="#f85149" font-size="9.5" text-anchor="middle">Writable hole needed</text>
      <line x1="190" y1="74" x2="235" y2="74" stroke="#f85149" stroke-width="2" />
      <text x="210" y="142" fill="#f85149" font-size="11" text-anchor="middle">Breaks hermeticity · Misses link/codegen/tests</text>

      <rect x="462" y="48" width="170" height="52" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="547" y="70" fill="#3fb950" font-size="11" text-anchor="middle">Local --disk_cache</text>
      <text x="547" y="88" fill="#cbd5e1" font-size="9.5" text-anchor="middle">AC+CAS on SSD</text>
      <rect x="656" y="48" width="175" height="52" rx="5" fill="#182b1f" stroke="#3fb950" stroke-width="2" />
      <text x="743" y="70" fill="#3fb950" font-size="11" text-anchor="middle">Remote + BwoB</text>
      <text x="743" y="88" fill="#cbd5e1" font-size="9.5" text-anchor="middle">Shared CI + RBE</text>
      <line x1="632" y1="74" x2="656" y2="74" stroke="#3fb950" stroke-width="2" />
      <text x="647" y="142" fill="#3fb950" font-size="11" text-anchor="middle">Reusable results for cacheable Bazel actions</text>

    {:else if kind === 'timestamps-vs-linkstamp'}
      <rect x="40" y="54" width="340" height="44" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="80" fill="#f85149" font-size="11.5" text-anchor="middle">version.h uses __DATE__ and __TIME__</text>
      <text x="210" y="140" fill="#f85149" font-size="11" text-anchor="middle">Recompiling at a new time can change the bytes</text>

      <rect x="465" y="54" width="165" height="44" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="547" y="80" fill="#3fb950" font-size="11" text-anchor="middle">Stable library objects</text>
      <rect x="660" y="54" width="170" height="44" rx="5" fill="#21262f" stroke="#4c9aff" />
      <text x="745" y="80" fill="#4c9aff" font-size="11" text-anchor="middle">build_info.cc (linkstamp)</text>
      <line x1="630" y1="76" x2="660" y2="76" stroke="#3fb950" stroke-width="2" />
      <text x="647" y="140" fill="#3fb950" font-size="11" text-anchor="middle">Metadata injected ONLY at final release link</text>

    {:else if kind === 'list-on2-vs-depset'}
      <rect x="45" y="50" width="330" height="58" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="75" fill="#fff" font-size="11.5" text-anchor="middle">Node1:[a] -> Node2:[a,b] -> Node3:[a,b,c]...</text>
      <text x="210" y="96" fill="#f85149" font-size="10.5" text-anchor="middle">Copies full array at every node -> O(N²) JVM OOM</text>
      <text x="210" y="148" fill="#94a3b8" font-size="11" text-anchor="middle">.to_list() destroys Analysis RAM</text>

      <rect x="470" y="50" width="350" height="58" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="645" y="75" fill="#fff" font-size="11.5" text-anchor="middle">depset pointer DAG (O(1) merge per node)</text>
      <text x="645" y="96" fill="#3fb950" font-size="10.5" text-anchor="middle">Flattened ONCE lazily inside ctx.actions.args()</text>
      <text x="645" y="148" fill="#3fb950" font-size="11" text-anchor="middle">args.add_all(all_files) defers expansion</text>

    {:else if kind === 'genrule-vs-starlark'}
      <rect x="45" y="52" width="330" height="54" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="76" fill="#f85149" font-size="11.5" text-anchor="middle">genrule -> /bin/bash + host python3 + sed -i</text>
      <text x="210" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">Copy-pasted across 40 BUILD files; breaks on macOS</text>
      <text x="210" y="146" fill="#f85149" font-size="11" text-anchor="middle">Non-hermetic · No Providers · Static outs only</text>

      <rect x="465" y="52" width="365" height="54" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="647" y="76" fill="#3fb950" font-size="11.5" text-anchor="middle">arxml_codegen rule + cfg="exec" tool + TreeArtifact</text>
      <text x="647" y="96" fill="#cbd5e1" font-size="10" text-anchor="middle">1 maintained .bzl rule shared across all ECUs</text>
      <text x="647" y="146" fill="#3fb950" font-size="11" text-anchor="middle">Zero bash · Handles dynamic generated file sets</text>

    {:else if kind === 'flag-soup-vs-platforms'}
      <rect x="40" y="54" width="340" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="78" fill="#f85149" font-size="11" font-family="monospace" text-anchor="middle">--cpu=arm --define=VAR=V2 --copt=-DCANFD</text>
      <text x="210" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">Each caller must repeat the same flag list</text>
      <text x="210" y="146" fill="#f85149" font-size="11" text-anchor="middle">Fragile shell wrappers · Analysis cache thrash</text>

      <rect x="465" y="54" width="365" height="52" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="647" y="78" fill="#3fb950" font-size="11" font-family="monospace" text-anchor="middle">--platforms=//platforms:ivi_arm64_sim</text>
      <text x="647" y="96" fill="#cbd5e1" font-size="10" text-anchor="middle">ARM64 IVI constraint selects hw_can_sensor_stub.cc</text>
      <text x="647" y="146" fill="#3fb950" font-size="11" text-anchor="middle">Host simulation; real board adds ARM64 toolchain</text>

    {:else if kind === 'no-sandbox-vs-license-pool'}
      <rect x="40" y="54" width="340" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="78" fill="#f85149" font-size="11.5" font-weight="600" text-anchor="middle">--spawn_strategy=local (GLOBAL)</text>
      <text x="210" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">Every action reads stray host files freely</text>
      <text x="210" y="146" fill="#f85149" font-size="11" text-anchor="middle">Breaks hermeticity across the entire repo</text>

      <rect x="465" y="54" width="365" height="52" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="647" y="78" fill="#3fb950" font-size="11.5" font-weight="600" text-anchor="middle">FS Sandbox ON + Scoped FlexLM RBE Pool</text>
      <text x="647" y="96" fill="#cbd5e1" font-size="10" text-anchor="middle">Only compiler action reaches local license proxy</text>
      <text x="647" y="146" fill="#3fb950" font-size="11" text-anchor="middle">exec_properties selects the scheduler's licensed pool</text>

    {:else if kind === 'hil-in-bazel-vs-bundle'}
      <rect x="40" y="54" width="340" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="78" fill="#f85149" font-size="11.5" text-anchor="middle">bazel test -> Flashes physical ECU Bench #4</text>
      <text x="210" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">Bench collisions · Fails on dev laptops · Uncacheable</text>
      <text x="210" y="146" fill="#f85149" font-size="11" text-anchor="middle">Breaks bazel test //... & RBE workers</text>

      <rect x="465" y="54" width="165" height="52" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="547" y="84" fill="#3fb950" font-size="11" text-anchor="middle">Unit + SIL in bazel test</text>
      <rect x="655" y="54" width="175" height="52" rx="5" fill="#21262f" stroke="#e3b341" />
      <text x="742" y="84" fill="#e3b341" font-size="11" text-anchor="middle">hil_release_bundle → bench</text>
      <text x="647" y="146" fill="#3fb950" font-size="11" text-anchor="middle">Fast cached SIL + Clean hardware scheduling</text>

    {:else if kind === 'dual-build-vs-retirement'}
      <rect x="40" y="54" width="340" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="78" fill="#f85149" font-size="11.5" text-anchor="middle">Month 1..18: Make (Primary) + Bazel (Optional)</text>
      <text x="210" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">BUILD files rot every sprint -> Migration dies</text>
      <text x="210" y="146" fill="#f85149" font-size="11" text-anchor="middle">2x maintenance burden forever</text>

      <rect x="465" y="54" width="115" height="52" rx="5" fill="#2c2617" stroke="#e3b341" />
      <text x="522" y="84" fill="#e3b341" font-size="10.5" text-anchor="middle">2-4wk Shadow</text>
      <rect x="598" y="54" width="105" height="52" rx="5" fill="#21262f" stroke="#4c9aff" />
      <text x="650" y="84" fill="#4c9aff" font-size="10.5" text-anchor="middle">Flip Release</text>
      <rect x="720" y="54" width="112" height="52" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="776" y="84" fill="#3fb950" font-size="10.5" text-anchor="middle">Delete Make!</text>
      <text x="647" y="146" fill="#3fb950" font-size="11" text-anchor="middle">Time-boxed parity gate -> Single source of truth</text>

    {:else if kind === 'blind-llm-vs-oracle'}
      <rect x="40" y="54" width="340" height="52" rx="5" fill="#2b1a1c" stroke="#f85149" />
      <text x="210" y="78" fill="#f85149" font-size="11.5" text-anchor="middle">Raw Makefile -> LLM -> Unchecked Human PR</text>
      <text x="210" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">Hallucinated labels/flags burn senior review time</text>
      <text x="210" y="146" fill="#f85149" font-size="11" text-anchor="middle">Low trust · Zero measurable quality metrics</text>

      <rect x="465" y="54" width="105" height="52" rx="5" fill="#21262f" stroke="#4c9aff" />
      <text x="517" y="84" fill="#4c9aff" font-size="10.5" text-anchor="middle">AST Facts</text>
      <rect x="588" y="54" width="100" height="52" rx="5" fill="rgba(179,146,240,0.14)" stroke="#b392f0" />
      <text x="638" y="84" fill="#b392f0" font-size="10.5" text-anchor="middle">AI Draft</text>
      <rect x="706" y="54" width="126" height="52" rx="5" fill="#182b1f" stroke="#3fb950" />
      <text x="769" y="84" fill="#3fb950" font-size="10.5" text-anchor="middle">Bazel Oracle</text>
      <text x="647" y="146" fill="#3fb950" font-size="11" text-anchor="middle">Verified build + parity + tracked eval ROI</text>
    {/if}
  </svg>
</div>
