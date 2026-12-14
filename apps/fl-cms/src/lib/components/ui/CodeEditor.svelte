<script lang="ts" generics="T">
    import { codemirror } from '../../directives/schemaEditor';
    import type { Extension } from '@codemirror/state';
    import { colorScheme } from '@web-apps/svelte-tabulator';

    const anyJsonSchema = {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $id: 'https://example.com/json-value.schema.json',
        title: 'Any JSON Value',
        description: 'A schema that allows any valid JSON value.',
        type: ['object', 'array', 'string', 'number', 'boolean', 'null'],
        properties: {},
        additionalProperties: true,
        items: {},
    };

    interface Props {
        value?: T;
        debounceInMs?: number;
        extensions?: Extension[];
        schema?: {};
        onchanged?: (value: T) => void;
        onerror?: (error: string) => void;
    }

    let {
        value = {} as T,
        debounceInMs = 500,
        extensions = [],
        schema = anyJsonSchema,
        onchanged,
        onerror,
    }: Props = $props();

    function onChanged(value: T) {
        onchanged?.(value);
    }

    function onError(error: string) {
        onerror?.(error);
    }
</script>

<div
    use:codemirror={{
        value,
        theme: $colorScheme,
        schema,
        extensions,
        debounceInMs,
        onChanged,
        onError,
    }}
></div>
