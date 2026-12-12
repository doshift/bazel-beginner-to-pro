<script lang="ts">
  import '../app.css';
  // Temporary: keeps the moved lab components styled until they are restyled.
  import '../styles.css';

  let { children } = $props();
</script>

{@render children()}
