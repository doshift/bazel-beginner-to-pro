<script lang="ts">
  import { marked, type Token } from 'marked';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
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
    } else {
      pending.push(token);
    }
  }
  flush();
</script>

<svelte:head>
  <title>Hands-on — Bazel Mastery</title>
</svelte:head>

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
