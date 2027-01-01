/**
 * Pre-renders spoken phrases to static/audio/voice/<hash>.mp3 and writes
 * src/lib/audio/voice-manifest.ts. Needs Node >= 22.18.
 *
 * - Meditation phrases: rendered with ElevenLabs `eleven_v4` (Bill) when
 *   ELEVENLABS_API_KEY or ELEVENLABS_KEY_FILE is set (pass --force-meditation
 *   to re-render existing meditation clips).
 * - Workout / Stretch / Yoga cues: rendered locally with Kokoro-82M (needs ffmpeg).
 *
 * Clips already on disk are skipped unless --force-meditation is passed.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { normalizePhrase } from '../src/lib/audio/normalize-phrase.ts';
import { EXERCISES } from '../src/lib/data/exercises.ts';
import {
	MEDITATION_ONE_MIN_CLOSINGS,
	MEDITATION_OPENINGS,
	MEDITATION_REFLECTIONS,
	MEDITATION_SEGMENTS
} from '../src/lib/data/meditation.ts';
import { YOGA_POSES } from '../src/lib/data/yoga-poses.ts';

const KOKORO_VOICE = 'bf_emma';
const SPEED = { meditation: 0.9, announcement: 0.96 };
const ELEVENLABS_VOICE_ID = 'pqHfZKP75CvOlQylNhV4'; // Bill — Wise, Mature, Balanced
const ELEVENLABS_MODEL_ID = 'eleven_v4';
const ELEVENLABS_SETTINGS = { stability: 0.74, similarity_boost: 0.78 };
const OUT_DIR = fileURLToPath(new URL('../static/audio/voice/', import.meta.url));
const MANIFEST = fileURLToPath(new URL('../src/lib/audio/voice-manifest.ts', import.meta.url));

const FORCE_MEDITATION = process.argv.includes('--force-meditation');
const MEDITATION_ONLY = process.argv.includes('--meditation-only');

const ELEVENLABS_KEY = (
	process.env.ELEVENLABS_API_KEY ||
	(process.env.ELEVENLABS_KEY_FILE && existsSync(process.env.ELEVENLABS_KEY_FILE)
		? readFileSync(process.env.ELEVENLABS_KEY_FILE, 'utf8')
		: '')
).trim();

const NUMERALS = { I: 'One', II: 'Two', III: 'Three' };

/** Spells out what Kokoro misreads: "Warrior I" -> "eye", "Warrior II" -> "Roman two". */
function toSpeech(text) {
	return text
		.replace(/ (I{1,3})(?=,|$)/g, (_, numeral) => ` ${NUMERALS[numeral]}`)
		.replace('Y-T-W', 'Y, T, W');
}

/** key -> { text, speed, hash, kind: 'cue' | 'meditation' | 'legacy_meditation' } */
const phrases = new Map();
const keyByHash = new Map();

function add(text, speed, kind) {
	const key = normalizePhrase(text);
	if (!key) return;
	if (phrases.has(key)) {
		// Upgrade legacy_meditation -> meditation if shared
		if (kind === 'meditation') phrases.get(key).kind = 'meditation';
		return;
	}
	const hash = createHash('sha1').update(key).digest('hex').slice(0, 10);
	if (keyByHash.has(hash)) {
		throw new Error(`Hash collision: "${key}" and "${keyByHash.get(hash)}"`);
	}
	keyByHash.set(hash, key);
	phrases.set(key, { text, speed, hash, kind });
}

// These strings must match what SessionPlayer.svelte passes to voiceEngine.speak().
for (const { name, bilateral } of [...EXERCISES, ...YOGA_POSES]) {
	add(name, SPEED.announcement, 'cue');
	if (bilateral) {
		add(`${name}, left side`, SPEED.announcement, 'cue');
		add(`${name}, right side`, SPEED.announcement, 'cue');
	}
}
for (const { name } of EXERCISES) add(`Rest. Next: ${name}`, SPEED.announcement, 'cue');
for (const segment of MEDITATION_SEGMENTS) {
	for (const cue of segment.cues) add(cue.text, SPEED.meditation, 'legacy_meditation');
}
for (const opening of MEDITATION_OPENINGS) {
	for (const cue of opening.cues) add(cue.text, SPEED.meditation, 'meditation');
}
for (const reflection of MEDITATION_REFLECTIONS) {
	add(reflection.text, SPEED.meditation, 'meditation');
}
for (const closing of MEDITATION_ONE_MIN_CLOSINGS) {
	add(closing.text, SPEED.meditation, 'meditation');
}
add(
	'Take three slow double-inhales through the nose, and sigh out softly through the mouth.',
	SPEED.meditation,
	'meditation'
);
add(
	'Bring to mind one quiet thing you are grateful for today, and let it rest in your chest.',
	SPEED.meditation,
	'meditation'
);

