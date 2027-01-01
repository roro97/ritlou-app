<script lang="ts">
	import { onMount } from 'svelte';
	import type { ResetMode } from '$lib/types';
	import { MODE_PLAYLISTS, type MusicService } from '$lib/data/playlists';

	const STORAGE_KEY = 'ritlou.musicService.v1';

	let {
		mode,
		onopenExternal
	}: {
		mode: ResetMode;
		onopenExternal?: () => void;
	} = $props();

	let open = $state(false);
	let service = $state<MusicService>('appleMusic');

	onMount(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved === 'spotify' || saved === 'appleMusic') {
				service = saved;
			}
		} catch {
			// Ignore storage errors
		}
	});

	function setService(next: MusicService) {
		service = next;
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// Ignore
		}
	}

	let playlists = $derived(MODE_PLAYLISTS[mode][service]);
</script>

<div class="music-picker">
	<button
		type="button"
		class={['music-trigger', open && 'open']}
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<span class="trigger-left">
			<svg
				viewBox="0 0 24 24"
				width="15"
				height="15"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M9 18V5l12-2v13" />
				<circle cx="6" cy="18" r="3" />
				<circle cx="18" cy="16" r="3" />
			</svg>
			<span class="trigger-title">Music</span>
			<span class="trigger-sub">Play in {service === 'spotify' ? 'Spotify' : 'Apple Music'}</span>
		</span>
		<span class="chev" aria-hidden="true">{open ? '−' : '+'}</span>
	</button>

	{#if open}
		<div class="music-panel">
			<div class="service-tabs" role="tablist" aria-label="Music service">
				<button
					type="button"
					role="tab"
					aria-selected={service === 'appleMusic'}
					class={['svc-btn', service === 'appleMusic' && 'active']}
					onclick={() => setService('appleMusic')}
				>
					Apple Music
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={service === 'spotify'}
					class={['svc-btn', service === 'spotify' && 'active']}
					onclick={() => setService('spotify')}
				>
					Spotify
				</button>
			</div>

			<div class="playlist-list">
				{#each playlists as pl (pl.url)}
					<a
						href={pl.url}
						target="_blank"
						rel="noopener noreferrer"
						class="playlist-row"
						onclick={() => onopenExternal?.()}
					>
						<span class="pl-copy">
							<span class="pl-title">{pl.title}</span>
							<span class="pl-vibe">{pl.vibe}</span>
						</span>
						<span class="pl-arrow" aria-hidden="true">↗</span>
					</a>
				{/each}
			</div>

			<p class="music-tip">Opens in your music app — hit play, then switch back to ritlou.</p>
		</div>
	{/if}
</div>

<style>
	.music-picker {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.music-trigger {
		width: 100%;
		min-height: 42px;
		padding: 0 14px;
		border-radius: var(--radius-pill);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		background: var(--glass-bg);
		border: 1px solid var(--glass-border-subtle);
		box-shadow: var(--glass-inset);
		color: var(--fg);
		transition:
			background var(--dur-fast) var(--ease-out),
			border-color var(--dur-fast) var(--ease-out);
	}
	.music-trigger.open {
		background: var(--glass-bg-strong);
		border-color: var(--glass-border);
	}
	.trigger-left {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.trigger-title {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--fg);
	}
	.trigger-sub {
		font-size: 0.76rem;
		color: var(--muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.chev {
		font-size: 1rem;
		font-weight: 500;
		color: var(--muted);
		line-height: 1;
	}
	.music-panel {
		padding: 10px;
		border-radius: 20px;
		background: var(--glass-bg-strong);
		border: 1px solid var(--glass-border);
		box-shadow: var(--glass-shadow), var(--glass-inset);
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.service-tabs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
		padding: 3px;
		border-radius: var(--radius-pill);
		background: var(--track-bg, rgba(34, 32, 38, 0.055));
	}
	.svc-btn {
		min-height: 34px;
		border-radius: var(--radius-pill);
		font-size: 0.78rem;
		font-weight: 500;
		color: var(--muted);
		transition:
			background var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out),
			box-shadow var(--dur-fast) var(--ease-out);
	}
	.svc-btn.active {
		background: #ffffff;
		color: var(--fg);
		font-weight: 600;
		box-shadow: 0 1px 3px rgba(30, 28, 36, 0.1);
	}
	.playlist-list {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.playlist-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 9px 11px;
		border-radius: 13px;
		text-decoration: none;
		color: var(--fg);
		background: rgba(255, 255, 255, 0.55);
		border: 1px solid var(--glass-border-subtle);
		transition:
			background var(--dur-fast) var(--ease-out),
			border-color var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	.playlist-row:hover {
		background: #ffffff;
		border-color: var(--accent);
	}
	.playlist-row:active {
		transform: scale(0.985);
	}
	.pl-copy {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	.pl-title {
		font-size: 0.84rem;
		font-weight: 600;
		color: var(--fg);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.pl-vibe {
		font-size: 0.72rem;
		color: var(--muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.pl-arrow {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--accent-strong);
		flex-shrink: 0;
	}
	.music-tip {
		margin: 2px 4px 0;
		font-size: 0.7rem;
		color: var(--muted);
		text-align: center;
	}
</style>
