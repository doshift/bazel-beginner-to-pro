<script lang="ts">
  import ChapterReader from '#lib/components/lesson/ChapterReader.svelte';
  import { orderedTopics } from '#lib/navigation';

  const [firstChapter] = orderedTopics();
</script>

<ChapterReader topic={firstChapter} />
