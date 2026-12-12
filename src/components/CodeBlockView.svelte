<script lang="ts">
  interface Props {
    filename: string;
    code: string;
    variant?: 'neutral' | 'good' | 'bad';
  }

  let { filename, code, variant = 'neutral' }: Props = $props();
  let copied = $state(false);

  async function copyCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      setTimeout(() => (copied = false), 1400);
    } catch {
      copied = false;
    }
  }
</script>

<div class="code-panel {variant}">
  <div class="code-header">
    <span>{filename}</span>
    <button class="copy-btn" type="button" onclick={copyCode}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  </div>
  <pre><code>{code}</code></pre>
</div>
