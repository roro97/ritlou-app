<script lang="ts">
	import { CURATED_WORKOUTS } from '$lib/data/workouts';
	import type { CuratedWorkout, DurationMinutes } from '$lib/types';

	let {
		onclose,
		onselect
	}: {
		onclose: () => void;
		onselect: (workout: CuratedWorkout) => void;
	} = $props();

	let durationFilter = $state<DurationMinutes | 'all'>('all');
	let query = $state('');

	const durations: (DurationMinutes | 'all')[] = ['all', 10, 15, 25, 45, 60, 90];

	let filtered = $derived(
		CURATED_WORKOUTS.filter((w) => {
			if (durationFilter !== 'all' && w.duration !== durationFilter) return false;
			if (query.trim()) {
				const q = query.trim().toLowerCase();
				return (
					w.title.toLowerCase().includes(q) ||
					w.focus.toLowerCase().includes(q) ||
					w.description.toLowerCase().includes(q) ||
					w.equipment.some((e) => e.toLowerCase().includes(q))
				);
			}
			return true;
		})
	);
</script>

<div class="cat-page">
	<header class="top-bar">
		<button type="button" class="back-btn" onclick={onclose}>← Back</button>
		<h1 class="heading">Catalogue ({CURATED_WORKOUTS.length})</h1>
	</header>

	<div class="controls">
		<input
			type="search"
			class="search-input"
			placeholder="Search workouts, focus, equipment..."
			bind:value={query}
		/>
		<div class="dur-row">
			{#each durations as d}
				<button
					type="button"
					class={['dur-chip', durationFilter === d && 'active']}
					onclick={() => (durationFilter = d)}
				>
					{d === 'all' ? 'All' : `${d}m`}
				</button>
			{/each}
		</div>
	</div>

	<div class="count-line">{filtered.length} workouts</div>

	<div class="list">
		{#each filtered as w (w.id)}
			<article class="card">
				<div class="card-top">
					<span class="meta-tag">{w.duration} min · L{w.intensity}</span>
					<span class="meta-eq">{w.equipment.join(', ')}</span>
				</div>
				<h2 class="card-title">{w.title}</h2>
				<p class="card-desc">{w.description}</p>
				<div class="card-foot">
					<span class="focus-tag">{w.focus}</span>
					<button type="button" class="start-sm" onclick={() => onselect(w)}>Start →</button>
				</div>
			</article>
		{/each}
	</div>
</div>

<style>
	.cat-page {
		width: 100%;
		max-width: var(--max-w, 440px);
		margin: 0 auto;
		padding: 16px 18px 48px;
		min-height: 100dvh;
		color: var(--fg, #1e1c24);
	}
	.top-bar {
		position: sticky;
		top: calc(8px + env(safe-area-inset-top, 0px));
		z-index: 5;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 8px;
		padding: 6px;
		margin-bottom: 16px;
		border-radius: var(--radius-pill, 999px);
		background: var(--glass-bg, rgba(255, 255, 255, 0.56));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow:
			var(--glass-shadow, 0 8px 28px rgba(80, 50, 40, 0.1)),
			var(--glass-inset, inset 0 1px 0 rgba(255, 255, 255, 0.9));
	}
	.back-btn {
		justify-self: start;
		min-height: 44px;
		padding: 0 16px;
		border-radius: var(--radius-pill, 999px);
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.78));
		font-size: 0.875rem;
		font-weight: 500;
	}
	.heading {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}
	.controls {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-bottom: 14px;
	}
	.search-input {
		width: 100%;
		height: 48px;
		padding: 0 18px;
		-webkit-appearance: none;
		appearance: none;
		border-radius: var(--radius-pill, 999px);
		background: var(--glass-bg, rgba(255, 255, 255, 0.56));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow:
			0 2px 8px rgba(80, 50, 40, 0.07),
			inset 0 1px 0 rgba(255, 255, 255, 0.9);
		color: inherit;
		font-family: inherit;
		font-size: 1rem;
	}
	.search-input::placeholder {
		color: var(--muted, #6d6a75);
		opacity: 1;
	}
	.search-input:focus {
		outline: 2px solid var(--accent, #df5f3a);
		outline-offset: 2px;
	}
	.dur-row {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 6px;
	}
	.dur-chip {
		height: 40px;
		font-size: 0.75rem;
		font-weight: 600;
		border-radius: var(--radius-pill, 999px);
		background: var(--glass-bg, rgba(255, 255, 255, 0.56));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow:
			0 2px 8px rgba(80, 50, 40, 0.07),
			inset 0 1px 0 rgba(255, 255, 255, 0.9);
		transition: background-color 180ms ease, color 180ms ease, transform 120ms ease;
	}
	.dur-chip.active {
		background: var(--accent, #df5f3a);
		border-color: rgba(255, 255, 255, 0.45);
		color: #fff;
	}
	.dur-chip:active,
	.start-sm:active {
		transform: scale(0.96);
	}
	.count-line {
		font-size: 0.8125rem;
		color: var(--muted, #6d6a75);
		margin: 0 4px 10px;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	/* No live blur on list cards: dozens of backdrop-filters make phone scrolling stutter. */
	.card {
		padding: 16px;
		border-radius: 22px;
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.78));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		box-shadow:
			var(--glass-shadow, 0 8px 28px rgba(80, 50, 40, 0.1)),
			var(--glass-inset, inset 0 1px 0 rgba(255, 255, 255, 0.9));
	}
	.card-top {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		font-size: 0.75rem;
		color: var(--muted, #6d6a75);
		margin-bottom: 6px;
	}
	.meta-tag {
		flex-shrink: 0;
		font-weight: 600;
	}
	.meta-eq {
		text-align: right;
	}
	.card-title {
		margin: 0 0 4px;
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: -0.015em;
	}
	.card-desc {
		margin: 0 0 12px;
		font-size: 0.84rem;
		color: var(--muted, #6d6a75);
		line-height: 1.45;
	}
	.card-foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
	}
	.focus-tag {
		font-size: 0.75rem;
		font-weight: 500;
		padding: 4px 10px;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent-soft, rgba(223, 95, 58, 0.14));
	}
	.start-sm {
		flex-shrink: 0;
		height: 40px;
		padding: 0 18px;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #df5f3a);
		color: #fff;
		font-size: 0.8125rem;
		font-weight: 600;
		box-shadow:
			0 4px 12px var(--accent-soft, rgba(223, 95, 58, 0.14)),
			inset 0 1px 0 rgba(255, 255, 255, 0.4);
		transition: transform 120ms ease;
	}
</style>
