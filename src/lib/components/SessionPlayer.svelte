<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { CompletedReset, GeneratedSession } from '$lib/types';
	import { getStepIllustration } from '$lib/svgs';
	import {
		playCountdownTick,
		playRestCue,
		playSingingBowl,
		playStepTransition
	} from '$lib/audio/chimes';
	import { voiceEngine } from '$lib/audio/tts';
	import InfoModal from './InfoModal.svelte';

	let {
		session,
		voiceEnabled = true,
		soundEnabled = true,
		ontoggleVoice,
		ontoggleSound,
		onfinish,
		onexit
	}: {
		session: GeneratedSession;
		voiceEnabled?: boolean;
		soundEnabled?: boolean;
		ontoggleVoice?: () => void;
		ontoggleSound?: () => void;
		onfinish: (completed: CompletedReset) => void;
		onexit: () => void;
	} = $props();

	type PlayerStage = 'countdown' | 'active' | 'rest' | 'done';

	let stage = $state<PlayerStage>('countdown');
	let countdownNum = $state(3);
	let stepIndex = $state(0);
	let remainingSec = $state(0);
	let paused = $state(false);
	let infoOpen = $state(false);
	let elapsedTotalSec = $state(0);
	let completedStepsCount = $state(0);
	let firedCueIndices = new Set<number>();

	let wakeLock: { release: () => Promise<void> } | null = null;
	let timerId: ReturnType<typeof setInterval> | null = null;

	let currentStep = $derived(session.steps[stepIndex] ?? null);
	let nextStep = $derived(session.steps[stepIndex + 1] ?? null);
	let illustration = $derived(
		currentStep ? getStepIllustration(currentStep.svgId) : { markup: '', viewBox: '0 0 200 160' }
	);

	let stepTotalSec = $derived(
		!currentStep ? 1 : stage === 'rest' ? Math.max(1, currentStep.restAfterSec) : Math.max(1, currentStep.durationSec)
	);
	let stepProgress = $derived(Math.min(1, Math.max(0, 1 - remainingSec / stepTotalSec)));
	let overallProgress = $derived(
		session.steps.length > 0 ? (stepIndex + (stage === 'done' ? 1 : stepProgress)) / session.steps.length : 0
	);

	function formatTime(sec: number): string {
		const s = Math.max(0, Math.ceil(sec));
		const mins = Math.floor(s / 60);
		const rem = s % 60;
		return `${mins}:${rem.toString().padStart(2, '0')}`;
	}

	async function requestWakeLock() {
		try {
			const nav = navigator as Navigator & {
				wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
			};
			if (nav.wakeLock) {
				wakeLock = await nav.wakeLock.request('screen');
			}
		} catch {
			// Ignore if unsupported or denied
		}
	}

	function releaseWakeLock() {
		if (wakeLock) {
			wakeLock.release().catch(() => {});
			wakeLock = null;
		}
	}

	function handleToggleVoice() {
		if (voiceEnabled) voiceEngine.stop();
		ontoggleVoice?.();
	}

	function handleToggleSound() {
		ontoggleSound?.();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (infoOpen || stage === 'done') return;
		const target = e.target as HTMLElement | null;
		if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

		if (e.key === 'ArrowLeft') {
			if (stage !== 'countdown') {
				e.preventDefault();
				handlePrev();
			}
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			handleNext();
		} else if (e.key === ' ') {
			e.preventDefault();
			togglePause();
		}
	}

	function announceStepStart() {
		const step = session.steps[stepIndex];
		if (!step) return;
		firedCueIndices = new Set<number>();

		if (soundEnabled) {
			if (session.mode === 'workout') {
				playStepTransition();
			} else {
				playSingingBowl(session.mode === 'meditation' ? 3.8 : 2.6);
			}
		}

		if (voiceEnabled) {
			if (session.mode === 'meditation') {
				// Speak any immediate offset 0 cue
				checkMeditationCues(0);
			} else {
				const sideText =
					step.side === 'left' ? ', left side' : step.side === 'right' ? ', right side' : '';
				voiceEngine.speak(`${step.title}${sideText}`, session.mode);
			}
		}
	}

	function checkMeditationCues(elapsedInStep: number) {
		const step = session.steps[stepIndex];
		if (!step?.spokenCues || !voiceEnabled) return;
		step.spokenCues.forEach((cue, idx) => {
			if (!firedCueIndices.has(idx) && elapsedInStep >= cue.offsetSec) {
				firedCueIndices.add(idx);
				voiceEngine.speak(cue.text, session.mode);
			}
		});
	}

	function enterStep(index: number) {
		if (index >= session.steps.length) {
			finishSession();
			return;
		}
		stepIndex = Math.max(0, index);
		stage = 'active';
		remainingSec = session.steps[stepIndex].durationSec;
		announceStepStart();
	}

	function finishSession() {
		stage = 'done';
		voiceEngine.stop();
		if (soundEnabled) {
			playSingingBowl(4.2);
		}
		releaseWakeLock();

		const uniqueSources = Array.from(new Set(session.steps.map((s) => s.sourceId)));
		const completed: CompletedReset = {
			id: `done_${Date.now()}`,
			completedAt: new Date().toISOString(),
			mode: session.mode,
			title: session.title,
			durationMin: session.settingsSnapshot.duration,
			actualDurationSec: Math.max(1, elapsedTotalSec),
			stepsCompleted: Math.max(completedStepsCount, session.steps.length),
			totalSteps: session.steps.length,
			sourceIds: uniqueSources,
			settingsSnapshot: session.settingsSnapshot
		};
		onfinish(completed);
	}

	function handlePrev() {
		voiceEngine.stop();
		if (stage === 'rest') {
			enterStep(stepIndex);
			return;
		}
		if (stepIndex > 0) {
			enterStep(stepIndex - 1);
		} else {
			enterStep(0);
		}
	}

	function handleNext() {
		voiceEngine.stop();
		if (stage === 'countdown') {
			enterStep(0);
			return;
		}
		completedStepsCount = Math.max(completedStepsCount, stepIndex + 1);
		enterStep(stepIndex + 1);
	}

	function togglePause() {
		paused = !paused;
		if (paused) voiceEngine.stop();
	}

	function tick() {
		if (paused || stage === 'done') return;

		if (stage === 'countdown') {
			if (countdownNum > 1) {
				countdownNum -= 1;
				if (soundEnabled) playCountdownTick(false);
			} else {
				if (soundEnabled) playCountdownTick(true);
				enterStep(0);
			}
			return;
		}

		elapsedTotalSec += 1;

		if (stage === 'active' && currentStep) {
			const elapsedInStep = currentStep.durationSec - remainingSec + 1;
			if (session.mode === 'meditation') {
				checkMeditationCues(elapsedInStep);
			}
		}

		if (remainingSec > 1) {
			remainingSec -= 1;
			if (
				stage === 'active' &&
				session.mode === 'workout' &&
				remainingSec <= 3 &&
				soundEnabled
			) {
				playCountdownTick(false);
			}
			return;
		}

		// Step or rest reached 0
		if (stage === 'active' && currentStep) {
			completedStepsCount = Math.max(completedStepsCount, stepIndex + 1);
			if (currentStep.restAfterSec > 0 && stepIndex < session.steps.length - 1) {
				stage = 'rest';
				remainingSec = currentStep.restAfterSec;
				if (soundEnabled) playRestCue();
				if (voiceEnabled && nextStep && session.mode === 'workout') {
					voiceEngine.speak(`Rest. Next: ${nextStep.title}`, 'workout');
				}
			} else {
				enterStep(stepIndex + 1);
			}
		} else if (stage === 'rest') {
			enterStep(stepIndex + 1);
		}
	}

	onMount(() => {
		requestWakeLock();
		if (soundEnabled) {
			playCountdownTick(false);
		}
		timerId = setInterval(tick, 1000);
	});

	onDestroy(() => {
		if (timerId) clearInterval(timerId);
		voiceEngine.stop();
		releaseWakeLock();
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="player">
	<!-- Top progress hairline -->
	<div class="progress-track">
		<div class="progress-fill" style="width: {Math.round(overallProgress * 100)}%"></div>
	</div>

	<header class="player-head">
		<button type="button" class="icon-btn" onclick={onexit} aria-label="Exit session">✕</button>
		<div class="step-meta">
			{#if stage === 'countdown'}
				<span>GET READY</span>
			{:else if stage === 'done'}
				<span>COMPLETE</span>
			{:else}
				<span>{stepIndex + 1} / {session.steps.length}</span>
				{#if currentStep?.phase}
					<span class="dot">·</span>
					<span>{currentStep.phase.replace('_', ' ')}</span>
				{/if}
			{/if}
		</div>
		<div class="mute-group">
			<button
				type="button"
				class={['icon-btn', 'mute-btn', !voiceEnabled && 'muted']}
				onclick={handleToggleVoice}
				aria-pressed={!voiceEnabled}
				aria-label={voiceEnabled ? 'Mute voice' : 'Unmute voice'}
				title={voiceEnabled ? 'Voice on' : 'Voice muted'}
			>
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3Z" />
					<path d="M6 11a6 6 0 0 0 12 0" />
					<line x1="12" y1="17" x2="12" y2="20" />
					{#if !voiceEnabled}
						<line x1="4" y1="4" x2="20" y2="20" />
					{/if}
				</svg>
			</button>
			<button
				type="button"
				class={['icon-btn', 'mute-btn', !soundEnabled && 'muted']}
				onclick={handleToggleSound}
				aria-pressed={!soundEnabled}
				aria-label={soundEnabled ? 'Mute signals' : 'Unmute signals'}
				title={soundEnabled ? 'Signals on' : 'Signals muted'}
			>
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M6 16h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v3.5L6 16Z" />
					<path d="M10 19a2 2 0 0 0 4 0" />
					{#if !soundEnabled}
						<line x1="4" y1="4" x2="20" y2="20" />
					{/if}
				</svg>
			</button>
		</div>
	</header>

	<main class="stage">
		{#if stage === 'countdown'}
			<div class="countdown-view">
				<div class="countdown-num">{countdownNum}</div>
				<div class="countdown-title">{session.title}</div>
				{#if session.steps[0]}
					<div class="countdown-next">First: {session.steps[0].title}</div>
				{/if}
			</div>
		{:else if stage === 'done'}
			<div class="done-view">
				<div class="done-mark">✓</div>
				<h1 class="done-title">Reset complete</h1>
				<p class="done-sub">{session.title}</p>
				<div class="done-stats">
					<div>
						<span class="stat-v">{Math.max(1, Math.round(elapsedTotalSec / 60))} min</span>
						<span class="stat-l">Elapsed</span>
					</div>
					<div>
						<span class="stat-v">{session.steps.length}</span>
						<span class="stat-l">Steps</span>
					</div>
				</div>
				<button type="button" class="primary-btn" onclick={onexit}>Done</button>
			</div>
		{:else if currentStep}
			<div class="active-view">
				<div class="title-block">
					{#if stage === 'rest'}
						<div class="rest-pill">REST</div>
						<h1 class="step-title">Next: {nextStep?.title ?? 'Finish'}</h1>
					{:else}
						<h1 class="step-title">{currentStep.title}</h1>
						{#if currentStep.subtitle || (currentStep.side && currentStep.side !== 'both')}
							<div class="step-sub">
								{#if currentStep.subtitle}{currentStep.subtitle}{/if}
								{#if currentStep.side && currentStep.side !== 'both'}
									{#if currentStep.subtitle} · {/if}{currentStep.side.toUpperCase()} SIDE
								{/if}
							</div>
						{/if}
					{/if}
				</div>

				<div class={['art-box', stage === 'rest' && 'rest-dim']}>
					<button
						type="button"
						class="card-info-btn"
						onclick={() => (infoOpen = true)}
						aria-label="Exercise details"
					>
						i
					</button>
					<svg
						viewBox={illustration.viewBox}
						class="art-svg"
						aria-label={currentStep.title}
						role="img"
					>
						{@html illustration.markup}
					</svg>
				</div>

				<div class="timer-block">
					<div class="timer-digits">{formatTime(remainingSec)}</div>
					<div class="step-bar">
						<div class="step-bar-fill" style="width: {Math.round(stepProgress * 100)}%"></div>
					</div>
				</div>

				{#if nextStep && stage !== 'rest'}
					<div class="next-line">Next: {nextStep.title}</div>
				{/if}
			</div>
		{/if}
	</main>

	{#if stage !== 'done'}
		<footer class="controls">
			<button
				type="button"
				class="ctrl-btn"
				onclick={handlePrev}
				disabled={stage === 'countdown'}
				aria-label="Previous step"
			>
				←
			</button>
			<button
				type="button"
				class="ctrl-btn primary"
				onclick={togglePause}
				aria-label={paused ? 'Resume' : 'Pause'}
			>
				{paused ? 'Resume' : 'Pause'}
			</button>
			<button
				type="button"
				class="ctrl-btn"
				onclick={handleNext}
				aria-label="Next step"
			>
				→
			</button>
		</footer>
	{/if}
</div>

<InfoModal step={currentStep} open={infoOpen} onclose={() => (infoOpen = false)} />

<style>
	.player {
		width: 100%;
		max-width: var(--max-w);
		margin: 0 auto;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		padding: 0 18px calc(24px + env(safe-area-inset-bottom, 0px));
	}
	.progress-track {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		height: 4px;
		background: rgba(34, 32, 38, 0.08);
		z-index: 20;
	}
	.progress-fill {
		height: 100%;
		background: var(--accent, #df5f3a);
		border-radius: 0 999px 999px 0;
		transition: width 300ms linear;
	}
	.player-head {
		display: grid;
		grid-template-columns: 92px 1fr 92px;
		align-items: center;
		padding: 18px 0 8px;
	}
	.player-head > :first-child {
		justify-self: start;
	}
	.player-head > .step-meta {
		justify-self: center;
	}
	.player-head > .mute-group {
		justify-self: end;
		display: flex;
		gap: 8px;
	}
	.icon-btn {
		width: 42px;
		height: 42px;
		border-radius: var(--radius-pill, 999px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.78));
		background: var(--glass-bg, rgba(255, 255, 255, 0.6));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--fg);
		transition: transform 140ms ease, background-color 140ms ease, color 140ms ease;
	}
	.icon-btn:active {
		transform: scale(0.94);
	}
	.icon-btn:hover {
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.8));
	}
	.mute-btn.muted {
		background: var(--accent, #df5f3a);
		border-color: transparent;
		color: #ffffff;
	}
	.mute-btn.muted:hover {
		background: var(--accent, #df5f3a);
		opacity: 0.9;
	}
	.step-meta {
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border-radius: var(--radius-pill, 999px);
		background: var(--glass-bg, rgba(255, 255, 255, 0.54));
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.75));
	}
	.stage {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 12px 0;
	}
	.countdown-view {
		text-align: center;
	}
	.countdown-num {
		font-size: 6.25rem;
		font-weight: 300;
		letter-spacing: -0.05em;
		line-height: 1;
		margin-bottom: 20px;
		color: var(--accent, #df5f3a);
	}
	.countdown-title {
		font-size: 1.25rem;
		font-weight: 600;
		margin-bottom: 6px;
	}
	.countdown-next {
		font-size: 0.9rem;
		color: var(--muted);
	}
	.active-view {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18px;
	}
	.title-block {
		text-align: center;
		min-height: 58px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
	}
	.rest-pill {
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.1em;
		background: var(--accent, #df5f3a);
		color: #ffffff;
		padding: 4px 12px;
		border-radius: var(--radius-pill, 999px);
		margin-bottom: 6px;
	}
	.step-title {
		margin: 0;
		font-size: 1.45rem;
		font-weight: 600;
		letter-spacing: -0.025em;
		line-height: 1.2;
	}
	.step-sub {
		margin-top: 4px;
		font-size: 0.85rem;
		color: var(--muted);
	}
	.art-box {
		position: relative;
		width: 100%;
		max-width: 320px;
		height: 256px;
		border-radius: 28px;
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.82));
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.78));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 14px;
		transition: opacity 200ms ease;
	}
	.card-info-btn {
		position: absolute;
		top: 10px;
		right: 10px;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-pill, 999px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.82));
		box-shadow: 0 2px 8px rgba(34, 32, 38, 0.08);
		color: var(--fg);
		font-size: 0.82rem;
		font-weight: 600;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2;
		transition: transform 140ms ease, background-color 140ms ease, color 140ms ease;
	}
	.card-info-btn:hover {
		background: var(--accent, #df5f3a);
		border-color: transparent;
		color: #ffffff;
	}
	.art-box.rest-dim {
		opacity: 0.45;
	}
	.art-svg {
		width: 100%;
		height: 100%;
		display: block;
		color: var(--fg);
	}
	.timer-block {
		width: 100%;
		text-align: center;
	}
	.timer-digits {
		font-size: 3.6rem;
		font-weight: 300;
		letter-spacing: -0.04em;
		font-variant-numeric: tabular-nums;
		line-height: 1.05;
		margin-bottom: 12px;
	}
	.step-bar {
		width: 100%;
		height: 6px;
		border-radius: var(--radius-pill, 999px);
		background: rgba(34, 32, 38, 0.08);
		overflow: hidden;
	}
	.step-bar-fill {
		height: 100%;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #df5f3a);
		transition: width 250ms linear;
	}
	.next-line {
		font-size: 0.84rem;
		color: var(--muted);
		text-align: center;
	}
	.controls {
		display: grid;
		grid-template-columns: 64px 1fr 64px;
		gap: 10px;
		margin-top: 16px;
	}
	.ctrl-btn {
		height: 56px;
		border-radius: var(--radius-pill, 999px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.78));
		background: var(--glass-bg, rgba(255, 255, 255, 0.6));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		-webkit-backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		font-size: 1.15rem;
		font-weight: 500;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform 140ms ease, opacity 140ms ease;
	}
	.ctrl-btn:active:not(:disabled) {
		transform: scale(0.96);
	}
	.ctrl-btn:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.ctrl-btn.primary {
		background: var(--accent, #df5f3a);
		border-color: transparent;
		color: #ffffff;
		font-size: 0.96rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		box-shadow: var(--glass-shadow);
	}
	.done-view {
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
	}
	.done-mark {
		width: 68px;
		height: 68px;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #df5f3a);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.75rem;
		box-shadow: var(--glass-shadow);
		margin-bottom: 4px;
	}
	.done-title {
		margin: 0;
		font-size: 1.6rem;
		font-weight: 600;
		letter-spacing: -0.025em;
	}
	.done-sub {
		margin: 0 0 8px;
		color: var(--muted);
		font-size: 0.95rem;
	}
	.done-stats {
		width: 100%;
		display: grid;
		grid-template-columns: 1fr 1fr;
		border-radius: 22px;
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.78));
		background: var(--glass-bg, rgba(255, 255, 255, 0.62));
		backdrop-filter: var(--glass-blur, blur(22px) saturate(180%));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		margin-bottom: 14px;
		overflow: hidden;
	}
	.done-stats > div {
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.done-stats > div:first-child {
		border-right: 1px solid var(--glass-border-subtle, rgba(34, 32, 38, 0.08));
	}
	.stat-v {
		font-size: 1.35rem;
		font-weight: 600;
	}
	.stat-l {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
	}
</style>