/** Encodes via a temp file so an interrupted run never leaves a truncated clip behind. */
async function encodeMp3(samples, outPath) {
	const tmp = `${outPath}.tmp`;
	try {
		await new Promise((resolve, reject) => {
			const ff = spawn(
				'ffmpeg',
				['-loglevel', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', 'pipe:0',
					'-codec:a', 'libmp3lame', '-b:a', '48k', '-f', 'mp3', '-y', tmp],
				{ stdio: ['pipe', 'inherit', 'inherit'] }
			);
			ff.on('error', reject);
			ff.on('close', (code) =>
				code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))
			);
			ff.stdin.on('error', () => {});
			ff.stdin.end(Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
		});
		await rename(tmp, outPath);
	} finally {
		await rm(tmp, { force: true });
	}
}

async function renderElevenLabs(text, outPath) {
	const res = await fetch(
		`https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS_VOICE_ID}?output_format=mp3_44100_64`,
		{
			method: 'POST',
			headers: {
				'xi-api-key': ELEVENLABS_KEY,
				'Content-Type': 'application/json',
				Accept: 'audio/mpeg'
			},
			body: JSON.stringify({
				text,
				model_id: ELEVENLABS_MODEL_ID,
				voice_settings: ELEVENLABS_SETTINGS
			})
		}
	);
	if (!res.ok) {
		throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
	}
	const buf = Buffer.from(await res.arrayBuffer());
	const tmp = `${outPath}.tmp`;
	await writeFile(tmp, buf);
	await rename(tmp, outPath);
}

await mkdir(OUT_DIR, { recursive: true });

const toRenderMeditation = [...phrases.values()].filter(
	(p) =>
		p.kind === 'meditation' &&
		(FORCE_MEDITATION || !existsSync(`${OUT_DIR}${p.hash}.mp3`))
);

const toRenderKokoro = MEDITATION_ONLY
	? []
	: [...phrases.values()].filter(
			(p) =>
				(p.kind !== 'meditation' || !ELEVENLABS_KEY) &&
				!existsSync(`${OUT_DIR}${p.hash}.mp3`)
		);

console.log(
	`${phrases.size} total phrases | ${toRenderMeditation.length} meditation (ElevenLabs) | ${toRenderKokoro.length} cues (Kokoro)`
);

if (toRenderMeditation.length > 0 && ELEVENLABS_KEY) {
	for (const [i, { text, hash }] of toRenderMeditation.entries()) {
		await renderElevenLabs(text, `${OUT_DIR}${hash}.mp3`);
		console.log(`[EL ${i + 1}/${toRenderMeditation.length}] ${hash} ${text}`);
	}
}

if (toRenderKokoro.length > 0) {
	const { KokoroTTS } = await import('kokoro-js');
	const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
		dtype: 'fp32',
		device: 'cpu'
	});
	for (const [i, { text, speed, hash }] of toRenderKokoro.entries()) {
		const { audio, sampling_rate } = await tts.generate(toSpeech(text), {
			voice: KOKORO_VOICE,
			speed
		});
		if (sampling_rate !== 24000) throw new Error(`Unexpected sample rate ${sampling_rate}`);
		await encodeMp3(audio, `${OUT_DIR}${hash}.mp3`);
		console.log(`[Kokoro ${i + 1}/${toRenderKokoro.length}] ${hash} ${text}`);
	}
}

// Only include clips that actually exist on disk so missing clips gracefully fall back
const entries = [...phrases]
	.filter(([, { hash }]) => existsSync(`${OUT_DIR}${hash}.mp3`))
	.sort(([a], [b]) => (a < b ? -1 : 1))
	.map(([key, { hash }]) => `\t${JSON.stringify(key)}: '/audio/voice/${hash}.mp3'`);

await writeFile(
	MANIFEST,
	`// Generated by scripts/generate-voice.mjs (npm run generate:voice). Do not edit.
export { normalizePhrase } from './normalize-phrase';

/** Normalized phrase -> pre-rendered clip URL. */
export const VOICE_MANIFEST: Record<string, string> = {
${entries.join(',\n')}
};
`
);
console.log(`Wrote manifest with ${entries.length} entries`);
