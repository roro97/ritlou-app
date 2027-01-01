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

	let buttons = $state<HTMLButtonElement[]>([]);
	let activeIndex = $derived(options.findIndex((o) => o.value === value));

	// Callers replace the settings object, which reshuffles an open preview.
	function select(next: T) {
		if (next !== value) onchange(next);
	}

	function handleKeydown(e: KeyboardEvent, index: number) {
		const last = options.length - 1;
		let next: number;
		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = index === last ? 0 : index + 1;
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = index === 0 ? last : index - 1;
		else if (e.key === 'Home') next = 0;
		else if (e.key === 'End') next = last;
		else return;
		e.preventDefault();
		buttons[next]?.focus();
		select(options[next].value);
	}
</script>

<div class="wrap">
	{#if label}
		<div class="section-label">{label}</div>
	{/if}
	<div
		class={['track', compact && 'compact']}
		style:--n={options.length}
		role="radiogroup"
		aria-label={label || 'Selector'}
	>
		{#if activeIndex >= 0}
			<span class="thumb" style:transform="translateX({activeIndex * 100}%)" aria-hidden="true"
			></span>
		{/if}
		{#each options as opt, i (opt.value)}
			<button
				bind:this={buttons[i]}
				type="button"
				class={['option', i === activeIndex && 'active']}
				role="radio"
				aria-checked={i === activeIndex}
				tabindex={i === Math.max(0, activeIndex) ? 0 : -1}
				onclick={() => select(opt.value)}
				onkeydown={(e) => handleKeydown(e, i)}
			>
				<span>{opt.label}</span>
				{#if opt.sublabel}
					<span class="sub">{opt.sublabel}</span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.wrap {
		width: 100%;
	}
	/* Recessed: no shadow or blur of its own, only the thumb is raised */
	.track {
		--pad: 3px;
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		padding: var(--pad);
		border-radius: var(--radius-tile);
		background: var(--glass-track);
		box-shadow: inset 0 0 0 1px rgba(24, 22, 26, 0.03);
	}
	/* Exactly one column wide, so translateX(n * 100%) lands on column n */
	.thumb {
		position: absolute;
		top: var(--pad);
		bottom: var(--pad);
		left: var(--pad);
		width: calc((100% - 2 * var(--pad)) / var(--n));
		border-radius: calc(var(--radius-tile) - var(--pad));
		background: #ffffff;
		box-shadow: var(--glass-thumb-shadow);
		transition: transform var(--dur) var(--ease);
	}
	.option {
		position: relative;
		min-height: 46px;
		padding: 4px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1px;
		border-radius: calc(var(--radius-tile) - var(--pad));
		color: var(--muted);
		font-size: 0.9375rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.01em;
		line-height: 1.15;
		user-select: none;
		transition:
			color var(--dur-fast) var(--ease),
			transform var(--dur-fast) var(--ease);
	}
	.compact .option {
		min-height: 44px;
		padding: 4px 2px;
		font-size: 0.8125rem;
	}
	.option.active {
		color: var(--accent-strong);
		font-weight: 600;
	}
	.option:active {
		transform: scale(0.97);
	}
	.sub {
		font-size: 0.6875rem;
		font-weight: 500;
	}
	@media (max-width: 379px) {
		.compact .option {
			font-size: 0.75rem;
			letter-spacing: -0.02em;
		}
	}
	@media (max-width: 339px) {
		.compact .option {
			font-size: 0.6875rem;
		}
	}
	@media (hover: hover) {
		.option:hover:not(.active) {
			color: var(--fg);
		}
	}
</style>
