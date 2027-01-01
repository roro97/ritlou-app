/**
 * Pure Web Audio API minimal sound synthesis.
 * Zero external audio assets — works offline and on mobile Safari after user gesture.
 */

let ctx: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	if (!ctx) {
		const AudioCtx =
			window.AudioContext ||
			(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AudioCtx) return null;
		ctx = new AudioCtx();
	}
	if (ctx.state === 'suspended') {
		ctx.resume().catch(() => {});
	}
	return ctx;
}

/** The context a tap already created, if any. Never creates or resumes one, so it is safe outside a tap. */
export function peekAudioContext(): AudioContext | null {
	return ctx;
}

function getContext(): AudioContext | null {
	return getSharedAudioContext();
}

let silentAudioEl: HTMLAudioElement | null = null;
// 1-sample silent PCM WAV data URI — shifts iOS Safari into 'playback' audio session
// so sound works reliably even when the iPhone hardware mute switch is on.
const SILENT_WAV =
	'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function isAudioUnlocked(): boolean {
	if (!ctx) return false;
	return ctx.state === 'running';
}

/** Call on user tap (e.g. Start button) to unlock iOS/mobile audio, including silent-switch bypass */
export function unlockAudio(): void {
	if (typeof window === 'undefined') return;

	// iOS 17+ Safari AudioSession API: request 'playback' so silent switch doesn't mute guided audio
	const nav = navigator as Navigator & { audioSession?: { type: string } };
	if (nav.audioSession) {
		try {
			nav.audioSession.type = 'playback';
		} catch {
			// Ignore if unsupported
		}
	}

	// HTML5 <audio> silent ping: wakes playback channel on older iOS Safari too
	try {
		if (!silentAudioEl) {
			silentAudioEl = new Audio(SILENT_WAV);
			silentAudioEl.setAttribute('playsinline', '');
			silentAudioEl.volume = 0.01;
		}
		silentAudioEl.currentTime = 0;
		void silentAudioEl.play().catch(() => {});
	} catch {
		// Ignore
	}

	const c = getContext();
	if (!c) return;
	if (c.state === 'suspended') {
		c.resume().catch(() => {});
	}
	const buf = c.createBuffer(1, 1, 22050);
	const src = c.createBufferSource();
	src.buffer = buf;
	src.connect(c.destination);
	src.start(0);
}

/** Crisp minimal tick for 3-2-1 countdown */
export function playCountdownTick(final = false): void {
	const c = getContext();
	if (!c) return;

	const now = c.currentTime;
	const osc = c.createOscillator();
	const gain = c.createGain();

	osc.type = 'sine';
	osc.frequency.setValueAtTime(final ? 880 : 520, now);

	gain.gain.setValueAtTime(0.0001, now);
	gain.gain.exponentialRampToValueAtTime(final ? 0.22 : 0.14, now + 0.01);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + (final ? 0.35 : 0.14));

	osc.connect(gain);
	gain.connect(c.destination);
	osc.start(now);
	osc.stop(now + (final ? 0.38 : 0.16));
}

/** Subtle two-tone transition cue between workout exercises */
export function playStepTransition(): void {
	const c = getContext();
	if (!c) return;

	const now = c.currentTime;
	[440, 660].forEach((freq, i) => {
		const osc = c.createOscillator();
		const gain = c.createGain();
		const t = now + i * 0.09;
		osc.type = 'sine';
		osc.frequency.setValueAtTime(freq, t);
		gain.gain.setValueAtTime(0.0001, t);
		gain.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
		gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
		osc.connect(gain);
		gain.connect(c.destination);
		osc.start(t);
		osc.stop(t + 0.3);
	});
}

/** Soft low pulse for entering a rest period */
export function playRestCue(): void {
	const c = getContext();
	if (!c) return;
	const now = c.currentTime;
	const osc = c.createOscillator();
	const gain = c.createGain();
	osc.type = 'sine';
	osc.frequency.setValueAtTime(330, now);
	gain.gain.setValueAtTime(0.0001, now);
	gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
	osc.connect(gain);
	gain.connect(c.destination);
	osc.start(now);
	osc.stop(now + 0.35);
}

