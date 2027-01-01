import type { ResetMode } from '$lib/types';

export type MusicService = 'spotify' | 'appleMusic';

export interface CuratedPlaylist {
	title: string;
	vibe: string;
	url: string;
}

export const MODE_PLAYLISTS: Record<ResetMode, Record<MusicService, CuratedPlaylist[]>> = {
	workout: {
		spotify: [
			{
				title: 'Beast Mode',
				vibe: 'Heavy hip-hop gym hype',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP'
			},
			{
				title: 'Power Workout',
				vibe: 'High-octane strength & cardio',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWUVpAXiEPK8P'
			},
			{
				title: 'Fast Pop Run',
				vibe: 'High-BPM pop cardio cadence',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWVhQ5d3I6DeF'
			},
			{
				title: 'Dance Hits',
				vibe: 'Driving EDM & club energy',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX0BcQWzuB7ZO'
			},
			{
				title: 'Retrowave // Outrun',
				vibe: 'Driving high-focus synthwave',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DXdLEN7aqioXM'
			}
		],
		appleMusic: [
			{
				title: 'Pure Workout',
				vibe: 'Cross-genre flagship gym energy',
				url: 'https://music.apple.com/us/playlist/pure-workout/pl.ad0ee1557e3e4feba314fd70f7982766'
			},
			{
				title: '#GYMFLOW',
				vibe: 'Hard-hitting hip-hop lifting',
				url: 'https://music.apple.com/us/playlist/gymflow/pl.ae7c5093e09e49bcb60ec2a1fa2eec24'
			},
			{
				title: 'High-Energy Workout Mix',
				vibe: 'Fast electronic & dance pulse',
				url: 'https://music.apple.com/us/playlist/high-energy-workout-mix/pl.e2fe463636ee489fad152426aaab8788'
			},
			{
				title: 'Pure Cardio',
				vibe: 'Upbeat high-heart-rate rhythm',
				url: 'https://music.apple.com/us/playlist/pure-cardio/pl.f678e1f1f05a4533930082ecdadfb99d'
			},
			{
				title: 'Pure Motivation',
				vibe: 'Uplifting anthemic push tracks',
				url: 'https://music.apple.com/us/playlist/pure-motivation/pl.047294ae14a24e5993d1f7ab2b127188'
			}
		]
	},
	stretch: {
		spotify: [
			{
				title: 'Peaceful Piano',
				vibe: 'Warm felt & neoclassical piano',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO'
			},
			{
				title: 'lofi beats',
				vibe: 'Mellow chill instrumental beats',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn'
			},
			{
				title: 'Indie Instrumental',
				vibe: 'Soft warm indie instrumentals',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX4UE2DqdZFBH'
			},
			{
				title: 'Lofi Girl — beats to relax',
				vibe: 'Cozy warm lo-fi chill',
				url: 'https://open.spotify.com/playlist/0vvXsWCC9xrXsKd4FyS8kM'
			},
			{
				title: 'Modern Piano Essentials',
				vibe: 'Contemporary neoclassical felt piano',
				url: 'https://open.spotify.com/playlist/5FrTpGrYQPaOPSFL1tHho6'
			}
		],
		appleMusic: [
			{
				title: 'Pure Chill',
				vibe: 'Dreamy slow-tempo cool down',
				url: 'https://music.apple.com/us/playlist/pure-chill/pl.c74ebd652d9f40a1b92dec44dc422a32'
			},
			{
				title: 'Acoustic Chill',
				vibe: 'Warm mellow acoustic indie',
				url: 'https://music.apple.com/us/playlist/acoustic-chill/pl.b5e8dbe8a706496496e1292466839207'
			},
			{
				title: 'Classical Chill',
				vibe: 'Serene contemporary classical calm',
				url: 'https://music.apple.com/us/playlist/classical-chill/pl.5a26d34eb6ec4825976bdef03784537d'
			},
			{
				title: 'Lo-Fi Chill',
				vibe: 'Laid-back nostalgic lo-fi beats',
				url: 'https://music.apple.com/us/playlist/lo-fi-chill/pl.1d5ead185d8a4a9089f3b952770b762c'
			},
			{
				title: 'Guitar Chill',
				vibe: 'Gentle acoustic fingerstyle guitar',
				url: 'https://music.apple.com/us/playlist/guitar-chill/pl.e048686be4f34819ad4373a034c8bf59'
			}
		]
	},
	yoga: {
		spotify: [
			{
				title: 'Yoga & Meditation',
				vibe: 'Grounded mindful ambient flow',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX9uKNf5jGX6m'
			},
			{
				title: 'Floating Through Space',
				vibe: 'Spacious beatless ambient drift',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX1n9whBbBKoL'
			},
			{
				title: 'Stress Relief',
				vibe: 'Gentle acoustic & instrumental calm',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWXe9gFZP0gtP'
			},
			{
				title: 'Yoga Playlist Of The Month',
				vibe: 'Rhythmic downtempo yoga flow',
				url: 'https://open.spotify.com/playlist/1sWPvjZyGYg3xCQQTX94Oj'
			},
			{
				title: 'morning yoga',
				vibe: 'Uplifting acoustic sunrise flow',
				url: 'https://open.spotify.com/playlist/3ZWm6dMnSqJcfDSBxpTstO'
			}
		],
		appleMusic: [
			{
				title: 'Pure Yoga',
				vibe: 'Steady unobtrusive yoga flow',
				url: 'https://music.apple.com/us/playlist/pure-yoga/pl.6e7eb6c06bcd40ec982e24d6af0cd59a'
			},
			{
				title: 'Yoga',
				vibe: 'Flowing ambient & acoustic mat',
				url: 'https://music.apple.com/us/playlist/yoga/pl.d6954e2b2f4f4d558381eb751b907c40'
			},
			{
				title: 'High Vibes Yoga',
				vibe: 'Uplifting rhythmic vinyasa flow',
				url: 'https://music.apple.com/us/playlist/high-vibes-yoga/pl.10555e26fab04dfb81041ae92a76effd'
			},
			{
				title: 'Beats & Breath',
				vibe: 'Soft rhythmic breathwork groove',
				url: 'https://music.apple.com/us/playlist/beats-breath/pl.72a029c5d77f4da8a0793afeb2a8be8b'
			},
			{
				title: 'Flow State',
				vibe: 'Smooth continuous meditative flow',
				url: 'https://music.apple.com/us/playlist/flow-state/pl.de20dc985af84cc2aaef6c9f5f493c3b'
			}
		]
	},
	meditation: {
		spotify: [
			{
				title: 'Peaceful Meditation',
				vibe: 'Soft grounding stillness & tones',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWZqd5JICZI0u'
			},
			{
				title: 'Ambient Relaxation',
				vibe: 'Deep warm beatless ambient drone',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX3Ogo9pFvBkY'
			},
			{
				title: 'Deep Sleep',
				vibe: 'Enveloping dark ambient drones',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWYcDQ1hSjOpY'
			},
			{
				title: 'Nature Sounds',
				vibe: 'Pure rain & forest stillness',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DX4PP3DA4J0N8'
			},
			{
				title: 'Sleep',
				vibe: 'Gentle ambient & felt piano',
				url: 'https://open.spotify.com/playlist/37i9dQZF1DWZd79rJ6a7lp'
			}
		],
		appleMusic: [
			{
				title: 'Pure Meditation',
				vibe: 'Quiet ambient & prayer bowls',
				url: 'https://music.apple.com/us/playlist/pure-meditation/pl.e896478fdf824a93ab2f99165c3a1422'
			},
			{
				title: 'Pure Ambient',
				vibe: 'Expansive beatless ambient soundscapes',
				url: 'https://music.apple.com/us/playlist/pure-ambient/pl.a9bd89e7b22e45cbaac40b58c9d3d09b'
			},
			{
				title: 'Infinite Rain',
				vibe: 'Deep uninterrupted ambient rain',
				url: 'https://music.apple.com/us/playlist/infinite-rain/pl.c724b210445541e7a306561d89761ca2'
			},
			{
				title: 'Sound Bath',
				vibe: 'Resonant singing bowls & drone',
				url: 'https://music.apple.com/us/playlist/sound-bath/pl.fcf37254bdd449e3a815d797ed66840f'
			},
			{
				title: 'Piano Chill',
				vibe: 'Intimate quiet felt-piano repose',
				url: 'https://music.apple.com/us/playlist/piano-chill/pl.cb4d1c09a2df4230a78d0395fe1f8fde'
			}
		]
	}
};
