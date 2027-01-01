<script lang="ts">
	import type { CompletedReset, ResetSettings } from '$lib/types';

	let {
		history,
		onclose,
		onrepeat,
		ondelete,
		onclear
	}: {
		history: CompletedReset[];
		onclose: () => void;
		onrepeat: (settings: ResetSettings) => void;
		ondelete: (id: string) => void;
		onclear: () => void;
	} = $props();

	function formatDate(iso: string): string {
		try {
			const d = new Date(iso);
			return d.toLocaleDateString(undefined, {
				month: 'short',
				day: 'numeric',
				hour: '2-digit',
				minute: '2-digit'
			});
		} catch {
			return iso;
		}
	}

	let totalMinutes = $derived(
		Math.round(history.reduce((sum, item) => sum + item.actualDurationSec, 0) / 60)
	);
</script>

<div class="history-page">
	<header class="top-bar">
		<button type="button" class="back-btn" onclick={onclose}>← Back</button>
		<h1 class="heading">History</h1>
		{#if history.length > 0}
			<button type="button" class="clear-btn" onclick={onclear}>Clear</button>
		{/if}
	</header>

	<div class="summary-strip">
		<div class="stat">
			<span class="stat-val">{history.length}</span>
			<span class="stat-lbl">Resets</span>
		</div>
		<div class="stat">
			<span class="stat-val">{totalMinutes}</span>
			<span class="stat-lbl">Minutes</span>
		</div>
	</div>

	{#if history.length === 0}
		<div class="empty">
			<p>No completed resets yet.</p>
			<p class="muted">Finished sessions are saved locally on this device.</p>
		</div>
	{:else}
		<div class="list">
			{#each history as item (item.id)}
				<article class={['card', item.mode]}>
					<div class="card-top">
						<span class="badge">{item.mode}</span>
						<span class="date">{formatDate(item.completedAt)}</span>
					</div>
					<h2 class="card-title">{item.title}</h2>
					<div class="card-meta">
						{item.durationMin} min · {item.stepsCompleted}/{item.totalSteps} steps
					</div>
					<div class="card-actions">
						<button
							type="button"
							class="repeat-btn"
							onclick={() => onrepeat(item.settingsSnapshot)}
						>
							Repeat
						</button>
						<button type="button" class="del-btn" onclick={() => ondelete(item.id)}>
							Remove
						</button>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</div>

<style>
	.history-page {
		width: 100%;
		max-width: var(--max-w, 440px);
		margin: 0 auto;
		padding: 16px 18px 40px;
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
	.clear-btn {
		justify-self: end;
		min-height: 44px;
		padding: 0 16px;
		border-radius: var(--radius-pill, 999px);
		font-size: 0.8125rem;
		color: var(--muted, #6d6a75);
	}
	.clear-btn:hover,
	.del-btn:hover {
		color: var(--fg, #1e1c24);
	}
	.summary-strip {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin-bottom: 16px;
		border-radius: var(--radius-card, 24px);
		background: var(--glass-bg, rgba(255, 255, 255, 0.56));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow:
			var(--glass-shadow, 0 8px 28px rgba(80, 50, 40, 0.1)),
			var(--glass-inset, inset 0 1px 0 rgba(255, 255, 255, 0.9));
	}
	.stat {
		padding: 14px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}
	.stat:first-child {
		border-right: 1px solid var(--glass-border-subtle, rgba(34, 32, 38, 0.08));
	}
	.stat-val {
		font-size: 1.625rem;
		font-weight: 600;
		letter-spacing: -0.03em;
		color: var(--accent, #df5f3a);
	}
	.stat-lbl {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--muted, #6d6a75);
	}
	.empty {
		padding: 40px 20px;
		text-align: center;
		border-radius: var(--radius-card, 24px);
		background: var(--glass-bg, rgba(255, 255, 255, 0.56));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		box-shadow:
			var(--glass-shadow, 0 8px 28px rgba(80, 50, 40, 0.1)),
			var(--glass-inset, inset 0 1px 0 rgba(255, 255, 255, 0.9));
	}
	.empty p {
		margin: 0 0 6px;
	}
	.muted {
		color: var(--muted, #6d6a75);
		font-size: 0.875rem;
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
	.workout {
		--mode-ink: #a63c1b;
		--mode-soft: rgba(223, 95, 58, 0.16);
	}
	.stretch {
		--mode-ink: #1f5b68;
		--mode-soft: rgba(43, 117, 133, 0.16);
	}
	.yoga {
		--mode-ink: #1f6654;
		--mode-soft: rgba(46, 133, 110, 0.16);
	}
	.meditation {
		--mode-ink: #5449a0;
		--mode-soft: rgba(108, 97, 184, 0.16);
	}
	.card-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 8px;
	}
	.badge {
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: capitalize;
		padding: 3px 10px;
		border-radius: var(--radius-pill, 999px);
		background: var(--mode-soft);
		color: var(--mode-ink);
	}
	.date {
		font-size: 0.75rem;
		color: var(--muted, #6d6a75);
	}
	.card-title {
		margin: 0 0 4px;
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: -0.015em;
	}
	.card-meta {
		font-size: 0.8125rem;
		color: var(--muted, #6d6a75);
		margin-bottom: 12px;
	}
	.card-actions {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.repeat-btn {
		min-height: 40px;
		padding: 0 18px;
		border-radius: var(--radius-pill, 999px);
		background: var(--mode-soft);
		color: var(--mode-ink);
		font-size: 0.8125rem;
		font-weight: 600;
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
		transition: transform 120ms ease;
	}
	.repeat-btn:active {
		transform: scale(0.96);
	}
	.del-btn {
		min-height: 40px;
		padding: 0 8px;
		font-size: 0.75rem;
		color: var(--muted, #6d6a75);
	}
</style>
