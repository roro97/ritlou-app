<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		variant = 'glass',
		active,
		disabled = false,
		ariaLabel,
		title,
		onclick,
		class: className = '',
		children
	}: {
		variant?: 'primary' | 'glass' | 'icon';
		/** Leave unset for plain actions; true/false marks the button as a toggle. */
		active?: boolean;
		disabled?: boolean;
		ariaLabel?: string;
		title?: string;
		onclick?: () => void;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<button
	type="button"
	class={['glass-btn', variant, active && 'active', className]}
	{disabled}
	{title}
	aria-label={ariaLabel}
	aria-pressed={active}
	onclick={() => onclick?.()}
>
	{@render children()}
</button>

<style>
	.glass-btn {
		min-height: 44px;
		padding: 0 18px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		flex-shrink: 0;
		border: 1px solid var(--glass-border);
		border-radius: var(--radius-pill);
		background: var(--glass-bg);
		color: var(--fg);
		font-size: 0.9375rem;
		font-weight: 500;
		letter-spacing: -0.01em;
		box-shadow: var(--glass-thumb-shadow);
		user-select: none;
		transition:
			background-color var(--dur-fast) var(--ease),
			border-color var(--dur-fast) var(--ease),
			color var(--dur-fast) var(--ease),
			box-shadow var(--dur-fast) var(--ease),
			transform var(--dur-fast) var(--ease);
	}
	.icon {
		width: 44px;
		height: 44px;
		padding: 0;
	}
	/* Toggled on: tinted and flush, so it reads as pressed in */
	.active {
		border-color: transparent;
		background: var(--accent-soft);
		color: var(--accent-strong);
		box-shadow: none;
	}
	.primary {
		min-height: 54px;
		padding: 0 28px;
		border-color: transparent;
		background: var(--accent) border-box;
		color: #ffffff;
		font-size: 1.0625rem;
		font-weight: 600;
		box-shadow:
			0 1px 2px rgba(24, 22, 26, 0.14),
			inset 0 1px 0 rgba(255, 255, 255, 0.2);
	}
	.glass-btn:active:not(:disabled) {
		transform: scale(0.97);
	}
	.primary:active:not(:disabled) {
		transform: scale(0.98);
		background-color: var(--accent-strong);
	}
	.glass-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	@media (hover: hover) {
		.glass-btn:hover:not(:disabled, .primary, .active) {
			background: var(--glass-bg-strong);
		}
		.primary:hover:not(:disabled) {
			background-color: var(--accent-strong);
		}
	}
</style>
