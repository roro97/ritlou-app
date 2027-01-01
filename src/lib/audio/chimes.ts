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

function getContext(): AudioContext | null {
	return getSharedAudioContext();
}

/** Call on user tap (e.g. Start button) to unlock iOS/mobile audio */
export function unlockAudio(): void {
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

/**
 * Warm synthesized singing bowl chime for yoga & meditation transitions.
 * Layered inharmonic partials mimicking a bronze singing bowl.
 */
export function playSingingBowl(durationSec = 3.2): void {
	const c = getContext();
	if (!c) return;

	const now = c.currentTime;
	const master = c.createGain();
	master.gain.setValueAtTime(0.18, now);
	master.connect(c.destination);

	const partials = [
		{ freq: 220, amp: 0.55, decay: durationSec },
		{ freq: 608, amp: 0.28, decay: durationSec * 0.72 },
		{ freq: 1188, amp: 0.12, decay: durationSec * 0.45 },
		{ freq: 221.5, amp: 0.25, decay: durationSec * 0.9 } // gentle beating
	];

	for (const p of partials) {
		const osc = c.createOscillator();
		const gain = c.createGain();
		osc.type = 'sine';
		osc.frequency.setValueAtTime(p.freq, now);

		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.linearRampToValueAtTime(p.amp, now + 0.04);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

		osc.connect(gain);
		gain.connect(master);
		osc.start(now);
		osc.stop(now + p.decay + 0.05);
	}
}
