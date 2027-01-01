<script lang="ts">
	import type { SessionStep } from '$lib/types';

	let {
		step,
		open,
		onclose
	}: {
		step: SessionStep | null;
		open: boolean;
		onclose: () => void;
	} = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) onclose();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open && step}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="backdrop" onclick={onclose}>
		<div class="sheet" onclick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" tabindex="-1">
			<div class="sheet-head">
				<div>
					<h2 class="sheet-title">{step.title}</h2>
					{#if step.subtitle}
						<p class="sheet-sub">{step.subtitle}</p>
					{/if}
				</div>
				<button type="button" class="close-btn" onclick={onclose} aria-label="Close">✕</button>
			</div>

			<p class="desc">{step.description}</p>

			{#if step.cues.length > 0}
				<div class="block">
					<div class="section-label">Key Cues</div>
					<ul class="cue-list">
						{#each step.cues as cue}
							<li>{cue}</li>
						{/each}
					</ul>
				</div>
			{/if}

			{#if step.breathing}
				<div class="block">
					<div class="section-label">Breathing</div>
					<p class="meta">{step.breathing}</p>
				</div>
			{/if}

			{#if step.propNote}
				<div class="block">
					<div class="section-label">Props & Modification</div>
					<p class="meta">{step.propNote}</p>
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	/* Tint only: a backdrop-filter here would stop the sheet from blurring the page. */
	.backdrop {
		position: fixed;
		inset: 0;
		background: rgba(58, 40, 36, 0.28);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		z-index: 50;
		padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px));
		animation: fade 180ms ease;
	}
	@media (min-width: 600px) {
		.backdrop {
			align-items: center;
		}
	}
	.sheet {
		width: 100%;
		max-width: 440px;
		max-height: 82dvh;
		overflow-y: auto;
		padding: 22px;
		color: var(--fg, #1e1c24);
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.78));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		border-radius: 28px;
		-webkit-backdrop-filter: blur(28px) saturate(190%);
		backdrop-filter: blur(28px) saturate(190%);
		box-shadow:
			0 24px 60px rgba(58, 40, 36, 0.24),
			inset 0 1px 0 rgba(255, 255, 255, 0.95);
		animation: rise 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	@keyframes fade {
		from { opacity: 0; }
	}
	@keyframes rise {
		from { transform: translateY(24px); }
	}
	@media (prefers-reduced-motion: reduce) {
		.backdrop,
		.sheet {
			animation: none;
		}
	}
	.sheet-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 12px;
		margin-bottom: 14px;
	}
	.sheet-title {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.sheet-sub {
		margin: 2px 0 0;
		font-size: 0.8125rem;
		color: var(--muted, #6d6a75);
	}
	.close-btn {
		width: 44px;
		height: 44px;
		margin: -6px -6px 0 0;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		font-size: 0.875rem;
		color: var(--muted, #6d6a75);
		border-radius: 50%;
		background: var(--glass-bg, rgba(255, 255, 255, 0.56));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.8));
		box-shadow:
			0 2px 8px rgba(80, 50, 40, 0.07),
			inset 0 1px 0 rgba(255, 255, 255, 0.9);
		transition: transform 120ms ease;
	}
	.close-btn:active {
		transform: scale(0.92);
	}
	.desc {
		margin: 0 0 16px;
		font-size: 0.9375rem;
		line-height: 1.5;
	}
	.block {
		margin-top: 14px;
		padding-top: 12px;
		border-top: 1px solid var(--glass-border-subtle, rgba(34, 32, 38, 0.08));
	}
	.cue-list {
		margin: 6px 0 0;
		padding: 0;
		list-style: none;
		font-size: 0.875rem;
		line-height: 1.55;
	}
	.cue-list li {
		position: relative;
		padding-left: 18px;
		margin-bottom: 6px;
	}
	.cue-list li::before {
		content: '';
		position: absolute;
		left: 2px;
		top: 0.5em;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--accent, #df5f3a);
		box-shadow: 0 0 0 3px var(--accent-soft, rgba(223, 95, 58, 0.14));
	}
	.meta {
		margin: 4px 0 0;
		font-size: 0.875rem;
		line-height: 1.5;
	}
</style>
