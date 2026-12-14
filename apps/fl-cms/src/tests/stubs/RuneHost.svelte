<script lang="ts">
    import { untrack } from 'svelte';
    import { location } from '@keenmate/svelte-spa-router';
    import { fromRune } from '../../lib/utils/rune.svelte';

    // Test host: fromRune() has to be called during component initialization.
    let { onValue }: { onValue: (value: string) => void } = $props();

    fromRune(() => location()).subscribe(untrack(() => onValue));
</script>
