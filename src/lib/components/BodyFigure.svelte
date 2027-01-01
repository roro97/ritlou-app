<script lang="ts">
	import type { BodyPart, BodyPartWeights } from '../types';

	let { weights, onchange }: {
		weights: BodyPartWeights;
		onchange: (part: BodyPart, next: 0 | 1 | 2 | 3) => void;
	} = $props();

	const next = [1, 2, 3, 0] as const;
	const parts: BodyPart[] = ['shoulders', 'chest', 'back', 'arms', 'core', 'glutes', 'legs'];
	const views: BodyPart[][] = [
		['shoulders', 'chest', 'arms', 'core', 'legs'],
		['shoulders', 'back', 'arms', 'glutes', 'legs']
	];

	// Paired limbs are drawn once on the left and reflected about the spine.
	const shapes: Record<BodyPart, string> = {
		shoulders: 'M-10 39L-29 46Q-43 50 -42 70L-29 67Q-27 52 -10 39Z',
		chest: 'M-25 65Q-22 52 0 48Q22 52 25 65L21 85Q0 94 -21 85Z',
		back: 'M-25 65Q-22 52 0 44Q22 52 25 65L17 108L20 122Q0 117 -20 122L-17 108Z',
		arms: 'M-42 75L-30 72L-35 105L-48 151Q-50 158 -56 155Q-60 153 -56 142L-49 105Z',
		core: 'M-20 91Q0 99 20 91L17 108L21 133L0 143L-21 133L-17 108Z',
		glutes: 'M-21 127Q0 122 21 127Q30 156 3 154L0 149L-3 154Q-30 156 -21 127Z',
		legs: 'M-22 139L-2 149L-6 204L-10 262L-12 274H-30Q-33 272 -27 267L-21 261Q-28 228 -23 205Q-31 163 -22 139Z'
	};

	const rearLeg = 'M-24 154Q-16 161 -3 159L-6 204L-10 262L-12 274H-30Q-33 272 -27 267L-21 261Q-28 228 -23 205Q-28 176 -24 154Z';

	function cycle(part: BodyPart) {
		onchange(part, next[weights[part]]);
	}
</script>

<div class="figure">
	<svg viewBox="0 0 288 280" role="group" aria-label="Front and back body regions"
		fill="none" stroke-linejoin="round" stroke-linecap="round">
		{#each views as view, i}
			<g transform={`translate(${72 + i * 144} 0)`}>
				<rect class="head" x="-13" y="4" width="26" height="33" rx="13" />
				{#each view as part}
					<g class={['region', weights[part] > 0 && 'on']} role="button" tabindex="0" aria-label={`${i ? 'Back' : 'Front'} view, ${part}, ${weights[part]} of 3`}
						style:--level={`var(--l${weights[part]})`}
						onclick={() => cycle(part)}
						onkeydown={(event) => {
							if (event.key === 'Enter' || event.key === ' ') {
								event.preventDefault();
								if (!event.repeat) cycle(part);
							}
						}}>
						<path d={i && part === 'legs' ? rearLeg : shapes[part]} />
						{#if part === 'shoulders' || part === 'arms' || part === 'legs'}
							<path d={i && part === 'legs' ? rearLeg : shapes[part]} transform="scale(-1 1)" />
						{/if}
					</g>
				{/each}
				{#if i}
					<path class={['spine', weights.back > 0 && 'on', weights.back >= 2 && 'strong']} d="M0 56V116" />
				{/if}
			</g>
		{/each}
	</svg>
	<div class="controls">
		{#each parts as part}
			<button
				type="button"
				class={['pill', weights[part] > 0 && 'active']}
				aria-label={`${part}, ${weights[part]} of 3`}
				onclick={() => cycle(part)}
			>
				{part}
				<span class="meter" aria-hidden="true">
					{#each [1, 2, 3] as level}
						<i class={[weights[part] >= level && 'on']}></i>
					{/each}
				</span>
			</button>
		{/each}
	</div>
</div>

<style>
	.figure {
		/* Level 0 is bare stone; 1-3 deepen the mode accent */
		--l0: #ece7df;
		--l1: color-mix(in srgb, var(--accent) 30%, #fffaf5);
		--l2: color-mix(in srgb, var(--accent) 62%, #fffaf5);
		--l3: var(--accent);
		width: 100%;
		padding: 12px 10px 10px;
		border: 1px solid var(--glass-border);
		border-radius: var(--radius-card);
		background: var(--glass-bg);
		box-shadow: var(--glass-shadow);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-height: 190px;
		margin: 0 auto 10px;
	}
	.head {
		fill: var(--l0);
	}
	.head,
	.region {
		stroke: #8f877f;
		stroke-width: 1.25;
	}
	.region {
		fill: var(--level);
		cursor: pointer;
		touch-action: manipulation;
		transition:
			fill var(--dur-fast) var(--ease),
			stroke var(--dur-fast) var(--ease);
	}
	.region.on {
		stroke: var(--accent-strong);
	}
	.region:focus {
		outline: none;
	}
	.region:focus-visible {
		stroke: var(--fg);
		stroke-width: 2.5;
	}
	.spine {
		stroke: #8f877f;
		stroke-width: 1.25;
		pointer-events: none;
		transition: stroke var(--dur-fast) var(--ease);
	}
	.spine.on {
		stroke: var(--accent-strong);
	}
	.spine.strong {
		stroke: rgba(255, 255, 255, 0.8);
	}
	.controls {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: 6px;
	}
	.pill:nth-child(-n+3) { grid-column: span 4; }
	.pill {
		grid-column: span 3;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6px;
		min-height: 44px;
		padding: 0 10px;
		border-radius: var(--radius-tile);
		background: var(--subtle);
		color: var(--muted);
		font-size: 0.8125rem;
		font-weight: 500;
		letter-spacing: -0.01em;
		text-transform: capitalize;
		user-select: none;
		transition:
			background-color var(--dur-fast) var(--ease),
			color var(--dur-fast) var(--ease),
			transform var(--dur-fast) var(--ease);
	}
	.pill.active {
		background: var(--accent-soft);
		color: var(--fg);
	}
	.pill:active {
		transform: scale(0.97);
	}
	/* Three ticks, so the level never depends on colour alone */
	.meter {
		display: flex;
		flex-shrink: 0;
		gap: 2px;
	}
	.meter i {
		width: 4px;
		height: 12px;
		border-radius: 2px;
		background: rgba(24, 22, 26, 0.13);
		transition: background-color var(--dur-fast) var(--ease);
	}
	.meter i.on {
		background: var(--accent);
	}
	@media (max-width: 520px) {
		.pill {
			flex-direction: column;
			justify-content: center;
			gap: 4px;
			padding: 0 4px;
		}
		.meter i {
			width: 10px;
			height: 4px;
		}
	}
</style>
