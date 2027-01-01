import { browser } from '$app/environment';
import type { CompletedReset, ResetSettings } from '$lib/types';

const SETTINGS_KEY = 'reset:settings:v1';
const HISTORY_KEY = 'reset:history:v1';

export const DEFAULT_SETTINGS: ResetSettings = {
	mode: 'workout',
	duration: 25,
	intensity: 2,
	bodyParts: {
		shoulders: 1,
		chest: 2,
		back: 2,
		arms: 1,
		core: 2,
		glutes: 2,
		legs: 2
	},
	equipment: ['none', 'mat'],
	yogaStyle: 'iyengar',
	yogaFocus: 'spine',
	yogaProps: ['mat', 'blocks', 'belt'],
	meditationStyle: 'breath',
	guidance: 'guided',
	voiceEnabled: true,
	soundEnabled: true,
	ambientEnabled: true,
	rituals: []
};

export function loadSettings(): ResetSettings {
	if (!browser) return structuredClone(DEFAULT_SETTINGS);
	try {
		const raw = localStorage.getItem(SETTINGS_KEY);
		if (!raw) return structuredClone(DEFAULT_SETTINGS);
		const parsed = JSON.parse(raw) as Partial<ResetSettings>;
		return {
			...structuredClone(DEFAULT_SETTINGS),
			...parsed,
			bodyParts: {
				...DEFAULT_SETTINGS.bodyParts,
				...(parsed.bodyParts ?? {})
			}
		};
	} catch {
		return structuredClone(DEFAULT_SETTINGS);
	}
}

export function saveSettings(settings: ResetSettings): void {
	if (!browser) return;
	try {
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
	} catch {
		// Ignore quota or private mode errors
	}
}

export function loadHistory(): CompletedReset[] {
	if (!browser) return [];
	try {
		const raw = localStorage.getItem(HISTORY_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

export function appendHistory(entry: CompletedReset): CompletedReset[] {
	const current = loadHistory();
	const updated = [entry, ...current].slice(0, 200);
	if (browser) {
		try {
			localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
		} catch {
			// Ignore quota errors
		}
	}
	return updated;
}

export function deleteHistoryEntry(id: string): CompletedReset[] {
	const updated = loadHistory().filter((item) => item.id !== id);
	if (browser) {
		try {
			localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
		} catch {
			// Ignore
		}
	}
	return updated;
}

export function clearHistory(): void {
	if (!browser) return;
	try {
		localStorage.removeItem(HISTORY_KEY);
	} catch {
		// Ignore
	}
}

/**
 * Returns source IDs used in the last N completed sessions of the same mode,
 * along with recency decay weight (1.0 = most recent, decaying down).
 */
export function getRecentSourceWeights(
	mode: ResetSettings['mode'],
	lookback = 5
): Record<string, number> {
	const history = loadHistory()
		.filter((h) => h.mode === mode)
		.slice(0, lookback);

	const weights: Record<string, number> = {};
	history.forEach((session, idx) => {
		const decay = (lookback - idx) / lookback; // 1.0, 0.8, 0.6, 0.4, 0.2
		for (const srcId of session.sourceIds ?? []) {
			weights[srcId] = Math.max(weights[srcId] ?? 0, decay);
		}
	});
	return weights;
}