interface BowlPartial {
	freq: number;
	amp: number;
	decay: number;
}

/** Strikes a synthesized bowl: inharmonic sine partials, each with its own decay. */
function strikeBowl(partials: BowlPartial[], level: number, attackSec: number): void {
	const c = getContext();
	if (!c) return;

	const now = c.currentTime;
	const master = c.createGain();
	master.gain.setValueAtTime(level, now);
	master.connect(c.destination);

	for (const p of partials) {
		const osc = c.createOscillator();
		const gain = c.createGain();
		osc.type = 'sine';
		osc.frequency.setValueAtTime(p.freq, now);

		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.linearRampToValueAtTime(p.amp, now + attackSec);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

		osc.connect(gain);
		gain.connect(master);
		osc.start(now);
		osc.stop(now + p.decay + 0.05);
	}
}

/**
 * Warm synthesized singing bowl chime for yoga & meditation transitions.
 * Layered inharmonic partials mimicking a bronze singing bowl.
 */
export function playSingingBowl(durationSec = 3.2): void {
	strikeBowl(
		[
			{ freq: 220, amp: 0.55, decay: durationSec },
			{ freq: 608, amp: 0.28, decay: durationSec * 0.72 },
			{ freq: 1188, amp: 0.12, decay: durationSec * 0.45 },
			{ freq: 221.5, amp: 0.25, decay: durationSec * 0.9 } // gentle beating
		],
		0.18,
		0.04
	);
}

/**
 * Delicate chime for mid-meditation notices and the one-minute-remaining cue.
 * Tuned to D4 so it rings in key with the ambient drone; quieter than the opening
 * bowl, with a slower attack and far less of the bright upper partials.
 */
export function playGentleIntervalBell(): void {
	strikeBowl(
		[
			{ freq: 293.66, amp: 0.55, decay: 5 },
			{ freq: 294.36, amp: 0.25, decay: 4.6 }, // slow shimmer
			{ freq: 146.83, amp: 0.16, decay: 3.6 }, // body an octave below
			{ freq: 810.5, amp: 0.07, decay: 2.2 }
		],
		0.11,
		0.07
	);
}

// ───────────────────────── Ambient meditation soundscape ─────────────────────────
// Inspired by Akira Kosemura & haruka nakamura ("Afterglow") and Void Xxiivoid ("Falling Asleep in the Rain"):
// 1. Warm shimmering D-major9 pad drone with breath-like filter swell
// 2. Whisper-soft filtered pink-noise rain veil (zero loop seam)
// 3. Sparse, muted felt-piano pentatonic notes drifting every 7-15 s

const DRONE_LEVEL = 0.125;
const RAIN_LEVEL = 0.022;
const DRONE_FADE_IN_SEC = 3.5;
const DRONE_FADE_OUT_SEC = 4;
/** Filter cutoff sweeps 260-520 Hz, one breath-like swell every ~18 s. */
const DRONE_CUTOFF_HZ = 390;
const DRONE_CUTOFF_DEPTH_HZ = 130;
const DRONE_SWELL_HZ = 0.055;

/**
 * Open D major voicing. Each note is a pair of oscillators at freq +/- detune. The pairs
 * beat at different rates and with unequal levels, so the chord shimmers instead of
 * throbbing in unison. `amp` values sum to 1, which caps the peak at DRONE_LEVEL.
 * `driftHz` slowly rises and falls each note's level, so the blend never quite repeats.
 */
