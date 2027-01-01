<script lang="ts">
	import type { GeneratedSession, SessionStep } from '$lib/types';
	import { getStepIllustration } from '$lib/svgs';
	import GlassButton from './glass/GlassButton.svelte';

	/*
	 * A logline (thesephist.com/posts/loglines) beside the exercises: a scrollbar on which time runs at a constant scale,
	 * so a dense flow, the rests of a circuit and a long Savasana look like that. The framed window is what is on screen
	 * in the list; press or drag the rail to go there.
	 */
	let {
		session,
		onshuffle,
		onselectStep,
		onstart
	}: {
		session: GeneratedSession;
		onshuffle: () => void;
		onselectStep: (step: SessionStep) => void;
		onstart: () => void;
	} = $props();

	/** Distance of the sticky rail from the top of the screen. */
	const TOP = 14;
	/** Space kept below the last card for the sticky Start button's margins. */
	const DOCK_GAP = 30;
	const TICK_MINUTES = [1, 2, 5, 10, 15, 30];
	/** How long a mouse rests on a card before its details open. */
	const HOVER_MS = 600;

	let spins = $state(0);

	// ----------------------------------------------------------------- the data

	let rows = $derived.by(() => {
		let startSec = 0;
		return session.steps.map((step) => {
			const art = getStepIllustration(step.svgId);
			const stacked = art.viewBox === '0 0 200 220';
			const row = {
				step,
				markup: art.markup,
				// The second of two frames reaches a little below its own box.
				viewBox: stacked ? '0 -2 200 234' : art.viewBox,
				startSec,
				stacked,
				side: step.side === 'left' ? 'L' : step.side === 'right' ? 'R' : ''
			};
			startSec += step.durationSec + step.restAfterSec;
			return row;
		});
	});

	let total = $derived(Math.max(1, session.totalDurationSec));

	let ticks = $derived.by(() => {
		const minutes = total / 60;
		const every = TICK_MINUTES.find((m) => minutes / m <= 6) ?? 60;
		return Array.from({ length: Math.floor(minutes / every) + 1 }, (_, i) => i * every);
	});

	const percent = (sec: number) => `${(sec / total) * 100}%`;
	const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));

	/** The step a moment belongs to, its rest included. */
	function rowAt(sec: number): number {
		let i = rows.length - 1;
		while (i > 0 && rows[i].startSec > sec) i--;
		return i;
	}
	const rowSec = (i: number) => (rows[i + 1]?.startSec ?? total) - rows[i].startSec;

	function clock(totalSec: number): string {
		const sec = Math.round(totalSec);
		const h = Math.floor(sec / 3600);
		const m = Math.floor((sec % 3600) / 60);
		const s = String(sec % 60).padStart(2, '0');
		return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
	}

	function phaseColor(phase: string): string {
		return `var(--phase-${phase.replaceAll('_', '-')}, var(--accent))`;
	}

	function shuffle() {
		spins += 1;
		onshuffle();
	}

	// ------------------------------------------------------ following the list

	let list = $state<HTMLElement>();
	let dock = $state<HTMLElement>();
	/** Where each card begins below the top of the list, and at the end where the list does. */
	let edges: number[] = [];
	/** What of the session is on screen, in seconds. */
	let shown = $state.raw({ from: 0, to: 0 });

	/** List position to time and back; both run evenly within a card. */
	function secAt(y: number): number {
		let i = rows.length - 1;
		while (i > 0 && edges[i] > y) i--;
		const part = clamp((y - edges[i]) / Math.max(1, edges[i + 1] - edges[i]), 0, 1);
		return rows[i].startSec + part * rowSec(i);
	}
	function placeOf(sec: number): number {
		const i = rowAt(sec);
		const part = clamp((sec - rows[i].startSec) / Math.max(1, rowSec(i)), 0, 1);
		return edges[i] + part * (edges[i + 1] - edges[i]);
	}

	function look() {
		if (!list || !dock || !rows.length || edges.length !== rows.length + 1) return;
		const { top } = list.getBoundingClientRect();
		const bottom = Math.min(innerHeight, dock.getBoundingClientRect().top);
		shown = { from: secAt(TOP - top), to: secAt(bottom - top) };
	}

	let looking = 0;
	function onscroll() {
		clearTimeout(resting);
		looking ||= requestAnimationFrame(() => {
			looking = 0;
			look();
		});
	}

	$effect(() => {
		const el = list;
		if (!el) return;
		void rows;
		const measure = () => {
			const box = el.getBoundingClientRect();
			edges = [...el.children].map((li) => li.getBoundingClientRect().top - box.top);
			edges.push(box.height);
			look();
		};
		// Also reports once as soon as it observes.
		const seen = new ResizeObserver(measure);
		seen.observe(el);
		return () => seen.disconnect();
	});

	$effect(() => () => {
		cancelAnimationFrame(looking);
		cancelAnimationFrame(travelling);
		clearTimeout(resting);
	});

	// ------------------------------------------------------- pointing and going

	let scale: HTMLElement;
	let track: HTMLElement;
	let pointer = $state.raw<{ sec: number; lift: number } | null>(null);
	/** The card pointed at, marked in the list and on the rail. */
	let hot = $state<number | null>(null);
	let dragging = $state(false);
	/** Where the track stood on screen when the drag began. */
	let origin = { top: 0, height: 1 };

	let current = $derived(clamp(hot ?? rowAt(shown.from), 0, Math.max(0, rows.length - 1)));

	let tip = $derived.by(() => {
		if (!pointer || !rows.length) return null;
		const row = rows[rowAt(pointer.sec)];
		const resting = pointer.sec > row.startSec + row.step.durationSec;
		return { time: clock(pointer.sec), title: resting ? 'Rest' : row.step.title };
	});

	let travelling = 0;
	let target = 0;
	/** Scroll a moment to a third down the screen, one step a frame however many moves come in between. */
	function travel(sec: number) {
		if (!list || !dock || edges.length !== rows.length + 1) return;
		const listTop = scrollY + list.getBoundingClientRect().top;
		const first = listTop - TOP;
		const last = Math.max(
			first,
			listTop + edges[rows.length] - (innerHeight - dock.offsetHeight - DOCK_GAP)
		);
		const end = document.documentElement.scrollHeight - innerHeight;
		target = clamp(clamp(listTop + placeOf(sec) - innerHeight / 3, first, last), 0, end);
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const step = () => {
			const left = target - scrollY;
			const next = still || Math.abs(left) < 2 ? target : scrollY + left * 0.3;
			const before = scrollY;
			window.scrollTo({ top: next, behavior: 'instant' });
			travelling = next === target || scrollY === before ? 0 : requestAnimationFrame(step);
		};
		travelling ||= requestAnimationFrame(step);
	}

	function point(e: PointerEvent): number {
		const box = dragging ? origin : track.getBoundingClientRect();
		const sec = clamp((e.clientY - box.top) / box.height, 0, 1) * total;
		// Beside a mouse, but above a finger.
		pointer = { sec, lift: e.pointerType === 'mouse' ? 0 : 40 };
		hot = rowAt(sec);
		return sec;
	}

	/**
	 * While it is dragged the rail is fixed where it stood. Left sticky it could move with the page it scrolls, and the
	 * same finger would mean another time with every step.
	 */
	function hold(on: boolean) {
		if (on) {
			const box = scale.getBoundingClientRect();
			const { top, height } = track.getBoundingClientRect();
			origin = { top, height: Math.max(1, height) };
			Object.assign(scale.style, {
				position: 'fixed',
				inset: 'auto',
				top: `${box.top}px`,
				left: `${box.left}px`,
				width: `${box.width}px`,
				height: `${box.height}px`
			});
		} else scale.removeAttribute('style');
		dragging = on;
	}

	function down(e: PointerEvent) {
		if (e.button || dragging || !rows.length) return;
		scale.setPointerCapture(e.pointerId);
		hold(true);
		travel(point(e));
	}
	function move(e: PointerEvent) {
		if (!rows.length) return;
		const sec = point(e);
		if (dragging) travel(sec);
	}
	function up(e: PointerEvent) {
		if (!dragging) return;
		hold(false);
		if (e.pointerType !== 'mouse') leave();
	}
	function leave() {
		if (dragging) return;
		pointer = null;
		hot = null;
	}
	function cancel() {
		if (dragging) hold(false);
		leave();
	}

	function onkeydown(e: KeyboardEvent) {
		const to = {
			ArrowDown: current + 1,
			ArrowRight: current + 1,
			ArrowUp: current - 1,
			ArrowLeft: current - 1,
			Home: 0,
			End: rows.length - 1
		}[e.key];
		if (to === undefined || !rows.length) return;
		e.preventDefault();
		hot = clamp(to, 0, rows.length - 1);
		pointer = { sec: rows[hot].startSec, lift: 0 };
		travel(rows[hot].startSec);
	}

	// --------------------------------------------------------------- the cards

	let resting: ReturnType<typeof setTimeout> | undefined;
	/**
	 * Closing the details leaves the mouse on some card. That one stays quiet until the mouse has been on another, or the
	 * details would open again at once.
	 */
	let hushed = false;
	let quiet = -1;

	function select(step: SessionStep) {
		clearTimeout(resting);
		hushed = true;
		onselectStep(step);
	}
	function enterCard(e: PointerEvent, i: number) {
		if (e.pointerType !== 'mouse') return;
		hot = i;
		quiet = hushed ? i : -1;
		hushed = false;
	}
	function moveCard(e: PointerEvent, i: number) {
		// Cards that scroll past under a still mouse do not count.
		if (e.pointerType !== 'mouse' || e.buttons || hushed || quiet === i) return;
		if (!e.movementX && !e.movementY) return;
		clearTimeout(resting);
		resting = setTimeout(() => select(rows[i].step), HOVER_MS);
	}
	function leaveCard() {
		clearTimeout(resting);
		hot = null;
	}
