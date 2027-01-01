/**
 * Voice playback for `reset`.
 *
 * Every phrase the app speaks is pre-rendered at build time (Kokoro-82M, one voice) by
 * scripts/generate-voice.mjs and served as a small static MP3. Clips play through the shared
 * AudioContext unlocked by the Start tap, so iOS Safari stays audible. Phrases without a clip,
 * or clips that cannot be fetched, fall back to the system voice.
 */

import type { ResetMode } from '$lib/types';
import { getSharedAudioContext, peekAudioContext } from './chimes';
import { normalizePhrase, VOICE_MANIFEST } from './voice-manifest';

/** How long a due phrase waits for its clip before the system voice says it instead. */
const DUE_WAIT_MS = 2500;
/** A request still open after this is treated as stalled, so it cannot block later loads. */
const LOAD_TIMEOUT_MS = 8000;

interface ClipLoad {
	buffer: Promise<AudioBuffer>;
	controller: AbortController;
}

class ResetVoiceEngine {
	private clips = new Map<string, AudioBuffer>();
	private currentSource: AudioBufferSourceNode | null = null;
	/** Loads in progress, shared by prefetch() and speak() so a clip is never requested twice. */
	private loading = new Map<string, ClipLoad>();
	/** Clip of the phrase being spoken; prefetch() must not abort it. */
	private dueUrl: string | null = null;
	/** Bumped by every prefetch(); an older queue stops when it sees a newer value. */
	private prefetchToken = 0;
	/** Bumped by every stop(); async work holding an older token must not play. */
	private speechToken = 0;

	stop(): void {
		this.speechToken += 1;
		this.dueUrl = null;
		if (this.currentSource) {
			try {
				this.currentSource.stop();
			} catch {
				// ignore
			}
			this.currentSource = null;
		}
		if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
			window.speechSynthesis.cancel();
		}
	}

	async speak(text: string, mode: ResetMode = 'meditation'): Promise<void> {
		if (typeof window === 'undefined' || !text.trim()) return;
		this.stop();
		const token = this.speechToken;

		const url = VOICE_MANIFEST[normalizePhrase(text)];
		const audioCtx = url ? getSharedAudioContext() : null;
		if (url && audioCtx) {
			this.dueUrl = url;
			try {
				const buffer = await this.waitForClip(url, audioCtx);
				if (token !== this.speechToken) return;
				if (audioCtx.state !== 'running') await audioCtx.resume();
				if (token !== this.speechToken) return;
				this.playBuffer(buffer, audioCtx, mode);
				return;
			} catch (err) {
				if (token !== this.speechToken) return;
				console.warn('[reset-tts] Voice clip unavailable, using system voice:', err);
			}
		}

		this.speakSystem(text, mode);
	}

	/**
	 * Loads upcoming phrases one at a time, in order, so each is decoded before it is due.
	 * Replaces the previous queue and aborts loads it no longer needs; an empty list just cancels.
	 */
	async prefetch(texts: string[]): Promise<void> {
		const token = ++this.prefetchToken;
		const urls = texts.map((text) => VOICE_MANIFEST[normalizePhrase(text)]).filter(Boolean);
		for (const [url, { controller }] of this.loading) {
			if (url === this.dueUrl || urls.includes(url)) continue;
			this.loading.delete(url);
			controller.abort();
		}

		const audioCtx = peekAudioContext();
		if (!audioCtx) return;
		// The phrase due now gets the connection to itself first.
		if (this.dueUrl) await this.loading.get(this.dueUrl)?.buffer.catch(() => {});
		for (const url of urls) {
			if (token !== this.prefetchToken) return;
			// A failed load is retried by the next prefetch() or by speak().
			await this.loadClip(url, audioCtx).catch(() => {});
		}
	}

	private async waitForClip(url: string, audioCtx: AudioContext): Promise<AudioBuffer> {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const tooLate = new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(new Error(`Timed out waiting for ${url}`)), DUE_WAIT_MS);
		});
		try {
			return await Promise.race([this.loadClip(url, audioCtx), tooLate]);
		} finally {
			clearTimeout(timer);
		}
	}

	private loadClip(url: string, audioCtx: AudioContext): Promise<AudioBuffer> {
		const cached = this.clips.get(url);
		if (cached) return Promise.resolve(cached);
		const pending = this.loading.get(url);
		if (pending) return pending.buffer;

		const controller = new AbortController();
		const load: ClipLoad = {
			controller,
			buffer: this.fetchClip(url, audioCtx, controller).finally(() => {
				if (this.loading.get(url) === load) this.loading.delete(url);
			})
		};
		this.loading.set(url, load);
		return load.buffer;
	}

	private async fetchClip(
		url: string,
		audioCtx: AudioContext,
		controller: AbortController
	): Promise<AudioBuffer> {
		const timer = setTimeout(() => controller.abort(), LOAD_TIMEOUT_MS);
		try {
			const res = await fetch(url, { signal: controller.signal });
			if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
			const buffer = await audioCtx.decodeAudioData(await res.arrayBuffer());
			this.clips.set(url, buffer);
			return buffer;
		} finally {
			clearTimeout(timer);
		}
	}

	private playBuffer(buffer: AudioBuffer, audioCtx: AudioContext, mode: ResetMode): void {
		const source = audioCtx.createBufferSource();
		source.buffer = buffer;
		if (mode === 'meditation') {
			// Gentle 7% slowdown: slightly unhurried and warmer with zero time-stretch artifacts
			source.playbackRate.value = 0.93;
		}
		source.connect(audioCtx.destination);
		source.onended = () => {
			if (this.currentSource === source) this.currentSource = null;
		};
		this.currentSource = source;
		source.start(0);
	}

	private speakSystem(text: string, mode: ResetMode): void {
		if (!('speechSynthesis' in window)) return;
		const utter = new SpeechSynthesisUtterance(text);

		const voices = window.speechSynthesis.getVoices();
		const preferred =
			voices.find((v) =>
				/samantha|serena|martha|karen|daniel|google uk english female/i.test(v.name)
			) || voices.find((v) => v.lang.startsWith('en'));

		if (preferred) utter.voice = preferred;
		utter.rate = mode === 'meditation' ? 0.84 : mode === 'yoga' ? 0.92 : 1.0;
		utter.pitch = mode === 'meditation' ? 0.94 : 1.0;
		utter.volume = 0.92;

		window.speechSynthesis.speak(utter);
	}
}

export const voiceEngine = new ResetVoiceEngine();
