<script lang="ts">
  import { marked, type Token } from 'marked';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import LabRenderer from '#lib/components/LabRenderer.svelte';
  import * as Tabs from '#lib/components/ui/tabs/index.js';
  import { appHref } from '#lib/paths';
  import guide from '/hands-on-lab/LAB_GUIDE.md?raw';

  type Part = { kind: 'html'; html: string } | { kind: 'code'; lang: string; code: string };

  // Fenced blocks render through CodeBlock (copy button); everything else through marked.
  const lexed = marked.lexer(guide);
  const parts: Part[] = [];
  let pending: Token[] = [];
  const flush = () => {
    if (pending.length === 0) return;
    const tokens = Object.assign([...pending], { links: lexed.links });
    parts.push({ kind: 'html', html: marked.parser(tokens) });
    pending = [];
  };
  for (const token of lexed) {
    if (token.type === 'code') {
      flush();
      parts.push({ kind: 'code', lang: token.lang || 'text', code: token.text });
    } else if (token.type === 'heading') {
      pending.push({ ...token, depth: Math.min(6, token.depth + 1) });
    } else {
      pending.push(token);
    }
  }
  flush();

  const quickCmds = `cd ivi-ecu-project

# 1. Test the dashboard software on your computer. No car is needed.
bazel test //...

# 2. Watch a 26 PSI reading trigger a warning, then a tap set the cabin to 21 C.
bazel run //ivi/image:ivi_demo

# 3. Switch to the stand-in for the car sensor. The demo still runs on your computer.
bazel run //ivi/image:ivi_demo --config=embedded

# 4. Pack the four programs, service files and configuration into an application archive.
bazel build //ivi/image:ivi_system_bundle
# Despite its name, this command only inspects the archive. It does not flash a board.
bazel run //ivi/image:flash_ivi_target

# 5. Run the tests with duplicate-warning filtering turned off.
bazel test //... --config=no_popup_filter

# 6. List the demo's dependencies without editing each team's build rules.
bazel build //ivi/image:ivi_demo \\
  --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect \\
  --output_groups=sbom`;
</script>

<svelte:head>
  <title>Hands-on Projects — Bazel Mastery</title>
</svelte:head>

<div class="space-y-6">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">Hands-on Projects</h1>
    <p class="text-muted-foreground">
      The course uses <code>ivi-ecu-project/</code> for the dashboard warning, software tests and application archive. Follow the <a class="underline underline-offset-4" href={appHref('/learn/d2-gateway-ecu-greenfield')}>dashboard chapter</a> for the guided explanation. The second tab is a separate, smaller project for comparing Make and Bazel.
    </p>
  </header>

  <Tabs.Root value="gateway-ecu">
    <Tabs.List>
      <Tabs.Trigger value="gateway-ecu">Dashboard project</Tabs.Trigger>
      <Tabs.Trigger value="legacy-sandbox">Make comparison</Tabs.Trigger>
    </Tabs.List>

    <Tabs.Content value="gateway-ecu" class="space-y-6 pt-4">
      <LabRenderer labId="gateway-ecu-walkthrough" />
      <section class="space-y-2">
        <h2 class="text-xl font-semibold">Run it locally</h2>
        <CodeBlock filename="shell · ivi-ecu-project/" code={quickCmds} variant="good" />
        <a class="text-sm underline underline-offset-4" href={appHref('/learn/d2-gateway-ecu-greenfield')}>Return to the dashboard warning chapter</a>
      </section>
    </Tabs.Content>

    <Tabs.Content value="legacy-sandbox" class="pt-4">
      <p class="mb-3 text-sm">This is the separate Make/Bazel comparison project. Use its results in <a class="underline underline-offset-4" href={appHref('/learn/d2-b2-make-parity-hil')}>the hardware handoff chapter</a>.</p>
      <article class="prose max-w-none dark:prose-invert">
        {#each parts as part, i (i)}
          {#if part.kind === 'html'}
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted, repo-owned markdown -->
            {@html part.html}
          {:else}
            <CodeBlock filename={part.lang} code={part.code} />
          {/if}
        {/each}
      </article>
    </Tabs.Content>
  </Tabs.Root>
</div>
