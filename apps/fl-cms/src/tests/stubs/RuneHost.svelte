<script lang="ts">
    import { location } from '@keenmate/svelte-spa-router';
    import { fromRune } from '../../lib/utils/rune.svelte';

    // Test host: fromRune() has to be called during component initialization.
    // Declared without runes so that it matches the component type of @testing-library/svelte.
    export let onValue: (value: string) => void;

    fromRune(() => location()).subscribe(onValue);
</script>
