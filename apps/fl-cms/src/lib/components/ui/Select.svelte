<script lang="ts">
    import type { EnumValueConfig, EnumValues } from "../../packages/firecms_core/types/properties.simple";

    interface Props {
        id?: string;
        value: string;
        options: EnumValues | undefined;
        disabled?: boolean;
        onchanged?: (value: string) => void;
    }

    let { id = '', value, options, disabled = false, onchanged }: Props = $props();

    const normalizedOptions = $derived(Array.isArray(options) 
        ? <EnumValueConfig[]>options.map(item => ({ 
            id: item.id ?? item, 
            label: item.label ?? item 
        })) 
        : options && Object.entries(options).map(([id, item]) => ({ 
            id, 
            label: typeof item === 'string' ? item : item.label
        })) || []);

    function change(ev: Event & { currentTarget: HTMLSelectElement; }) {
        onchanged?.(ev.currentTarget.value);
    }
</script>


<select {id} {disabled} {value} onchange={change}>
    {#each normalizedOptions as { id, label }}
    <option value="{id}">{label}</option>
    {/each}
</select>