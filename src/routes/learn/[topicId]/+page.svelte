<script lang="ts">
  import ChapterReader from '#lib/components/lesson/ChapterReader.svelte';
  let { data } = $props();
</script>

<ChapterReader topic={data.topic} />
