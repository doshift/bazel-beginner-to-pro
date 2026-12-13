<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import * as Card from '#lib/components/ui/card/index.js';
  import { Slider } from '#lib/components/ui/slider/index.js';
  import { Switch } from '#lib/components/ui/switch/index.js';
  import { generateBazelrc } from '#lib/bazelrc';
  import { appHref } from '#lib/paths';
  import type { BazelrcOptions } from '#lib/types/bazel';

  let opts = $state<BazelrcOptions>({
    enableDiskCache: true,
    diskCacheMaxSizeGb: 20,
    enableRemoteCache: true,
    remoteEndpoint: 'grpcs://bazel-cache.internal.corp',
    readOnlyDevs: true,
    enableBwob: true,
    strictHermetic: true,
    enableExecLog: false,
    enableBes: true,
  });

  const generated = $derived(generateBazelrc(opts));
</script>

<p class="mb-3 text-sm">A second IVI team wants to reuse cached HMI &amp; daemon artifacts. Before changing flags, <a class="underline underline-offset-4" href={appHref('/labs/cache-bwob')}>trace who reads and writes a cached result</a>. Replace example endpoints and enforce access on your cache proxy.</p>
<div class="grid gap-4 lg:grid-cols-2">
  <Card.Root>
    <Card.Header><Card.Title>Toggle Architectural Guardrails</Card.Title></Card.Header>
    <Card.Content class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <label for="opt-hermetic" class="text-sm"><GlossaryText text="Strict Hermeticity & Determinism" /></label>
        <Switch id="opt-hermetic" bind:checked={opts.strictHermetic} />
      </div>
      <div class="flex items-center justify-between gap-3">
        <label for="opt-disk" class="text-sm"><GlossaryText text="Local Disk Cache (--disk_cache)" /></label>
        <Switch id="opt-disk" bind:checked={opts.enableDiskCache} />
      </div>
      {#if opts.enableDiskCache}
        <div class="space-y-2">
          <span id="opt-disk-size-label" class="block text-sm">Disk Cache Max Size: {opts.diskCacheMaxSizeGb} GB</span>
          <Slider aria-labelledby="opt-disk-size-label" type="single" min={5} max={100} step={5} bind:value={opts.diskCacheMaxSizeGb} />
        </div>
      {/if}
      <div class="flex items-center justify-between gap-3">
        <label for="opt-remote" class="text-sm">Remote Cache Fallback</label>
        <Switch id="opt-remote" bind:checked={opts.enableRemoteCache} />
      </div>
      {#if opts.enableRemoteCache}
        <div class="flex items-center justify-between gap-3">
          <label for="opt-readonly" class="text-sm">Read-Only Devs / CI Trusted Writer</label>
          <Switch id="opt-readonly" bind:checked={opts.readOnlyDevs} />
        </div>
        <div class="flex items-center justify-between gap-3">
          <label for="opt-bwob" class="text-sm"><GlossaryText text="Build without the Bytes (BwoB)" /></label>
          <Switch id="opt-bwob" bind:checked={opts.enableBwob} />
        </div>
      {/if}
      <div class="flex items-center justify-between gap-3">
        <label for="opt-bes" class="text-sm"><GlossaryText text="BES Observability (CI)" /></label>
        <Switch id="opt-bes" bind:checked={opts.enableBes} />
      </div>
      <div class="flex items-center justify-between gap-3">
        <label for="opt-execlog" class="text-sm">Cache-Miss Execution Log Profile</label>
        <Switch id="opt-execlog" bind:checked={opts.enableExecLog} />
      </div>
    </Card.Content>
  </Card.Root>
  <CodeBlock variant="good" filename=".bazelrc" code={generated} />
</div>
