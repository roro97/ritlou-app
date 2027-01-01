/// <reference lib="webworker" />
/**
 * Keeps the render-blocking Google Fonts stylesheet from delaying a launch. Once the font is
 * self-hosted, delete this file and its three mentions in index.ts; `activate` drops the cache.
 */
const sw = self as unknown as ServiceWorkerGlobalScope;

export const FONT_CACHE = 'google-fonts-v1';
const STYLESHEET_TIMEOUT_MS = 1000;

async function load(url: string): Promise<Response> {
	const res = await fetch(url);
	if (res.ok) {
		const copy = res.clone();
		await caches
			.open(FONT_CACHE)
			.then((cache) => cache.put(url, copy))
			.catch(() => {});
	}
	return res;
}

/**
 * The first visit loads the stylesheet before this worker is in control, so fetch it once more.
 * Do not await this in `activate`: a stalled font host would hold up launches.
 */
export async function warmFonts(shell: string) {
	const html = await (await caches.match('/', { cacheName: shell }))?.text();
	const href = html?.match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)?.[0];
	if (href) await load(href.replaceAll('&amp;', '&'));
}

async function respond(event: FetchEvent, url: URL): Promise<Response> {
	const isStylesheet = url.hostname === 'fonts.googleapis.com';
	const cached = await caches
		.match(url.href, { cacheName: FONT_CACHE, ignoreVary: true })
		.catch(() => undefined);
	if (cached && !isStylesheet) return cached; // font file URLs are versioned

	const fresh = load(url.href);
	if (!isStylesheet) return fresh;
	event.waitUntil(fresh.catch(() => {}));
	if (cached) return cached;

	// An empty stylesheet means the system font for this launch, rather than a blank screen.
	const empty = () => new Response('', { headers: { 'content-type': 'text/css' } });
	return Promise.race([
		fresh.catch(empty),
		new Promise<Response>((resolve) => setTimeout(() => resolve(empty()), STYLESHEET_TIMEOUT_MS))
	]);
}

sw.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) event.respondWith(respond(event, url));
});
