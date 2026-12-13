<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { Button } from '#lib/components/ui/button/index.js';
  import { tokenizeCode, type TokenKind } from '#lib/utils/syntaxHighlight';

  interface Props {
    filename: string;
    code: string;
    variant?: 'neutral' | 'good' | 'bad';
    focusLine?: number;
    copyable?: boolean;
    wrap?: boolean;
  }

  let { filename, code, variant = 'neutral', focusLine, copyable = true, wrap = false }: Props = $props();

  const border = {
    neutral: 'border-border',
    good: 'border-green-600/50',
    bad: 'border-red-600/50'
  } as const;

  const TOKEN_CLASS: Record<TokenKind, string> = {
    plain: 'text-[#e6edf3]',
    comment: 'text-[#7d8590] italic',
    string: 'text-[#a5d6ff]',
    label: 'text-[#7ee787]',
    flag: 'text-[#e3b341]',
    keyword: 'text-[#ff7b72]',
    func: 'text-[#d2a8ff]',
    number: 'text-[#79c0ff]'
  };

  const lines = $derived(tokenizeCode(code, filename));

  async function copyCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      toast('Copied');
    } catch {
      toast.error('Copy failed');
    }
  }
</script>

<div class="my-2 overflow-hidden rounded-lg border {border[variant]} bg-[#0d1117]">
  <div class="flex items-center justify-between gap-2 border-b border-border/60 bg-[#161b22] px-3 py-1.5 text-xs">
    <span class="min-w-0 break-all font-mono text-[#94a3b8]">{filename}</span>
    {#if copyable}
      <Button type="button" variant="ghost" size="sm" class="h-6 px-2 text-xs text-[#cbd5e1]" aria-label="Copy {filename}" onclick={copyCode}>Copy</Button>
    {/if}
  </div>
  <pre class="overflow-x-auto p-3 font-mono text-xs leading-relaxed"><code>{#each lines as tokens, lineIdx (lineIdx)}<span class={['flex min-w-full', !wrap && 'w-max', lineIdx + 1 === focusLine && 'bg-white/10']}><span aria-hidden="true" class="w-7 shrink-0 pr-2 text-right text-[#94a3b8] select-none">{lineIdx + 1 === focusLine ? '›' : ''}{lineIdx + 1}</span><span class={wrap ? 'min-w-0 whitespace-pre-wrap wrap-anywhere' : undefined}>{#each tokens as tok, ti (ti)}<span class={TOKEN_CLASS[tok.kind]}>{tok.text}</span>{/each}</span></span>{/each}</code></pre>
</div>
