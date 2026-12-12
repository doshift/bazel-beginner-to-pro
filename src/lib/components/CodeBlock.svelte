<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { Button } from '#lib/components/ui/button/index.js';

  interface Props {
    filename: string;
    code: string;
    variant?: 'neutral' | 'good' | 'bad';
  }

  let { filename, code, variant = 'neutral' }: Props = $props();

  const border = {
    neutral: 'border-border',
    good: 'border-green-600/50',
    bad: 'border-red-600/50'
  } as const;

  async function copyCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      toast('Copied');
    } catch {
      toast.error('Copy failed');
    }
  }
</script>

<div class="my-3 overflow-hidden rounded-lg border {border[variant]} bg-muted/40">
  <div class="flex items-center justify-between gap-2 border-b px-3 py-1.5 text-xs">
    <span class="font-mono text-muted-foreground">{filename}</span>
    <Button type="button" variant="ghost" size="sm" aria-label="Copy {filename}" onclick={copyCode}>Copy</Button>
  </div>
  <pre class="overflow-x-auto p-3 text-xs leading-relaxed"><code>{code}</code></pre>
</div>