</script>

<svelte:window {onscroll} onresize={onscroll} />

<section class="preview" aria-label="Session preview">
	<header class="head">
		<span class="total">
			{Math.round(session.totalDurationSec / 60)} min · {rows.length}<span class="sr">&nbsp;steps</span>
		</span>
		<GlassButton
			variant="icon"
			class="timeline-shuffle"
			ariaLabel="Shuffle session"
			title="Shuffle"
			onclick={shuffle}
		>
			<svg
				class="shuffle-icon"
				style:transform="rotate({spins * 180}deg)"
				viewBox="0 0 24 24"
				width="18"
				height="18"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M3 7h3.5c1.6 0 3 .8 3.9 2.1l3.2 5.8c.9 1.3 2.3 2.1 3.9 2.1H21" />
				<path d="M3 17h3.5c1.6 0 3-.8 3.9-2.1M13.6 9.1C14.5 7.8 15.9 7 17.5 7H21" />
				<path d="m18 4 3 3-3 3M18 14l3 3-3 3" />
			</svg>
		</GlassButton>
	</header>

	<div class="loglines">
		<div class="rail">
			<div
				class="scale"
				bind:this={scale}
				role="slider"
				tabindex="0"
				aria-label="Session timeline"
				aria-orientation="vertical"
				aria-valuemin={0}
				aria-valuemax={Math.max(0, rows.length - 1)}
				aria-valuenow={current}
				aria-valuetext={rows[current]
					? `${clock(rows[current].startSec)}, ${rows[current].step.title}`
					: undefined}
				{onkeydown}
				onblur={leave}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={cancel}
				onpointerleave={leave}
			>
				<div class="track" bind:this={track}>
					{#each ticks as minute (minute)}
						<span class="tick" style:top={percent(minute * 60)}>{minute}m</span>
					{/each}
					<div class="lane">
						{#each rows as row, i (i)}
							<span
								class={['block', hot === i && 'hot']}
								style:top={percent(row.startSec)}
								style:height={percent(row.step.durationSec)}
								style:background-color={phaseColor(row.step.phase)}
							></span>
						{/each}
						<span
							class="window"
							style:top={percent(shown.from)}
							style:height={percent(shown.to - shown.from)}
						></span>
						{#if pointer}
							<span class="needle" style:top={percent(pointer.sec)}></span>
						{/if}
					</div>
					{#if pointer && tip}
						<div
							class="tip"
							style:top="max(0px, calc({percent(pointer.sec)} - {pointer.lift}px))"
							aria-hidden="true"
						>
							{tip.time} · {tip.title}
						</div>
					{/if}
				</div>
			</div>
		</div>

		{#key session.id}
			<ol class="list" bind:this={list}>
				{#each rows as row, i (i)}
					<li>
						<button
							type="button"
							class={['card', hot === i && 'hot']}
							style:--phase={phaseColor(row.step.phase)}
							title={row.step.title}
							aria-label={row.step.title}
							onclick={() => select(row.step)}
							onpointerenter={(e) => enterCard(e, i)}
							onpointermove={(e) => moveCard(e, i)}
							onpointerleave={leaveCard}
						>
							<span class="badges">
								<span class="pill">{clock(row.step.durationSec)}</span>
								{#if row.side}<span class="pill side">{row.side}</span>{/if}
							</span>
							{#if row.step.restAfterSec > 0}
								<span class="rest">+{row.step.restAfterSec}s</span>
							{/if}
							<svg class={['art', row.stacked && 'stacked']} viewBox={row.viewBox} aria-hidden="true">
								{@html row.markup}
							</svg>
							<span class="caption">{row.step.title}</span>
						</button>
					</li>
				{/each}
			</ol>
		{/key}
	</div>

	<div class="dock" bind:this={dock}>
		<GlassButton variant="primary" class="timeline-start" onclick={onstart}>
			<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
				<path d="M8 5.3c0-1 1.1-1.6 2-1.1l10 6.7c.8.5.8 1.7 0 2.2l-10 6.7c-.9.5-2-.1-2-1.1z" />
			</svg>
			Start
		</GlassButton>
	</div>
</section>

<style>
	.preview {
		width: 100%;
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 10px;
	}
	.total {
		font-size: 0.8125rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.head :global(.timeline-shuffle) {
		box-shadow: var(--glass-inset);
	}
	.shuffle-icon {
		transition: transform 480ms var(--spring);
	}

	.loglines {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr);
		gap: 10px;
	}

	/* Holds the place while the scale inside it is fixed during a drag. */
	.rail {
		position: sticky;
		top: 14px;
		z-index: 4;
		align-self: start;
		height: clamp(260px, 68dvh, 520px);
	}
	.scale {
		position: absolute;
		inset: 0;
		border-radius: 8px;
		cursor: pointer;
		/* A finger on it moves through time, not the page. */
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	.scale:focus-visible {
		outline: 2px solid var(--accent-strong);
		outline-offset: 2px;
	}
	/* Inset by half a label, so that the first and last minute fit. */
	.track {
		position: absolute;
		inset: 7px 0;
	}
	.tick {
		position: absolute;
		left: 0;
		width: 22px;
		padding-right: 4px;
		transform: translateY(-50%);
		text-align: right;
		font-size: 9px;
		line-height: 1;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
		pointer-events: none;
	}
	.lane {
		position: absolute;
		inset: 0 3px 0 22px;
		border-radius: 3px;
		background: var(--subtle);
	}
	.block {
		position: absolute;
		left: 4px;
		right: 4px;
		min-height: 1px;
		border-radius: 1px;
		/* A hairline between steps without a rest. */
		box-shadow: inset 0 -0.5px 0 rgba(255, 255, 255, 0.75);
		opacity: 0.85;
	}
	.block.hot {
		left: 1px;
		right: 1px;
		opacity: 1;
	}
	.window {
		position: absolute;
		left: -2px;
		right: -2px;
		min-height: 8px;
		border: 1.5px solid color-mix(in srgb, var(--fg) 55%, transparent);
		border-radius: 6px;
		background: rgba(255, 255, 255, 0.3);
		pointer-events: none;
	}
	.needle {
		position: absolute;
		left: -2px;
		right: -2px;
		height: 1px;
		background: var(--fg);
		pointer-events: none;
	}
	.tip {
		position: absolute;
		left: calc(100% + 8px);
		width: max-content;
		max-width: min(260px, calc(100vw - 110px));
		padding: 5px 11px;
		transform: translateY(-50%);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		border: 1px solid var(--border-light);
		border-radius: var(--radius-pill);
		background: rgba(255, 255, 255, 0.96);
		box-shadow: 0 2px 8px rgba(34, 32, 38, 0.1);
		font-size: 0.75rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}

	.list {
		grid-column: 2;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		animation: appear 240ms ease-out;
	}
	@keyframes appear {
		from {
			opacity: 0;
		}
	}
	.list li + li {
		padding-top: 8px;
	}

	/* No backdrop blur here: a long session has 100+ cards over an already smooth mesh. */
	.card {
		position: relative;
		display: block;
		width: 100%;
		padding: 12px 12px 8px;
		text-align: center;
		border: 1px solid var(--glass-border);
		border-radius: var(--radius-tile);
		background: var(--glass-bg);
		transition:
			background-color 160ms ease,
			border-color 160ms ease;
	}
	.card.hot {
		background: var(--glass-bg-strong);
		border-color: color-mix(in srgb, var(--phase) 55%, transparent);
	}
	.card:active {
		background: var(--glass-bg-strong);
	}
	.art {
		display: block;
		width: 100%;
		height: 116px;
		color: var(--fg);
	}
	.art.stacked {
		height: 170px;
	}
	.badges {
		position: absolute;
		top: 9px;
		left: 9px;
		display: flex;
		gap: 4px;
	}
	.pill {
		padding: 2px 7px;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--phase) 18%, #ffffff);
		font-size: 0.6875rem;
		font-weight: 600;
		line-height: 1.4;
		font-variant-numeric: tabular-nums;
	}
	.pill.side {
		padding-inline: 6px;
		background: var(--subtle);
	}
	.rest {
		position: absolute;
		top: 11px;
		right: 11px;
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: 0.6875rem;
		line-height: 1.4;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.rest::before {
		content: '';
		width: 5px;
		height: 5px;
		border: 1px solid currentColor;
		border-radius: 50%;
	}
	.caption {
		display: block;
		margin-top: 2px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 10px;
		line-height: 1.4;
		color: var(--muted);
	}

	.dock {
		position: sticky;
		bottom: calc(14px + env(safe-area-inset-bottom, 0px));
		z-index: 5;
		margin-top: 16px;
	}
	.dock :global(.timeline-start) {
		width: 100%;
	}
</style>
