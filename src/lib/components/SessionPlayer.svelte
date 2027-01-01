<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { CompletedReset, DurationMinutes, GeneratedSession, SessionStep } from '$lib/types';
	import { getStepIllustration } from '$lib/svgs';
	import {
		isAudioUnlocked,
		playCountdownTick,
		playGentleIntervalBell,
		playRestCue,
		playSingingBowl,
		playStepTransition,
		startAmbientDrone,
		stopAmbientDrone,
		unlockAudio
	} from '$lib/audio/chimes';
	import { voiceEngine } from '$lib/audio/tts';
	import InfoModal from './InfoModal.svelte';

	let {
		session,
		voiceEnabled = true,
		soundEnabled = true,
		ambientEnabled = true,
		ontoggleVoice,
		ontoggleSound,
		onstretchAfter,
		onfinish,
		onexit
	}: {
		session: GeneratedSession;
		voiceEnabled?: boolean;
		soundEnabled?: boolean;
		ambientEnabled?: boolean;
		ontoggleVoice?: () => void;
		ontoggleSound?: () => void;
		onstretchAfter?: (minutes: DurationMinutes) => void;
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
	let audioNeedsUnlock = $state(false);
	let firedCueIndices = new Set<number>();

	/** Spoken phrases to load ahead of the current position. */
	const PREFETCH_AHEAD = 3;

	let wakeLock: { release: () => Promise<void> } | null = null;
	let timerId: ReturnType<typeof setInterval> | null = null;

	let currentStep = $derived(session.steps[stepIndex] ?? null);
	let nextStep = $derived(session.steps[stepIndex + 1] ?? null);

	/**
	 * While waiting (countdown or rest), display the UPCOMING exercise's full
	 * title, side banner, and colorful illustration so you can get into position.
	 */
	let displayStep = $derived(
		stage === 'countdown'
			? (session.steps[0] ?? null)
			: stage === 'rest'
				? (nextStep ?? currentStep)
				: currentStep
	);

	let illustration = $derived(
		displayStep ? getStepIllustration(displayStep.svgId) : { markup: '', viewBox: '0 0 200 160' }
	);

	let stepTotalSec = $derived(
		!currentStep
			? 1
			: stage === 'rest'
				? Math.max(1, currentStep.restAfterSec)
				: Math.max(1, currentStep.durationSec)
	);
	let stepProgress = $derived(Math.min(1, Math.max(0, 1 - remainingSec / stepTotalSec)));
	let overallProgress = $derived(
		session.steps.length > 0
			? (stepIndex + (stage === 'done' ? 1 : stepProgress)) / session.steps.length
			: 0
	);

	function formatTime(sec: number): string {
		const s = Math.max(0, Math.ceil(sec));
		const mins = Math.floor(s / 60);
		const rem = s % 60;
		return `${mins}:${rem.toString().padStart(2, '0')}`;
	}

	function syncAmbient() {
		if (session.mode !== 'meditation') return;
		if (soundEnabled && ambientEnabled && !paused && stage !== 'done') {
			startAmbientDrone();
		} else {
			stopAmbientDrone(2.5);
		}
	}

	function handleEnableAudio() {
		unlockAudio();
		audioNeedsUnlock = !isAudioUnlocked();
		syncAmbient();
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
		unlockAudio();
		if (voiceEnabled) voiceEngine.stop();
		ontoggleVoice?.();
		prefetchVoice();
	}

	function handleToggleSound() {
		unlockAudio();
		ontoggleSound?.();
		if (soundEnabled && session.mode === 'meditation') {
			stopAmbientDrone(1.2);
		}
	}

	$effect(() => {
		void [soundEnabled, ambientEnabled, paused, stage];
		syncAmbient();
	});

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

	function stepPhrase(step: SessionStep): string {
		const side = step.side === 'left' ? ', left side' : step.side === 'right' ? ', right side' : '';
		return `${step.title}${side}`;
	}

	function restPhrase(next: SessionStep): string {
		return `Rest. Next: ${next.title}`;
	}

	/** The next phrases that will be spoken from the current position, in order. */
	function upcomingPhrases(): string[] {
		const phrases: string[] = [];
		for (let i = stepIndex; i < session.steps.length && phrases.length < PREFETCH_AHEAD; i++) {
			const step = session.steps[i];
			const following = session.steps[i + 1];
			const started = i === stepIndex && stage !== 'countdown';
			if (session.mode === 'meditation') {
				step.spokenCues?.forEach((cue, idx) => {
					if (cue.text.trim() && !(started && firedCueIndices.has(idx))) phrases.push(cue.text);
				});
				continue;
			}
			if (!started) phrases.push(stepPhrase(step));
			if (
				session.mode === 'workout' &&
				step.restAfterSec > 0 &&
				following &&
				!(started && stage === 'rest')
			) {
				phrases.push(restPhrase(following));
			}
		}
		const ahead = phrases.slice(0, PREFETCH_AHEAD);
		// Skipping a meditation step jumps past its remaining cues to the next step's first one.
		const skipTo = nextStep?.spokenCues?.find((cue) => cue.text.trim());
		if (skipTo && !ahead.includes(skipTo.text)) ahead.push(skipTo.text);
		return ahead;
	}

	/** Loads the upcoming phrases, or cancels loading while the voice is off. */
	function prefetchVoice() {
		void voiceEngine.prefetch(voiceEnabled ? upcomingPhrases() : []);
	}

	function announceStepStart() {
		const step = session.steps[stepIndex];
		if (!step) return;
		firedCueIndices = new Set<number>();

		if (soundEnabled) {
			if (session.mode === 'workout') {
				playStepTransition();
			} else if (session.mode === 'meditation') {
				// Step 0 opens with the warm singing bowl; subsequent steps fire their own
				// gentle interval bell via spokenCues[i].bell so we never double-ring.
				if (stepIndex === 0) playSingingBowl(4.2);
			} else {
				playSingingBowl(2.4);
			}
		}

		if (voiceEnabled) {
			if (session.mode === 'meditation') {
				checkMeditationCues(0);
			} else {
				voiceEngine.speak(stepPhrase(step), session.mode);
			}
			prefetchVoice();
		}
	}

	function checkMeditationCues(elapsedInStep: number) {
		const step = session.steps[stepIndex];
		if (!step?.spokenCues) return;
		step.spokenCues.forEach((cue, idx) => {
			if (!firedCueIndices.has(idx) && elapsedInStep >= cue.offsetSec) {
				firedCueIndices.add(idx);
				if (cue.bell && soundEnabled) {
					playGentleIntervalBell();
				}
				if (voiceEnabled && cue.text.trim()) {
					voiceEngine.speak(cue.text, session.mode);
					prefetchVoice();
				}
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
		void voiceEngine.prefetch([]);
		stopAmbientDrone(5);
		if (soundEnabled) {
			playSingingBowl(4.4);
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
		unlockAudio();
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
		unlockAudio();
		voiceEngine.stop();
		if (stage === 'countdown') {
			enterStep(0);
			return;
		}
		completedStepsCount = Math.max(completedStepsCount, stepIndex + 1);
		enterStep(stepIndex + 1);
	}

	function togglePause() {
		unlockAudio();
		paused = !paused;
		if (paused) voiceEngine.stop();
		else prefetchVoice();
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
					voiceEngine.speak(restPhrase(nextStep), 'workout');
					prefetchVoice();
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
		prefetchVoice();
		audioNeedsUnlock = (soundEnabled || voiceEnabled) && !isAudioUnlocked();
		if (soundEnabled && session.mode !== 'meditation') {
			playCountdownTick(false);
		}
		syncAmbient();

		const onVis = () => {
			if (document.visibilityState === 'visible') {
				audioNeedsUnlock = (soundEnabled || voiceEnabled) && !isAudioUnlocked();
			}
		};
		document.addEventListener('visibilitychange', onVis);
		timerId = setInterval(tick, 1000);
		return () => document.removeEventListener('visibilitychange', onVis);
	});

	onDestroy(() => {
		if (timerId) clearInterval(timerId);
		voiceEngine.stop();
		void voiceEngine.prefetch([]);
		stopAmbientDrone(0.6);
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
				<svg
					viewBox="0 0 24 24"
					width="18"
					height="18"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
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
				<svg
					viewBox="0 0 24 24"
					width="18"
					height="18"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M6 16h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v3.5L6 16Z" />
					<path d="M10 19a2 2 0 0 0 4 0" />
					{#if !soundEnabled}
						<line x1="4" y1="4" x2="20" y2="20" />
					{/if}
				</svg>
			</button>
		</div>
	</header>

	{#if audioNeedsUnlock && stage !== 'done'}
		<button type="button" class="audio-unlock-banner" onclick={handleEnableAudio}>
			Tap to enable sound on iPhone
		</button>
	{/if}

	<main class="stage">
		{#if stage === 'done'}
			<div class="done-view">
				<div class="done-mark">✓</div>
				<h1 class="done-title">Complete</h1>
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

				{#if session.mode === 'workout' && onstretchAfter}
					<div class="stretch-suggest">
						<div class="stretch-suggest-title">Stretch what you just worked</div>
						<div class="stretch-pills">
							{#each [2, 4, 10] as DurationMinutes[] as mins}
								<button
									type="button"
									class="stretch-pill"
									onclick={() => onstretchAfter(mins)}
								>
									{mins} min
								</button>
							{/each}
						</div>
					</div>
				{/if}

				<button type="button" class="primary-btn" onclick={onexit}>Done</button>
			</div>
		{:else if displayStep}
			<div class="active-view">
				<div class="title-block">
					{#if stage === 'countdown'}
						<div class="state-pill">STARTING IN {countdownNum}</div>
					{:else if stage === 'rest'}
						<div class="state-pill">REST · UP NEXT</div>
					{/if}

					<h1 class="step-title">{displayStep.title}</h1>

					{#if displayStep.side && displayStep.side !== 'both'}
						<div class="side-banner" aria-live="polite">
							{displayStep.side === 'left' ? '← LEFT SIDE' : 'RIGHT SIDE →'}
						</div>
					{/if}
				</div>

				<div class="art-box">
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
						aria-label={displayStep.title}
						role="img"
					>
						{@html illustration.markup}
					</svg>
				</div>

				<div class="timer-block">
					<div class={['timer-digits', stage === 'countdown' && 'accent-digits']}>
						{stage === 'countdown' ? countdownNum : formatTime(remainingSec)}
					</div>
					<div class="step-bar">
						<div
							class="step-bar-fill"
							style="width: {stage === 'countdown'
								? Math.round(((4 - countdownNum) / 3) * 100)
								: Math.round(stepProgress * 100)}%"
						></div>
					</div>
				</div>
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
			<button type="button" class="ctrl-btn" onclick={handleNext} aria-label="Next step">
				→
			</button>
		</footer>
	{/if}
</div>

<InfoModal step={displayStep} open={infoOpen} onclose={() => (infoOpen = false)} />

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
		background: var(--accent, #c94d29);
		border-radius: 0 999px 999px 0;
		transition: width 300ms linear;
	}
	.player-head {
		display: grid;
		grid-template-columns: 92px 1fr 92px;
		align-items: center;
		padding: 16px 0 6px;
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
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg, rgba(255, 255, 255, 0.66));
		backdrop-filter: var(--glass-blur, blur(16px) saturate(140%));
		-webkit-backdrop-filter: var(--glass-blur, blur(16px) saturate(140%));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--fg);
		transition: transform var(--dur-fast) var(--ease), background-color var(--dur-fast) var(--ease);
	}
	.icon-btn:active {
		transform: scale(0.95);
	}
	.icon-btn:hover {
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.88));
	}
	.mute-btn.muted {
		background: var(--accent, #c94d29);
		border-color: transparent;
		color: #ffffff;
	}
	.step-meta {
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.audio-unlock-banner {
		margin: 4px auto 0;
		padding: 7px 14px;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #c94d29);
		color: #ffffff;
		font-size: 0.8rem;
		font-weight: 600;
		box-shadow: var(--glass-shadow);
	}
	.stage {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 8px 0;
	}
	.active-view {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
	}
	.title-block {
		text-align: center;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 8px;
		min-height: 76px;
	}
	.state-pill {
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.1em;
		background: var(--accent, #c94d29);
		color: #ffffff;
		padding: 4px 14px;
		border-radius: var(--radius-pill, 999px);
	}
	.step-title {
		margin: 0;
		font-size: clamp(1.75rem, 6.2vw, 2.25rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.12;
		color: var(--fg);
	}
	.side-banner {
		font-size: 0.95rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		padding: 6px 18px;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #c94d29);
		color: #ffffff;
	}
	.art-box {
		position: relative;
		width: 100%;
		max-width: 336px;
		height: 268px;
		border-radius: 24px;
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.88));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 12px;
	}
	.card-info-btn {
		position: absolute;
		top: 10px;
		right: 10px;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-pill, 999px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.88));
		box-shadow: var(--hairline);
		color: var(--fg);
		font-size: 0.82rem;
		font-weight: 600;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2;
	}
	.card-info-btn:hover {
		background: var(--accent, #c94d29);
		border-color: transparent;
		color: #ffffff;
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
		font-size: clamp(3.8rem, 14vw, 4.75rem);
		font-weight: 300;
		letter-spacing: -0.04em;
		font-variant-numeric: tabular-nums;
		line-height: 1;
		margin-bottom: 12px;
		color: var(--fg);
	}
	.timer-digits.accent-digits {
		color: var(--accent, #c94d29);
		font-weight: 500;
	}
	.step-bar {
		width: 100%;
		height: 6px;
		border-radius: var(--radius-pill, 999px);
		background: var(--glass-track, rgba(24, 22, 26, 0.06));
		overflow: hidden;
	}
	.step-bar-fill {
		height: 100%;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #c94d29);
		transition: width 250ms linear;
	}
	.controls {
		display: grid;
		grid-template-columns: 64px 1fr 64px;
		gap: 10px;
		margin-top: 12px;
	}
	.ctrl-btn {
		height: 56px;
		border-radius: var(--radius-pill, 999px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg, rgba(255, 255, 255, 0.66));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		font-size: 1.15rem;
		font-weight: 500;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform var(--dur-fast) var(--ease), opacity var(--dur-fast) var(--ease);
	}
	.ctrl-btn:active:not(:disabled) {
		transform: scale(0.96);
	}
	.ctrl-btn:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.ctrl-btn.primary {
		background: var(--accent, #c94d29);
		border-color: transparent;
		color: #ffffff;
		font-size: 1rem;
		font-weight: 600;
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
		width: 64px;
		height: 64px;
		border-radius: var(--radius-pill, 999px);
		background: var(--accent, #c94d29);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.6rem;
		box-shadow: var(--glass-shadow);
	}
	.done-title {
		margin: 0;
		font-size: 1.75rem;
		font-weight: 700;
		letter-spacing: -0.025em;
	}
	.done-sub {
		margin: 0;
		color: var(--muted);
		font-size: 0.95rem;
	}
	.done-stats {
		width: 100%;
		display: grid;
		grid-template-columns: 1fr 1fr;
		border-radius: var(--radius-card, 20px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg, rgba(255, 255, 255, 0.66));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		overflow: hidden;
	}
	.done-stats > div {
		padding: 14px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.done-stats > div:first-child {
		border-right: 1px solid var(--glass-border-subtle, rgba(24, 22, 26, 0.07));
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
	.stretch-suggest {
		width: 100%;
		padding: 14px;
		border-radius: var(--radius-card, 20px);
		border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.85));
		background: var(--glass-bg-strong, rgba(255, 255, 255, 0.84));
		box-shadow: var(--glass-shadow), var(--glass-inset);
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.stretch-suggest-title {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--fg);
	}
	.stretch-pills {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.stretch-pill {
		min-height: 44px;
		border-radius: var(--radius-pill, 999px);
		background: #2b7585;
		color: #ffffff;
		font-size: 0.875rem;
		font-weight: 600;
		box-shadow: var(--glass-shadow);
		transition: transform var(--dur-fast) var(--ease);
	}
	.stretch-pill:active {
		transform: scale(0.96);
	}
</style>
