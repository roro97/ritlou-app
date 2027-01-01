# reset: open-source, UX and on-device voice research

Researched 31 December 2026. Star counts and licences were read from the GitHub API that day.

**How to read the evidence.** "Measured" means run on this machine (Apple M4 Pro). "Reported" means a third party said so, often a single developer's blog post or PR. "Judgement" is a recommendation from the evidence. No commercial app was used hands-on, nothing was tested on a phone, and no voice was auditioned by ear.

## 1. Main conclusions

1. **Pre-render the voice; do not generate it live.** The meditation and pose cues are fixed text in the content library. Kokoro can speak them once at build time, and users then download small audio files. Measured: about 0.46 MB per minute of speech, versus a 92–326 MB model download per user.
2. **The current `src/lib/audio/tts.ts` is likely to fail on recent iPhones.** It picks the 326 MB model whenever WebGPU exists, and Safari on iOS 26 exposes WebGPU. Another project shipped that same choice and had to reverse it. See section 4.6.
3. **Keep five yoga focuses, but replace `Inversions & Calm` with `Wind Down`.** The current label joins opposite intents and puts a risk-bearing pose family behind a relaxing name. See section 6.
4. **The best next selector is `Avoid`** (wrists, knees, lower back, neck, head-down). It is the one input that changes whether a session is suitable at all.
5. **Safari can erase history.** In a normal Safari tab, `localStorage` is deleted after 7 days of browser use without a visit. Home-screen installs are exempt. A localStorage-only app needs an export button or an install hint.

## 2. Open-source projects

**Licence rule:** MIT, Apache, BSD and Unlicense code can be reused with its notice where required. AGPL/GPL projects are for ideas only unless reset adopts a compatible licence. "None" means no licence was found: all rights reserved, so ideas only.

Feature notes come from READMEs, plus source code where marked †.

### 2.1 Workout (10)