const DRONE_VOICES: {
	freq: number;
	detune: number;
	amp: number;
	driftHz: number;
	color: OscillatorType;
}[] = [
	{ freq: 73.42, detune: 0.14, amp: 0.34, driftHz: 0.019, color: 'triangle' }, // D2
	{ freq: 110.0, detune: 0.2, amp: 0.24, driftHz: 0.027, color: 'triangle' }, // A2
	{ freq: 146.83, detune: 0.27, amp: 0.2, driftHz: 0.023, color: 'triangle' }, // D3
	{ freq: 185.0, detune: 0.33, amp: 0.08, driftHz: 0.031, color: 'sine' }, // F#3
	{ freq: 220.0, detune: 0.4, amp: 0.14, driftHz: 0.037, color: 'triangle' } // A3
];
/** Share of a note's level that drifts; the rest is constant. */
const DRONE_DRIFT = 0.22;

/** Warm D-major9 pentatonic notes for sparse felt-piano overtones */
const FELT_NOTES_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];

interface Drone {
	ctx: AudioContext;
	sources: AudioScheduledSourceNode[];
	/** Used only for the fade-out, so stopping mid fade-in cannot click. */
	fadeOut: GainNode;
	noteTimer: ReturnType<typeof setTimeout> | null;
}

let drone: Drone | null = null;

/** Generates a 4-second seamless pink-noise buffer for gentle distant rain texture */
function createPinkNoiseBuffer(c: AudioContext): AudioBuffer {
	const length = c.sampleRate * 4;
	const buffer = c.createBuffer(1, length, c.sampleRate);
	const data = buffer.getChannelData(0);
	let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
	for (let i = 0; i < length; i++) {
		const white = Math.random() * 2 - 1;
		b0 = 0.99886 * b0 + white * 0.0555179;
		b1 = 0.99332 * b1 + white * 0.0750759;
		b2 = 0.96900 * b2 + white * 0.1538520;
		b3 = 0.86650 * b3 + white * 0.3104856;
		b4 = 0.55000 * b4 + white * 0.5329522;
		b5 = -0.7616 * b5 - white * 0.0168980;
		data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
		b6 = white * 0.115926;
	}
	return buffer;
}

/** Plays a single whisper-soft, muted felt-piano note into `destination` */
function playFeltNote(c: AudioContext, destination: AudioNode): void {
	if (c.state !== 'running') return;
	const now = c.currentTime;
	const freq = FELT_NOTES_HZ[Math.floor(Math.random() * FELT_NOTES_HZ.length)];

	const lp = c.createBiquadFilter();
	lp.type = 'lowpass';
	lp.frequency.setValueAtTime(920, now);
	lp.frequency.exponentialRampToValueAtTime(340, now + 4.8);
	lp.connect(destination);

	const env = c.createGain();
	env.gain.setValueAtTime(0.0001, now);
	env.gain.linearRampToValueAtTime(0.048, now + 0.085); // soft felt hammer attack
	env.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);
	env.connect(lp);

	// Fundamental + quiet octave harmonic for warm piano-like body
	const osc1 = c.createOscillator();
	osc1.type = 'triangle';
	osc1.frequency.setValueAtTime(freq, now);
	osc1.connect(env);
	osc1.start(now);
	osc1.stop(now + 5.7);

	const osc2 = c.createOscillator();
	const subGain = c.createGain();
	subGain.gain.setValueAtTime(0.22, now);
	osc2.type = 'sine';
	osc2.frequency.setValueAtTime(freq * 2, now);
	osc2.connect(subGain);
	subGain.connect(env);
	osc2.start(now);
	osc2.stop(now + 3.2);
}

/**
 * Starts the warm generative ambient soundscape (shimmering D-major pad, distant rain veil,
 * and sparse felt-piano notes). Runs indefinitely with no loop seam.
 * Does nothing if already playing. Call unlockAudio() on a tap first.
 */
