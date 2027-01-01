/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
/**
 * Launches the app from the device instead of the network. Each build precaches its own shell
 * (`/`, JS, CSS, icons); voice clips are cached as they are played.
 *
 * Deleting this file does NOT remove the worker: browsers keep the last one when the script is
 * a 404. To retire it, or to get out of a bad release, deploy this as the whole worker instead:
 *
 *   const sw = self as unknown as ServiceWorkerGlobalScope;
 *   sw.addEventListener('install', () => void sw.skipWaiting());
 *   sw.addEventListener('activate', (event) => event.waitUntil((async () => {
 *     for (const name of await caches.keys()) await caches.delete(name);
 *     await sw.registration.unregister();
 *   })()));
 */
import { build, files, version } from '$service-worker';
import { FONT_CACHE, warmFonts } from './google-fonts';

const sw = self as unknown as ServiceWorkerGlobalScope;

const SHELL_PREFIX = 'shell-';
const SHELL = SHELL_PREFIX + version;
const VOICE = 'voice-v1';
/** About 4 MB of typical clips, 6.5 MB if they were the 200 longest. */
const MAX_CLIPS = 200;

const PRECACHE = new Set([...build, ...files]); // `files` leaves out audio, see svelte.config.js

const lookUp = (path: string, cacheName?: string) =>
	caches.match(path, { cacheName }).catch(() => undefined);

async function installShell() {
	const html = await fetch('/', { cache: 'no-cache' });
	const chunks = (await html.clone().text()).match(/_app\/immutable\/[\w./-]+\.(?:js|css)/g) ?? [];
	// Around a deploy, `/` can come from another build than this worker. Fail, and retry next launch.
	if (!html.ok || !chunks.length || chunks.some((path) => !PRECACHE.has(`/${path}`))) {
		throw new Error('Page does not match this build');
	}
	try {
		const cache = await caches.open(SHELL);
		await cache.addAll([...PRECACHE]);
		await cache.put('/', html); // last, so a shell with `/` is complete
	} catch (err) {
		await caches.delete(SHELL);
		throw err;
	}
}

async function deleteOldCaches() {
	const names = await caches.keys();
	// Pages still open on the previous build may yet load a chunk the server no longer has.
	let previous: string | undefined;
	for (const name of names) {
		if (name.startsWith(SHELL_PREFIX) && name !== SHELL && (await lookUp('/', name))) previous = name;
	}
	const keep = [SHELL, previous, VOICE, FONT_CACHE];
	await Promise.all(names.filter((name) => !keep.includes(name)).map((name) => caches.delete(name)));
}

async function fromShell(path: string, request: Request): Promise<Response> {
	return (await lookUp(path, SHELL)) ?? (await lookUp(path)) ?? fetch(request);
}

async function storeClip(url: string, res: Response) {
	const cache = await caches.open(VOICE);
	await cache.put(url, res);
	for (const oldest of (await cache.keys()).slice(0, -MAX_CLIPS)) await cache.delete(oldest);
}

/** Clip URLs hash the phrase, not the audio, so a re-rendered clip is only found by asking. */
async function refreshClip(url: string, cached: Response) {
	const res = await fetch(url, { headers: { 'if-none-match': cached.headers.get('etag') ?? '' } });
	if (res.status === 200) await storeClip(url, res);
}

async function voiceClip(event: FetchEvent): Promise<Response> {
	const { url } = event.request;
	const cached = await lookUp(url, VOICE);
	if (cached) {
		event.waitUntil(refreshClip(url, cached).catch(() => {}));
		return cached;
	}
	const res = await fetch(event.request);
	if (res.status === 200) event.waitUntil(storeClip(url, res.clone()).catch(() => {}));
	return res;
}

sw.addEventListener('install', (event) => {
	event.waitUntil(installShell().then(() => sw.skipWaiting()));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(deleteOldCaches().then(() => sw.clients.claim()));
	void warmFonts(SHELL).catch(() => {});
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	const { origin, pathname, search } = new URL(request.url);
	if (request.method !== 'GET' || request.headers.has('range') || origin !== sw.location.origin) return;

	if (request.mode === 'navigate') {
		if (pathname === '/') event.respondWith(fromShell('/', request));
	} else if (PRECACHE.has(pathname + search) || pathname.startsWith('/_app/immutable/')) {
		event.respondWith(fromShell(pathname, request));
	} else if (pathname.startsWith('/audio/')) {
		event.respondWith(voiceClip(event));
	}
});
