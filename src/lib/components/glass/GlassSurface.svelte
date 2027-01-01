<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		padding = '16px',
		radius = 'var(--radius-card)',
		elevated = false,
		class: className = '',
		children
	}: {
		padding?: string;
		radius?: string;
		elevated?: boolean;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<div
	class={['glass-surface', elevated && 'elevated', className]}
	style:padding
	style:border-radius={radius}
>
	{@render children()}
</div>

<style>
	.glass-surface {
		position: relative;
		isolation: isolate;
		background: var(--glass-bg);
		border: 1px solid var(--glass-border);
		box-shadow: var(--glass-shadow);
		-webkit-backdrop-filter: var(--glass-blur);
		backdrop-filter: var(--glass-blur);
	}
	/* Floats above content, so it earns a longer but still neutral shadow */
	.elevated {
		background: var(--glass-bg-strong);
		box-shadow:
			var(--hairline),
			0 2px 4px rgba(24, 22, 26, 0.05),
			0 12px 32px rgba(24, 22, 26, 0.08);
	}
</style>
