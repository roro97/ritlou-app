<script lang="ts" generics="T extends string | number">
	interface Option<V> {
		value: V;
		label: string;
		sublabel?: string;
	}

	let {
		options,
		value,
		onchange,
		label = '',
		compact = false
	}: {
		options: Option<T>[];
		value: T;
		onchange: (next: T) => void;
		label?: string;
		compact?: boolean;
	} = $props();
</script>

<div class="control-wrap">
	{#if label}
		<div class="section-label">{label}</div>
	{/if}
	<div
		class="seg-bar"
		style="grid-template-columns: repeat({options.length}, minmax(0, 1fr));"
		role="radiogroup"
		aria-label={label || 'Selector'}
	>
		{#each options as opt (opt.value)}
			<button
				type="button"
				class={['seg-btn', value === opt.value && 'active', compact && 'compact']}
				role="radio"
				aria-checked={value === opt.value}
				onclick={() => onchange(opt.value)}
			>
				<span class="seg-label">{opt.label}</span>
				{#if opt.sublabel}
					<span class="seg-sub">{opt.sublabel}</span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.control-wrap {
		width: 100%;
	}
	.seg-btn {
		flex-direction: column;
		gap: 2px;
	}
	.seg-btn.compact {
		min-height: 44px;
		font-size: 0.8125rem;
		padding: 6px 2px;
	}
	.seg-sub {
		font-size: 0.65rem;
		opacity: 0.72;
		font-weight: 400;
	}
</style>
