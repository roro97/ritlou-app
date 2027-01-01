<script lang="ts">
	import { EQUIPMENT_SVGS } from '$lib/svgs/equipment';

	export interface EquipmentOption {
		id: keyof typeof EQUIPMENT_SVGS;
		label: string;
	}

	let {
		options,
		selected,
		ontoggle,
		label = ''
	}: {
		options: EquipmentOption[];
		selected: string[];
		ontoggle: (id: string) => void;
		label?: string;
	} = $props();

	// Up to five fit one row; beyond that split in two full rows, so none is left orphaned.
	let rows = $derived.by(() => {
		if (options.length <= 5) return [options];
		const half = Math.ceil(options.length / 2);
		return [options.slice(0, half), options.slice(half)];
	});
</script>

<div class="eq-wrap">
	{#if label}
		<div class="section-label">{label}</div>
	{/if}
	<div class="eq-grid">
		{#each rows as row}
			<div class="eq-row">
				{#each row as opt (opt.id)}
					<button
						type="button"
						class={['eq-tile', selected.includes(opt.id) && 'active']}
						aria-pressed={selected.includes(opt.id)}
						title={opt.label}
						onclick={() => ontoggle(opt.id)}
					>
						<svg
							viewBox="0 0 48 48"
							width="26"
							height="26"
							aria-hidden="true"
							class="eq-icon"
						>
							{@html EQUIPMENT_SVGS[opt.id]}
						</svg>
						<span class="eq-lbl">{opt.label}</span>
					</button>
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	.eq-wrap {
		width: 100%;
	}
	.eq-grid {
		display: grid;
		gap: 6px;
	}
	.eq-row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 6px;
	}
	/* Off is recessed like a segmented track; on is raised like its thumb */
	.eq-tile {
		min-width: 0;
		height: 60px;
		padding: 4px 2px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		color: var(--muted);
		border-radius: var(--radius-tile);
		background: var(--glass-track);
		box-shadow: inset 0 0 0 1px rgba(24, 22, 26, 0.03);
		user-select: none;
		transition:
			background-color var(--dur-fast) var(--ease),
			color var(--dur-fast) var(--ease),
			box-shadow var(--dur-fast) var(--ease),
			transform var(--dur-fast) var(--ease);
	}
	.eq-tile.active {
		background: #ffffff;
		color: var(--accent-strong);
		box-shadow:
			inset 0 0 0 1.5px var(--accent),
			0 1px 2px rgba(24, 22, 26, 0.08);
	}
	.eq-tile:active {
		transform: scale(0.97);
	}
	@media (hover: hover) {
		.eq-tile:hover:not(.active) {
			color: var(--fg);
		}
	}
	.eq-icon {
		display: block;
		flex-shrink: 0;
	}
	.eq-lbl {
		font-size: 0.6875rem;
		font-weight: 500;
		line-height: 1.2;
		text-align: center;
	}
	.active .eq-lbl {
		font-weight: 600;
	}
</style>