export function startAmbientDrone(): void {
	if (drone) return;
	const c = getContext();
	if (!c) return;

	const now = c.currentTime;
	const sources: AudioScheduledSourceNode[] = [];
	const addOscillator = (type: OscillatorType, freq: number, target: AudioNode | AudioParam) => {
		const osc = c.createOscillator();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, now);
		if (target instanceof AudioParam) osc.connect(target);
		else osc.connect(target);
		osc.start(now);
		sources.push(osc);
	};
	const addGain = (value: number, target: AudioNode | AudioParam): GainNode => {
		const gain = c.createGain();
		gain.gain.setValueAtTime(value, now);
		if (target instanceof AudioParam) gain.connect(target);
		else gain.connect(target);
		return gain;
	};

	const fadeOut = addGain(1, c.destination);
	const master = addGain(0, fadeOut);
	master.gain.linearRampToValueAtTime(DRONE_LEVEL, now + DRONE_FADE_IN_SEC);

	// 1. Shimmering D-major pad drone
	const filter = c.createBiquadFilter();
	filter.type = 'lowpass';
	filter.Q.setValueAtTime(-3, now);
	filter.frequency.setValueAtTime(DRONE_CUTOFF_HZ, now);
	filter.connect(master);
	addOscillator('sine', DRONE_SWELL_HZ, addGain(DRONE_CUTOFF_DEPTH_HZ, filter.frequency));

	for (const { freq, detune, amp, driftHz, color } of DRONE_VOICES) {
		const voice = addGain(amp * (1 - DRONE_DRIFT), filter);
		addOscillator('sine', driftHz, addGain(amp * DRONE_DRIFT, voice.gain));
		addOscillator('sine', freq - detune, addGain(0.64, voice));
		addOscillator(color, freq + detune, addGain(0.36, voice));
	}

	// 2. Gentle warm rain veil (filtered pink noise)
	const rainGain = addGain(0, fadeOut);
	rainGain.gain.linearRampToValueAtTime(RAIN_LEVEL, now + DRONE_FADE_IN_SEC + 1);
	const rainFilter = c.createBiquadFilter();
	rainFilter.type = 'lowpass';
	rainFilter.frequency.setValueAtTime(720, now);
	rainFilter.connect(rainGain);

	const rainSource = c.createBufferSource();
	rainSource.buffer = createPinkNoiseBuffer(c);
	rainSource.loop = true;
	rainSource.connect(rainFilter);
	rainSource.start(now);
	sources.push(rainSource);

	// 3. Sparse felt-piano notes every 7-15 seconds
	const feltBus = addGain(1, fadeOut);
	const activeDrone: Drone = { ctx: c, sources, fadeOut, noteTimer: null };
	drone = activeDrone;

	const scheduleNextNote = (initial = false) => {
		const delayMs = initial ? 4500 + Math.random() * 3500 : 7500 + Math.random() * 7500;
		activeDrone.noteTimer = setTimeout(() => {
			if (drone !== activeDrone) return;
			playFeltNote(c, feltBus);
			scheduleNextNote(false);
		}, delayMs);
	};
	scheduleNextNote(true);
}

/** Fades the ambient soundscape to silence and releases it. Safe to call when nothing is playing. */
export function stopAmbientDrone(fadeSec = DRONE_FADE_OUT_SEC): void {
	if (!drone) return;
	const { ctx: c, sources, fadeOut, noteTimer } = drone;
	drone = null;
	if (noteTimer) clearTimeout(noteTimer);

	const now = c.currentTime;
	// A suspended context's clock is frozen: drop the sound now, or it would resurface on resume.
	if (c.state !== 'running') {
		fadeOut.disconnect();
		for (const src of sources) {
			try {
				src.stop();
			} catch {
				// Ignore already stopped
			}
		}
		return;
	}

	const end = now + Math.max(0.05, fadeSec);
	fadeOut.gain.setValueAtTime(1, now);
	fadeOut.gain.exponentialRampToValueAtTime(0.0001, end);
	sources[0].onended = () => fadeOut.disconnect();
	for (const src of sources) {
		try {
			src.stop(end + 0.05);
		} catch {
			// Ignore already stopped
		}
	}
}

/** True from startAmbientDrone() until stopAmbientDrone(), not during the fade-out tail. */
export function isAmbientPlaying(): boolean {
	return drone !== null;
}
