<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import type {
		BodyPart,
		CompletedReset,
		CuratedWorkout,
		DurationMinutes,
		EquipmentId,
		GeneratedSession,
		GuidanceLevel,
		IntensityLevel,
		MeditationStyle,
		ResetMode,
		ResetSettings,
		RitualId,
		SessionStep,
		YogaFocus,
		YogaStyle
	} from '$lib/types';
	import { MODE_DURATIONS } from '$lib/types';
	import {
		appendHistory,
		clearHistory,
		DEFAULT_SETTINGS,
		deleteHistoryEntry,
		getRecentSourceWeights,
		loadHistory,
		loadSettings,
		saveSettings
	} from '$lib/stores/storage';
	import { generateFromCuratedWorkout, generateSession } from '$lib/engine/generator';
	import { unlockAudio } from '$lib/audio/chimes';
	import GlassSegmented from '$lib/components/glass/GlassSegmented.svelte';
	import GlassButton from '$lib/components/glass/GlassButton.svelte';
	import GlassSurface from '$lib/components/glass/GlassSurface.svelte';
	import BodyFigure from '$lib/components/BodyFigure.svelte';
	import EquipmentGrid, { type EquipmentOption } from '$lib/components/EquipmentGrid.svelte';
	import SessionPlayer from '$lib/components/SessionPlayer.svelte';
	import SessionTimeline from '$lib/components/SessionTimeline.svelte';
	import InfoModal from '$lib/components/InfoModal.svelte';
	import HistoryView from '$lib/components/HistoryView.svelte';
	import CatalogueModal from '$lib/components/CatalogueModal.svelte';
	import MusicPicker from '$lib/components/MusicPicker.svelte';

	type Screen = 'home' | 'player' | 'history' | 'catalogue';

	let screen = $state<Screen>('home');
	let settings = $state<ResetSettings>(structuredClone(DEFAULT_SETTINGS));
	let history = $state<CompletedReset[]>([]);
	let activeSession = $state<GeneratedSession | null>(null);
	let showPreview = $state(false);
	let previewNonce = $state(0);
	let previewSession = $state<GeneratedSession | null>(null);
	let previewStep = $state<SessionStep | null>(null);
	let timelineEl = $state<HTMLElement | null>(null);
	let hydrated = $state(false);

	const modeOptions: { value: ResetMode; label: string }[] = [
		{ value: 'workout', label: 'Workout' },
		{ value: 'stretch', label: 'Stretch' },
		{ value: 'yoga', label: 'Yoga' },
		{ value: 'meditation', label: 'Meditate' }
	];

	let durationOptions = $derived(
		MODE_DURATIONS[settings.mode].map((m) => ({ value: m, label: `${m}` }))
	);

	function selectMode(nextMode: ResetMode) {
		const valid = MODE_DURATIONS[nextMode];
		const nextDuration = valid.includes(settings.duration)
			? settings.duration
			: valid.reduce((best, cur) =>
					Math.abs(cur - settings.duration) < Math.abs(best - settings.duration) ? cur : best
				);
		settings = { ...settings, mode: nextMode, duration: nextDuration };
	}

	const PLANK_LABEL: Record<IntensityLevel, string> = {
		1: '45s',
		2: '1m',
		3: '1:30',
		4: '2m'
	};

	let modeRituals = $derived.by((): { id: RitualId; label: string }[] => {
		switch (settings.mode) {
			case 'workout':
				return [
					{ id: 'plank_finisher', label: `Plank · ${PLANK_LABEL[settings.intensity]}` },
					{ id: 'wall_sit_finisher', label: 'Wall sit' },
					{ id: 'burpee_finisher', label: 'Burpee finish' }
				];
			case 'stretch':
				return [
					{ id: 'deep_pigeon', label: 'Deep pigeon' },
					{ id: 'spine_decompress', label: 'Spine twist' }
				];
			case 'yoga':
				return [
					{ id: 'end_inversion', label: 'End inversion' },
					{ id: 'long_savasana', label: 'Long savasana' }
				];
			case 'meditation':
				return [
					{ id: 'three_sighs', label: '3 deep sighs' },
					{ id: 'gratitude_close', label: 'Gratitude' }
				];
		}
	});

	function toggleRitual(id: RitualId) {
		const current = settings.rituals ?? [];
		const next = current.includes(id) ? current.filter((r) => r !== id) : [...current, id];
		settings = { ...settings, rituals: next };
	}

	const workoutIntensityOptions: { value: IntensityLevel; label: string }[] = [
		{ value: 1, label: 'Light' },
		{ value: 2, label: 'Steady' },
		{ value: 3, label: 'Hard' },
		{ value: 4, label: 'All-Out' }
	];

	const yogaIntensityOptions: { value: IntensityLevel; label: string }[] = [
		{ value: 1, label: 'Gentle' },
		{ value: 2, label: 'Steady' },
		{ value: 3, label: 'Deep' },
		{ value: 4, label: 'Strong' }
	];

	const yogaStyleOptions: { value: YogaStyle; label: string }[] = [
		{ value: 'dynamic', label: 'Dynamic' },
		{ value: 'balanced', label: 'Hatha' },
		{ value: 'iyengar', label: 'Iyengar' },
		{ value: 'restorative', label: 'Restore' }
	];

	const yogaFocusOptions: { value: YogaFocus; label: string }[] = [
		{ value: 'spine', label: 'Spine' },
		{ value: 'hips', label: 'Hips' },
		{ value: 'strength', label: 'Strength' },
		{ value: 'shoulders', label: 'Shoulders' },
		{ value: 'inversions', label: 'Inversions' }
	];

	const meditationStyleOptions: { value: MeditationStyle; label: string }[] = [
		{ value: 'breath', label: 'Breath' },
		{ value: 'body_scan', label: 'Body' },
		{ value: 'open_awareness', label: 'Open' },
		{ value: 'loving_kindness', label: 'Metta' }
	];

	const guidanceOptions: { value: GuidanceLevel; label: string }[] = [
		{ value: 'guided', label: 'Guided' },
		{ value: 'minimal', label: 'Minimal' },
		{ value: 'silent', label: 'Silent' }
	];

	const workoutEquipmentOptions: EquipmentOption[] = [
		{ id: 'none', label: 'None' },
		{ id: 'mat', label: 'Mat' },
		{ id: 'blocks_belt', label: 'Blocks' },
		{ id: 'band', label: 'Band' },
		{ id: 'dumbbells', label: 'Weights' },
		{ id: 'pullup_bar', label: 'Bar' },
		{ id: 'gym', label: 'Gym' }
	];

	const yogaPropOptions: EquipmentOption[] = [
		{ id: 'mat', label: 'Mat' },
		{ id: 'blocks', label: 'Blocks' },
		{ id: 'belt', label: 'Belt' },
		{ id: 'wall', label: 'Wall' },
		{ id: 'bolster', label: 'Bolster' }
	];

	onMount(() => {
		settings = loadSettings();
		history = loadHistory();
		hydrated = true;
	});

	$effect(() => {
		if (typeof document !== 'undefined') {
			document.documentElement.dataset.mode = settings.mode;
		}
		if (hydrated) {
			saveSettings(settings);
		}
	});

	/** Runs the preview rebuild that is still waiting, if any. */
	let flushPreview: (() => void) | undefined;

	// Keep the timeline preview live-synced whenever open & settings or shuffle nonce changes
	$effect(() => {
		if (!showPreview) {
			previewSession = null;
			return;
		}
		const cfg = $state.snapshot(settings);
		void previewNonce;
		let frame = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const cancel = () => {
			cancelAnimationFrame(frame);
			clearTimeout(timer);
			flushPreview = undefined;
		};
		const build = () => {
			cancel();
			previewSession = generateSession(cfg, getRecentSourceWeights(cfg.mode));
		};
		// Nothing on screen yet: build now, so that it does not open empty.
		if (!untrack(() => previewSession)) {
			build();
			return;
		}
		// Rebuilding is slow: let the tapped control paint first. A hidden tab gets no frames, hence the timeout.
		flushPreview = build;
		timer = setTimeout(build, 100);
		frame = requestAnimationFrame(() => {
			clearTimeout(timer);
			timer = setTimeout(build);
		});
		return cancel;
	});

	function handleBodyPartChange(part: BodyPart, next: 0 | 1 | 2 | 3) {
		settings = {
			...settings,
			bodyParts: {
				...settings.bodyParts,
				[part]: next
			}
		};
	}

	function toggleWorkoutEquipment(id: string) {
		const eq = id as EquipmentId;
		if (eq === 'none') {
			settings = { ...settings, equipment: ['none'] };
			return;
		}
		const has = settings.equipment.includes(eq);
		let next = has
			? settings.equipment.filter((e) => e !== eq)
			: [...settings.equipment.filter((e) => e !== 'none'), eq];
		if (next.length === 0) next = ['none'];
		settings = { ...settings, equipment: next };
	}

	function toggleYogaProp(id: string) {
		const prop = id as ResetSettings['yogaProps'][number];
		const has = settings.yogaProps.includes(prop);
		const next = has
			? settings.yogaProps.filter((p) => p !== prop)
			: [...settings.yogaProps, prop];
		settings = { ...settings, yogaProps: next };
	}

	async function togglePreview() {
		if (showPreview) {
			showPreview = false;
			return;
		}
		showPreview = true;
		await tick();
		timelineEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	function shufflePreview() {
		previewNonce += 1;
	}

	function startGeneratedSession(overrideSettings?: ResetSettings) {
		unlockAudio();
		if (!overrideSettings) flushPreview?.();
		if (!overrideSettings && showPreview && previewSession) {
			activeSession = previewSession;
			screen = 'player';
			return;
		}
		const cfg = $state.snapshot(overrideSettings ?? settings);
		const recent = getRecentSourceWeights(cfg.mode);
		activeSession = generateSession(cfg, recent);
		screen = 'player';
	}

	function startCuratedWorkout(workout: CuratedWorkout) {
		unlockAudio();
		activeSession = generateFromCuratedWorkout(workout, $state.snapshot(settings));
		screen = 'player';
	}

	function handleSessionFinish(completed: CompletedReset) {
		history = appendHistory(completed);
	}

	function handleDeleteHistory(id: string) {
		history = deleteHistoryEntry(id);
	}

	function handleClearHistory() {
		clearHistory();
		history = [];
	}

	function handleRepeat(snapshot: ResetSettings) {
		const plain = $state.snapshot(snapshot);
		settings = plain;
		startGeneratedSession(plain);
	}

	function handleStretchAfter(durationMin: DurationMinutes) {
		unlockAudio();
		const workedParts = activeSession?.settingsSnapshot.bodyParts ?? settings.bodyParts;
		const stretchSettings: ResetSettings = {
			...$state.snapshot(settings),
			mode: 'stretch',
			duration: durationMin,
			bodyParts: $state.snapshot(workedParts)
		};
		const recent = getRecentSourceWeights('stretch');
		activeSession = generateSession(stretchSettings, recent);
		screen = 'player';
	}
</script>

{#if screen === 'player' && activeSession}
	<SessionPlayer
		session={activeSession}
		voiceEnabled={settings.voiceEnabled}
		soundEnabled={settings.soundEnabled}
		ambientEnabled={settings.ambientEnabled}
		ontoggleVoice={() => (settings = { ...settings, voiceEnabled: !settings.voiceEnabled })}
		ontoggleSound={() => (settings = { ...settings, soundEnabled: !settings.soundEnabled })}
		onfinish={handleSessionFinish}
		onstretchAfter={handleStretchAfter}
		onexit={() => {
			activeSession = null;
			screen = 'home';
		}}
	/>
{:else if screen === 'history'}
	<HistoryView
		{history}
		onclose={() => (screen = 'home')}
		onrepeat={handleRepeat}
		ondelete={handleDeleteHistory}
		onclear={handleClearHistory}
	/>
{:else if screen === 'catalogue'}
	<CatalogueModal onclose={() => (screen = 'home')} onselect={startCuratedWorkout} />
{:else}
	<div class="shell">
		<header class="brand-bar">
			<GlassButton
				variant="glass"
				class="nav-pill"
				ariaLabel="Workout catalogue"
				onclick={() => (screen = 'catalogue')}
			>
				106
			</GlassButton>
			<h1 class="wordmark">ritlou</h1>
			<GlassButton
				variant="glass"
				class="nav-pill"
				ariaLabel="Past resets"
				onclick={() => (screen = 'history')}
			>
				History{#if history.length > 0}&nbsp;·&nbsp;{history.length}{/if}
			</GlassButton>
		</header>

		<main class="stack">
			<!-- 1. Type of Reset -->
			<GlassSegmented
				compact
				options={modeOptions}
				value={settings.mode}
				onchange={selectMode}
			/>

			<!-- 2. Duration (min) -->
			<GlassSegmented
				label="Minutes"
				compact
				options={durationOptions}
				value={settings.duration}
				onchange={(d) => (settings = { ...settings, duration: d })}
			/>

			<!-- 3. Mode-specific selectors -->
			{#if settings.mode === 'workout'}
				<div class="panel">
					<div class="section-label">Body Focus · Tap to cycle</div>
					<BodyFigure weights={settings.bodyParts} onchange={handleBodyPartChange} />
				</div>

				<EquipmentGrid
					label="Equipment"
					options={workoutEquipmentOptions}
					selected={settings.equipment}
					ontoggle={toggleWorkoutEquipment}
				/>

				<GlassSegmented
					label="Intensity"
					compact
					options={workoutIntensityOptions}
					value={settings.intensity}
					onchange={(i) => (settings = { ...settings, intensity: i })}
				/>
			{:else if settings.mode === 'stretch'}
				<div class="panel">
					<div class="section-label">Stretch Focus · Tap to cycle</div>
					<BodyFigure weights={settings.bodyParts} onchange={handleBodyPartChange} />
				</div>

				<GlassSegmented
					label="Depth"
					compact
					options={yogaIntensityOptions}
					value={settings.intensity}
					onchange={(i) => (settings = { ...settings, intensity: i })}
				/>
			{:else if settings.mode === 'yoga'}
				<GlassSegmented
					label="Style"
					compact
					options={yogaStyleOptions}
					value={settings.yogaStyle}
					onchange={(s) => (settings = { ...settings, yogaStyle: s })}
				/>

				<GlassSegmented
					label="Focus"
					compact
					options={yogaFocusOptions}
					value={settings.yogaFocus}
					onchange={(f) => (settings = { ...settings, yogaFocus: f })}
				/>

				<EquipmentGrid
					label="Props"
					options={yogaPropOptions}
					selected={settings.yogaProps}
					ontoggle={toggleYogaProp}
				/>

				<GlassSegmented
					label="Intensity"
					compact
					options={yogaIntensityOptions}
					value={settings.intensity}
					onchange={(i) => (settings = { ...settings, intensity: i })}
				/>
			{:else}
				<GlassSegmented
					label="Practice"
					compact
					options={meditationStyleOptions}
					value={settings.meditationStyle}
					onchange={(s) => (settings = { ...settings, meditationStyle: s })}
				/>

				<GlassSegmented
					label="Guidance"
					options={guidanceOptions}
					value={settings.guidance}
					onchange={(g) => (settings = { ...settings, guidance: g })}
				/>

				<div class="voice-box">
					<div class="section-label">Audio</div>
					<GlassSurface padding="6px" radius="var(--radius-pill)">
						<div class="voice-row three-col">
							<GlassButton
								variant="glass"
								active={settings.voiceEnabled}
								class="audio-toggle"
								onclick={() =>
									(settings = { ...settings, voiceEnabled: !settings.voiceEnabled })}
							>
								Voice
							</GlassButton>
							<GlassButton
								variant="glass"
								active={settings.soundEnabled}
								class="audio-toggle"
								onclick={() =>
									(settings = { ...settings, soundEnabled: !settings.soundEnabled })}
							>
								Bells
							</GlassButton>
							<GlassButton
								variant="glass"
								active={settings.ambientEnabled}
								class="audio-toggle"
								onclick={() =>
									(settings = { ...settings, ambientEnabled: !settings.ambientEnabled })}
							>
								Ambient
							</GlassButton>
						</div>
					</GlassSurface>
				</div>
			{/if}

			<!-- 4. Optional Personal Rituals (off by default) -->
			<div class="rituals-box">
				<div class="section-label">Rituals · Optional</div>
				<div class="ritual-chips" role="group" aria-label="Optional rituals">
					{#each modeRituals as r (r.id)}
						<button
							type="button"
							class={['ritual-chip', (settings.rituals ?? []).includes(r.id) && 'active']}
							aria-pressed={(settings.rituals ?? []).includes(r.id)}
							onclick={() => toggleRitual(r.id)}
						>
							<span class="ritual-plus" aria-hidden="true"
								>{(settings.rituals ?? []).includes(r.id) ? '✓' : '+'}</span
							>
							<span>{r.label}</span>
						</button>
					{/each}
				</div>
			</div>

			<!-- 5. Optional Spotify / Apple Music Playlists -->
			<MusicPicker
				mode={settings.mode}
				onopenExternal={() => {
					if (settings.mode === 'meditation' && settings.ambientEnabled) {
						settings = { ...settings, ambientEnabled: false };
					}
				}}
			/>
		</main>

		<!-- Split 3/4 Start + 1/4 Visual Timeline Preview dock -->
		<footer class="start-dock">
			<GlassButton
				variant="primary"
				class="start-main"
				onclick={() => startGeneratedSession()}
			>
				Start
			</GlassButton>
			<GlassButton
				variant="glass"
				active={showPreview}
				class="preview-btn"
				ariaLabel={showPreview ? 'Hide session plan' : 'Preview planned exercises'}
				title={showPreview ? 'Hide timeline' : 'Preview timeline'}
				onclick={togglePreview}
			>
				<svg
					viewBox="0 0 24 24"
					width="21"
					height="21"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<line x1="8" y1="6" x2="20" y2="6" />
					<line x1="8" y1="12" x2="20" y2="12" />
					<line x1="8" y1="18" x2="20" y2="18" />
					<circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none" />
					<circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none" />
					<circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none" />
				</svg>
			</GlassButton>
		</footer>

		{#if showPreview && previewSession}
			<section class="timeline-section" bind:this={timelineEl} aria-label="Session preview">
				<SessionTimeline
					session={previewSession}
					onshuffle={shufflePreview}
					onselectStep={(step) => (previewStep = step)}
					onstart={() => startGeneratedSession()}
				/>
			</section>
		{/if}
	</div>

	<InfoModal step={previewStep} open={previewStep !== null} onclose={() => (previewStep = null)} />
{/if}

<style>
	.shell {
		width: 100%;
		max-width: var(--max-w);
		margin: 0 auto;
		min-height: 100dvh;
		padding: 18px 18px calc(28px + env(safe-area-inset-bottom, 0px));
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.brand-bar {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		padding-top: 4px;
	}
	.wordmark {
		margin: 0;
		font-size: 1.625rem;
		font-weight: 500;
		letter-spacing: -0.045em;
		text-align: center;
		line-height: 1;
		color: var(--fg);
	}
	.brand-bar :global(.nav-pill) {
		min-height: 36px;
		padding: 0 13px;
		font-size: 0.78rem;
		font-weight: 500;
		color: var(--muted);
	}
	.brand-bar > :global(:first-child) {
		justify-self: start;
	}
	.brand-bar > :global(:last-child) {
		justify-self: end;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 14px;
		justify-content: flex-start;
	}
	.panel {
		width: 100%;
	}
	.voice-box {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.voice-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px;
	}
	.voice-row.three-col {
		grid-template-columns: repeat(3, 1fr);
	}
	.voice-row :global(.audio-toggle) {
		min-height: 44px;
		font-size: 0.84rem;
	}
	.rituals-box {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.ritual-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 7px;
	}
	.ritual-chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 13px;
		border-radius: var(--radius-pill);
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--muted);
		background: var(--glass-bg);
		border: 1px solid var(--glass-border-subtle);
		box-shadow: var(--glass-inset);
		transition:
			background var(--dur-fast) var(--ease-out),
			border-color var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	.ritual-chip:active {
		transform: scale(0.97);
	}
	.ritual-chip.active {
		background: var(--glass-bg-strong);
		border-color: var(--accent);
		color: var(--accent-strong);
		font-weight: 600;
		box-shadow:
			0 0 0 1px var(--accent),
			var(--glass-inset);
	}
	.ritual-plus {
		font-size: 0.82rem;
		font-weight: 700;
		line-height: 1;
	}
	.start-dock {
		display: grid;
		grid-template-columns: 3fr 1fr;
		gap: 10px;
		padding-top: 4px;
	}
	.start-dock :global(.start-main) {
		min-height: 58px;
		font-size: 1.025rem;
		font-weight: 600;
		letter-spacing: 0.01em;
	}
	.start-dock :global(.preview-btn) {
		min-height: 58px;
		padding: 0;
	}
	.timeline-section {
		padding-top: 10px;
		scroll-margin-top: 16px;
	}
</style>