| # | Project | Stars | Licence | Worth borrowing |
|---|---|---:|---|---|
| 1 | [wger](https://github.com/wger-project/wger) | 7,493 | AGPL-3.0 | Automatic progression rules attached to a routine; multilingual exercise wiki |
| 2 | [workout.cool](https://github.com/Snouzy/workout-cool) | 8,786 | MIT | Closest web product: plan building over an exercise database with instructions and video |
| 3 | [LiftLog](https://github.com/LiamMorrow/LiftLog) | 636 | AGPL-3.0 | No sign-up, local storage, "logging that stays out of your way"; sync is optional |
| 4 | [Flex (formerly Flexify)](https://github.com/brandonp2412/Flex) | 472 | MIT | Offline-first; rest timer and history without an account |
| 5 | [Liftosaur](https://github.com/astashov/liftosaur) | 828 | AGPL-3.0 | One PWA wrapped thinly for iOS and Android: a possible route to app stores |
| 6 | [Feeel](https://github.com/EnjoyingFOSS/feeel) ([main repo](https://gitlab.com/enjoyingfoss/feeel)) | 114 | AGPL-3.0 with app-store exception | Simple home workouts; consistent low-poly art made from ordinary photos |
| 7 | [Just Another Workout Timer](https://github.com/blockbasti/just_another_workout_timer) | 169 | MIT | Spoken announcements; export and import of workouts as files |
| 8 | [Workout Timer (Kaiji-Z)](https://github.com/Kaiji-Z/workout-timer) | 28 | MIT | "Does one thing": rest between sets; 870+ exercises, local-only data |
| 9 | [Workout Set Timer](https://github.com/JosephDoUrden/SetTimer) | 13 | MIT | One-tap start, automatic progression, continues with the screen locked |
| 10 | [Sweat](https://github.com/jmacdotorg/sweat) | 11 | MIT | Voice-led seven-minute workout; `--shuffle` varies drills while keeping the structure |

**Data source: [free-exercise-db](https://github.com/yuhonas/free-exercise-db)** (Unlicense). Measured: 897 exercises, 191 of them bodyweight, with fields for force, level, mechanic, equipment and primary/secondary muscles. Its primary/secondary split maps well onto `Exercise.bodyParts` weights. **Do not use its images:** the project itself warns their copyright is unclear. [exercemus/exercises](https://github.com/exercemus/exercises) is an MIT-labelled merged list, but it includes wger data, so check upstream content terms.

### 2.2 Yoga (10)

Open-source yoga is thin. Many popular repositories are camera pose-detection demos, which do not suit reset. The most useful finds are small sequence generators.

| # | Project | Stars | Licence | Worth borrowing |
|---|---|---:|---|---|
| 1 | [YogaBase](https://github.com/SimonSchubert/YogaBase) † | 27 | MIT | Best overall match. JSON data: 48 poses with `base_time` and `has_two_sides`, 26 named sequences, 5 breathing patterns; voice guidance |
| 2 | [Yoga Bot](https://github.com/skedwards88/yoga) † | 5 | None | Web session generator. Tags poses by position, spine action and two-sidedness; scales sun salutations to one per 5 minutes, limited to 1–5 |
| 3 | [asana_buddy](https://github.com/effieguenther/asana_buddy) | 1 | None | Best sequencing idea: tag each pose by **body position** and **body action**, then use the last pose of a block as a bridge to the next position |
| 4 | [yoga (shulinye)](https://github.com/shulinye/yoga) | 1 | Custom; check | Speaks routines from a graph of allowed moves; `--memory` avoids recently used moves; optional target pose |
| 5 | [YogaFlow](https://github.com/keremkoseoglu/yogaflow) † | 2 | MIT | Session time split by percentage: breathing 20, warm-up 10, Savasana 10, meditation 10, remainder asana |
| 6 | [yogaflo](https://github.com/strawberry-jam-cabal/yogaflo) | 1 | MIT | Learns pose transitions from real flows. Useful for checking odd transitions, less so for generating |
| 7 | [Sundial](https://github.com/yvonneyeh/sundial-yoga-generator) | 10 | None | One-button generation designed around transitions, with save-to-library |
| 8 | [Uvuyoga (soar)](https://github.com/Trewaters/soar) | 3 | AGPL-3.0 | Built by a yoga instructor; pose and sequence practice tracking |
| 9 | [Yoga App in Flutter](https://github.com/Stmol/yoga_app_flutter) | 33 | MIT code | Data-driven classes and player. Its README says **not** to reuse the images; data is in Russian |
| 10 | [Yoga Guru](https://github.com/BetaPundit/Yoga-Guru) | 194 | MIT | Deprecated. On-device pose recognition; useful mainly as a scope warning |

**Data sources:** [yoga-api](https://github.com/alexcumplido/yoga-api) (MIT) has 12 categories, levels and SVG images. Verify image origin before reuse. [SN-YO](https://github.com/ai4society/sn-yo) (MIT) models Sun Salutation breathing, common errors and corrections.

### 2.3 Meditation (10)

| # | Project | Stars | Licence | Worth borrowing |
|---|---|---:|---|---|
| 1 | [Medito](https://github.com/meditohq/medito-app) | 1,371 | AGPL-3.0 | Free, no sign-up, no ads: a trust position close to reset's |
| 2 | [Hey Linda](https://github.com/heylinda/heylinda-app) | 727 | AGPL-3.0 | Activity calendar and manual entry of offline practice |
| 3 | [Void](https://github.com/kitlangton/Void) † | 46 | MIT | Small timer with intervals, ambient sound, pulse animation, sleep prevention and iOS Live Activity |
| 4 | [Calmness](https://github.com/remvze/calmness) † | 45 | MIT | Browser breathing exercise modelled as four phases: inhale, hold, exhale, hold |
| 5 | [Meditation (nyxkn)](https://github.com/nyxkn/meditation) | 59 | GPL-3.0 | **Delay before start**, intermediate bells, separate bell volume |
| 6 | [Meditate (benji6)](https://github.com/benji6/meditation-timer) † | 28 | Non-standard; check | Minimal offline PWA; explicit state machine; preloads the bell as a decoded buffer |
| 7 | [Hamro Meditation Timer](https://github.com/thesamanshakya/meditation-timer) | 11 | MIT | Closest web feature set: halfway bell, screen kept awake, data export and import |
| 8 | [Goenka timer](https://github.com/dsernst/goenka-timer) † | 9 | None | Builds a playlist by **anchoring closing audio to the end**, leaving silence to absorb the difference |
| 9 | [justBreathe](https://github.com/jg-l/justBreathe) | 53 | BSD-3-Clause | Zen mode reduces the interface to a breathing animation |
| 10 | [Metta Voice](https://github.com/betmig/mettavoice) | 4 | AGPL-3.0 | Browser speech with highlighted text, contrast controls, dyslexia-friendly font |

### 2.4 Patterns to take first

1. **Position + spine action on each yoga pose** (asana_buddy, Yoga Bot). `YogaPose` has `phase` but neither tag, so the generator cannot detect awkward floor-to-standing jumps or stacked backbends.
2. **Anchor the ending** (Goenka timer). Place arrival at the start and closing at the end; let silence stretch between.
3. **Fixed skeleton, varied contents** (Sweat, shulinye). This supports reset's existing `equivalentGroup` and recent-history weighting.
4. **Delay before start** (nyxkn). Five to ten seconds to put the phone down.
5. **Export and import** (Just Another Workout Timer, Hamro).

## 3. UX lessons from commercial apps

These come from official help pages, store listings and published reviews. Freeletics' help page and Down Dog's Play Store page could not be read directly, so those points rest on search excerpts.

| App | What the evidence shows | Lesson for reset |
|---|---|---|
| **Headspace** | Replaced four category tabs with a "Today" screen offering [one-tap access to activities](https://developer.apple.com/news/?id=fkfnhq8u). A [design critique](https://ixd.prattsi.org/2026/02/design-critique-headspace) faults its low-contrast Start button and limited player controls | Remember the last settings so a return visit is one tap. Start must be the most visible element |
| **Down Dog** | Closest to reset. Generates sessions from [time, level, focus, voice and music](https://www.downdogapp.com/). Separate instruction amount, transition speed and hold length; pose timeline; [voice/music balance slider](https://www.downdogapp.com/support) | Generate from few inputs. Treat *how much talking* as separate from *which voice* |
| **Nike Training Club** | Reviewers praise free trainer-led content but criticise [audio controls and hard-to-read reps and time](https://reviewed.com/health/content/nike-training-club-review-workout-app). Video reportedly stops when the phone locks | One huge number, readable from the floor. Audio must carry the session without the screen |
| **Waking Up** | Extra time can be [added to the end of a practice](https://help.wakingup.com/article/338-can-i-adjust-the-length-of-meditations-in-the-app) | Silence is a feature. Lengthen with silence, not extra talk |
| **Freeletics** | [Adapts today's session](https://freeletics.com/en/blog/posts/quick-adapt) for little time, small space or no equipment. Asks for intensity feedback after sessions | Separate today's constraints from permanent preferences |
| **Insight Timer** | Repeating [interval bells](https://insight-timer.freshdesk.com/support/solutions/articles/67000665005-how-do-i-set-up-repeating-interval-bells-), ending bells and background sound | Bells are a complete guidance mode, not an extra |

### Recommended session flow (judgement)

1. **Set up:** one screen, last settings restored, one dominant Start button.
2. **Preview:** short list of steps with swap. Do not force the user through it.
3. **Arrive:** 5–10 seconds. Name the first movement and prop.
4. **Practise:** current item, large timer, next item. Tap anywhere to reveal controls, then hide them.
5. **Close:** a definite ending sound, one calm sentence, automatic save. No streak pressure or confetti.

**Controls:** pause, previous, next. Put voice, sound and exit behind the tap.

**Audio rules**

- Name the movement first, then one cue. Speak before the change, not during it.
- Announce the next exercise during rest.
- Say "switch sides" explicitly.
- Reduce speech as the session progresses; keep setup and safety cues in `minimal` mode.
- Let bells mark time and voice give instruction. Never overlap them.
- Everything spoken must also appear on screen, and everything essential on screen must be spoken.

## 4. On-device voice

### 4.1 Options compared

| Option | Download | Speed | Main problem | Verdict |
|---|---|---|---|---|
| **Pre-rendered Kokoro** | ~7.7 KB per second of speech (measured, AAC 48 kbps) | Instant | Text must be known at build time | **Use as default** |
| **Web Speech API** | None | Near-instant | Voice differs by device; poor choice on iOS | **Use as fallback** |
| **`kokoro-js` live** | q8: 92 MB; fp32: 326 MB; plus ~21 MB runtime | M1 Max: 9.5× real time on WebGPU, 0.5× on single-thread WASM ([reported](https://briantung.me/blog/tts-engines-in-the-browser/)) | Too heavy or too slow for phones | Desktop opt-in, only if text becomes dynamic |
| **Piper WASM** | 63 MB for most medium voices, plus runtime | [7× single-thread, 17× on four threads](https://dev.to/listenelsewhere/running-piper-text-to-speech-in-the-browser-with-webassembly-n7g), M3 laptop (reported) | Less natural; voice licences vary | Best live option on weak CPUs |
| **Sherpa-ONNX WASM** | ~103 MB in the [sample build](https://k2-fsa.github.io/sherpa/onnx/tts/wasm/build.html) (92 MB data + 11 MB WASM) | Not measured | Custom build; same voice models underneath | Too much machinery here |
| **KittenTTS nano 0.2** | 24 MB | Not measured | [Developer preview](https://huggingface.co/KittenML/kitten-tts-nano-0.2); no official web release listed | Watch: smallest candidate |
| **Supertonic 2** | ~263 MB | Vendor claims up to 167× on M4 Pro | Larger than Kokoro q8; OpenRAIL-M model terms; code repo now archived | Skip |

### 4.2 Why pre-rendering wins

`MeditationSegment.cues[].text`, pose names and alignment cues are authored in advance. The generator chooses and orders them but does not invent sentences.

**Measured on an M4 Pro CPU**, six meditation lines, `af_heart` at speed 0.85, 21 seconds of speech:

| Item | Result |
|---|---|
| q8 generation time | 1.9 s (11× real time) |
| fp32 generation time | 3.2 s (6.6× real time) |
| AAC at 32 / 48 / 64 kbps | 116 / 162 / 207 KB |

This used Python's native ONNX runtime, **not a browser**; it shows build-time feasibility only. By extrapolation, 1,000 cues averaging 3.5 seconds would total about 27 MB and render in about 9 minutes at fp32. A session downloads only its own cues: 10 minutes of actual speech is about 4.6 MB.

Other benefits: identical voice on every device, human review before release, no inference battery cost, and no phonemizer shipped to users.

### 4.3 Recommended architecture

```text
Build time                          Browser
content cues                        Start tap
  → hash(text+voice+speed+version)    → unlock the shared AudioContext
  → Kokoro fp32 (skip if cached)      → load this session's clips
  → loudness-normalise, AAC           → Cache API, then memory
  → static assets + manifest          → schedule on the audio clock
                                      → missing clip? Web Speech
                                      → no speech? text + chime
```

1. **Render** one clip per sentence. Insert pauses in the player, not the model, so timing stays adjustable.
2. **Host** clips as ordinary Workers static assets, named by content hash and cached as immutable. [Static asset requests are free](https://developers.cloudflare.com/workers/platform/limits), with a 20,000-file limit on the free plan.
3. **Preload** on Start: first two cues before playback, the rest immediately after. Show progress only if it is slow.
4. **Store** clips in the Cache API through a service worker. IndexedDB adds nothing for whole files. Keep settings and history in `localStorage`.
5. **Schedule** with `AudioContext.currentTime`, not chained `setTimeout`.
6. **Fall back per cue:** clip, then Web Speech, then text and chime. The session never waits for a voice.

### 4.4 Live generation, if it is ever needed

Only names, free-form intentions or AI-written sessions would justify this.

| Device | Choice |
|---|---|
| Desktop with a working WebGPU adapter | Kokoro **fp32** on WebGPU |
| Desktop without WebGPU | Kokoro **q8** on WASM, generated before the session starts |
| Phone or tablet | No live model; clips or Web Speech |

- **Do not pair q8 or fp16 with WebGPU.** Developers report [static or gibberish with no error](https://dev.to/melbinjp/why-kokoro-82m-sounded-like-static-on-webgpu-and-dropping-hardcoded-language-lists-1oga).
- **Run in a Web Worker** and ask before downloading, stating the size.
- **WASM threads** need cross-origin isolation headers (COOP and COEP), which can break third-party resources.
- **Hosting:** Workers assets are capped at [25 MiB per file](https://developers.cloudflare.com/changelog/post/2025-09-02-increased-static-asset-limits/), so models need R2. [R2 egress is free](https://developers.cloudflare.com/r2/pricing/), with 10 GB-month of storage and 10M reads a month included.
- **Runtime trap:** `kokoro-js` 1.2.1 currently resolves to a 20.6 MiB WebGPU runtime, which fits. The largest binaries in `onnxruntime-web` 1.31.1 are 27.4 and 28.2 MiB, which do not.
- **Third-party requests:** by default `kokoro-js` gets voices from Hugging Face and its runtime from jsDelivr. The voice URL is hard-coded, so self-hosting requires interception or a patch. Defaults also expose user IP addresses to those hosts.
- **Maintenance:** the latest `kokoro-js` release was published in May 2025.

### 4.5 iOS and licensing

**iOS behaviour**

- Audio must start from a tap. Unlock one shared context inside the Start handler.
- Set `navigator.audioSession.type = 'playback'` where available. Otherwise Web Audio [follows the silent switch](https://bugs.webkit.org/show_bug.cgi?id=237322).
- Background Web Audio suspension was [fixed in WebKit in 2024](https://bugs.webkit.org/show_bug.cgi?id=261554), with a commenter confirming iOS 17.5. Test on real phones.
- Use Screen Wake Lock, [supported since iOS 16.4](https://caniuse.com/wake-lock), for workouts and yoga.
- Downloaded high-quality system voices [do not appear in Safari's list](https://readium.org/speech/docs/WebSpeech.html), so Web Speech can sound robotic even when Siri does not.
- Desktop Chrome can fail on utterances over about 14 seconds. Send one sentence at a time.

**Storage:** WebKit [deletes script-written storage after 7 days without interaction](https://webkit.org/tracking-prevention/), including service-worker caches. Home-screen web apps are exempt. Treat all cached audio as disposable.

**Licensing (not legal advice)**

- Kokoro weights are Apache-2.0.
- eSpeak NG is GPL-3.0-or-later. The `phonemizer` package used by `kokoro-js` is labelled Apache-2.0 but is built on eSpeak NG, and Piper embeds it too. Shipping either to browsers raises a GPL question for closed-source code. Pre-rendering avoids distributing it.
- **Piper voices need individual checks.** `hfc_female`, used in the `piper-tts-web` README example, is trained on CC BY-NC-SA data. `lessac` data is [research-only](https://www.cstr.ed.ac.uk/projects/blizzard/2013/lessac_blizzard2013/license.html). Safer starting points are `kristin` (public-domain data) and `cori` (CC BY 4.0). Cori's current model requires Piper 1.5+, so check browser-package compatibility.

**Voice choice:** audition `af_heart` (Kokoro grade A), `af_nicole` (B-, marked with a headphone icon) and `bf_emma` (B-, British) on phone speakers and earbuds. Use one voice per mode.

### 4.6 Issues in the current `src/lib/audio/tts.ts`

This file appeared while the research was running. It was read, not changed or executed.

| Priority | Lines | Issue | Fix |
|---|---|---|---|
| **High** | 73–76 | Any browser exposing WebGPU gets fp32, including iOS 26 Safari. [Another app reversed this exact choice](https://github.com/jaystewartuk/voce/pull/16). The comment promises ~86 MB; this path downloads 326 MB | Do not offer the neural model on phones. On desktop, confirm `requestAdapter()` returns an adapter |
| **High** | 127–145 | Creates its own `AudioContext` after asynchronous generation, outside the Start tap. `chimes.ts` unlocks a different context, so iOS may stay silent | Export and share one unlocked context |
| **High** | 108–125 | `stop()` cannot cancel a pending `generate()`. After pause or skip, an old cue can still play | Use a request counter; discard stale results |
| Medium | 116 | Generates when the cue is due. On WASM this can take longer than the sentence itself, so cues arrive late | Generate ahead, or use clips |
| Medium | 59, 74 | Code and model load from third parties, so first use needs a network and exposes the user's IP address | Self-host, or disclose it |
| Medium | 151 | The voice list may be empty on first call | Also listen for `voiceschanged` |
| Low | 114 | Default meditation voice has a lower published grade than `af_heart` | Decide by listening |

## 5. Five future features (not to be built yet)

Ordered by recommended priority.

| # | Feature | Options | Why it earns its place |
|---|---|---|---|
| 1 | **Avoid** | Wrists · Knees · Lower back · Neck & shoulders · Head-down | Intensity cannot express "no weight on my wrists". A hard filter makes sessions usable for more people. Present it as preference, not medical screening |
| 2 | **Space & noise** | Anywhere · Quiet · Tiny space | A second-floor flat at 6 a.m. rules out jumping; a hotel room rules out lunges. Freeletics offers similar adaptation. Needs only `impact` and `footprint` tags |
| 3 | **Bells & open ending** | No bells · Halfway · Every 5 min; "keep sitting" at the end | Gives `silent` mode structure and serves experienced meditators, at very low build cost |
| 4 | **Blend** | Single · + Stretch · + Stillness | Finish a 25-minute workout with 5 minutes of yoga or meditation inside the chosen total. Few apps hold all three modes in one generator, so this is reset's clearest differentiator |
| 5 | **How was that?** | Too easy · Right · Too much | One optional tap after a session. Closes the learning loop using local history alone. Adjust gently, and tell the user when it happens |

**Order rationale:** 1 and 2 are filters on existing content; 3 is mostly player work; 4 needs a multi-mode session model; 5 needs enough history to be useful.

**Considered but not chosen:** breathing-pattern selector (strong, but better as a meditation style), time of day (can be inferred), music (licensing and clutter), streaks (conflicts with the calm tone), camera pose correction (large scope and privacy cost).

**Separate from these five:** history export/import should come sooner, because of Safari's 7-day deletion rule.

## 6. Yoga Focus selector

### Verdict: keep four, replace the fifth

| Current | Verdict | Recommended label | Contents |
|---|---|---|---|
| Back & Spine | Keep; good default | **Back & Spine** | Gentle backbends, twists, cat-cow, side bends |
| Hips & Hamstrings | Keep | **Hips & Hamstrings** | Hip openers, forward folds, lunges |
| Strength & Balance | Keep | **Strength & Balance** | Standing poses, planks, balances |
| Shoulders & Chest | Keep | **Shoulders & Chest** | Chest openers, arm positions, supported backbends |
| Inversions & Calm | **Replace** | **Wind Down** | Supported forward folds, reclined poses, legs up the wall, long Savasana |

### Why replace `Inversions & Calm`

1. **Two intents in one option.** A headstand is demanding; "calm" promises rest. Whatever the generator returns will surprise someone.
2. **It mixes categories.** The other four name a body area or quality. Inversions are a pose family, and `YogaPose.phase` already has an `inversion` stage, so any suitable session can include one.
3. **Safety.** Sources advise people with [glaucoma](https://glaucoma.org/?p=6037) or [high blood pressure](https://www.healthline.com/nutrition/yoga-inversion) to avoid or take care with head-down positions. [Mount Sinai](https://www.mountsinai.org/about/newsroom/2016/yoga-positions-and-glaucoma) measured raised eye pressure in all four poses tested, with the largest rise in downward dog. These poses should not sit behind the most relaxing label.
4. **People practise for relief.** A [UK survey of 2,434 practitioners](https://dx.doi.org/10.1136%2Fbmjopen-2019-031848) found stress management important to current practice, so a calm option is justified by itself.

`Wind Down` does overlap with the `restorative` style. The distinction is that **style sets how poses are held; focus sets which poses are chosen**. A dynamic Wind Down is a slow evening flow.

### Supporting details

- **Allow no focus.** `yogaFocus` is a required single value, so a balanced full-body session cannot be requested. Let users deselect the active option and show "Full body". This keeps five buttons.
- **Treat focus as a bias.** Aim for roughly 50–60% focus poses in the main section, with the rest balancing the session. This ratio is judgement; tune it by practising.
- **Move demanding inversions** to difficulty 3–4 and always offer a gentler alternative. Down dog should also respect a future `Avoid: head-down`.
- **Check thin combinations**, especially Restorative × Strength & Balance and Dynamic × Wind Down. Each needs enough poses for 90 minutes.
- **Market check:** Down Dog offers [19 boost areas](https://apps.apple.com/us/app/yoga-down-dog/id983693694), including backbends, hip openers, core and shoulders. That supports body-area focus; five is right for reset's minimalism.
- **Migration:** rename the `inversions` ID to `wind_down` before launch. Afterwards, saved `localStorage` settings would need converting.

Have a qualified yoga teacher review the final sequences, particularly inversions and counterposes.

## 7. Suggested next steps

1. Fix the three high-priority issues in `tts.ts`, or disable neural voice on phones.
2. Rename the fifth yoga focus before saved settings exist in the wild.
3. Render about 20 cues in three voices and choose by listening.
4. Build the clip pipeline and Web Speech fallback.
5. Test on a real iPhone and Android phone: silent switch, locked screen, incoming call, offline, and a full 60-minute session.

### Still unverified

- How any voice sounds.
- Kokoro, Piper or Sherpa performance on a phone.
- Locked-screen playback on current iOS.
- Current in-app behaviour of the six commercial apps.
- Provenance of third-party pose images and some exercise text.

## 8. Further sources

- **Voice:** [Kokoro ONNX files](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) · [kokoro-js](https://github.com/hexgrad/kokoro/tree/main/kokoro.js) · [phone testing notes, Aloud](https://github.com/WestSmith/Aloud/pull/15) · [piper-tts-web](https://github.com/Mintplex-Labs/piper-tts-web) · [Piper voices](https://huggingface.co/rhasspy/piper-voices) · [Sherpa-ONNX](https://github.com/k2-fsa/sherpa-onnx) · [Supertonic 2](https://huggingface.co/Supertone/supertonic-2) · [eSpeak NG](https://github.com/espeak-ng/espeak-ng)
- **UX:** [Down Dog HIIT FAQ](https://hiit.downdogapp.com/faq) · [Waking Up, daily length](https://help.wakingup.com/article/116-how-do-i-adjust-the-length-of-my-daily-meditations) · [Freeletics, Adapt Session](https://help.freeletics.com/hc/en-us/articles/360003933780) (search excerpt only)
- **Storage:** [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)
