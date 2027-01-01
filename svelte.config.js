import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter(),
		serviceWorker: {
			// Precached on the first visit: never the voice library (13 MB).
			files: (file) => !file.startsWith('audio/') && !file.includes('.DS_Store')
		}
	}
};

export default config;
