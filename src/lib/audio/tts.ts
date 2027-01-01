/**
 * Voice playback for `reset`.
 *
 * Every phrase the app speaks is pre-rendered at build time (Kokoro-82M, one voice) by
 * scripts/generate-voice.mjs and served as a small static MP3. Clips play through the shared
 * AudioContext unlocked by the Start tap, so iOS Safari stays audible. Phrases without a clip,
 * or clips that cannot be fetched, fall back to the system voice.
 */

import type { ResetMode } from '$lib/types';
import { getSharedAudioContext } from './chimes';
import { normalizePhrase, VOICE_MANIFEST } from './voice-manifest';

class ResetVoiceEngine {
	private clips = new Map<string, AudioBuffer>();
	private currentSource: AudioBufferSourceNode | null = null;
	private inflight: AbortController | null = null;
	/** Bumped by every stop(); async work holding an older token must not play. */
	private speechToken = 0;

	stop(): void {
		this.speechToken += 1;
		this.inflight?.abort();
		this.inflight = null;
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
			try {
				const buffer = await this.loadClip(url, audioCtx);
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

	private async loadClip(url: string, audioCtx: AudioContext): Promise<AudioBuffer> {
		const cached = this.clips.get(url);
		if (cached) return cached;

		const controller = new AbortController();
		this.inflight = controller;
		const res = await fetch(url, { signal: controller.signal });
		if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
		const buffer = await audioCtx.decodeAudioData(await res.arrayBuffer());
		this.clips.set(url, buffer);
		return buffer;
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
