/**
 * Canonical lookup key for a spoken phrase. Shared by the build script
 * (scripts/generate-voice.mjs) and the runtime, so both always agree.
 */
export function normalizePhrase(text: string): string {
	return text
		.normalize('NFKC')
		.replace(/[‘’]/g, "'")
		.replace(/[“”]/g, '"')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
}
