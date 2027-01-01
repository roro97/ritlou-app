import type { MeditationSegment } from '../types';

/**
 * Conventions
 * - Cue spacing is written for `minDurationSec`; longer segments simply gain silence.
 * - `minimalKeep` cues must make sense on their own, with the others removed.
 * - Segments sharing an `equivalentGroup` are in the same phase and can replace one another.
 * - All lines are original. Sources: docs/research/yoga-meditation-sources.md
 */
export const MEDITATION_SEGMENTS: MeditationSegment[] = [
	// ───────────────────────── Arrival ─────────────────────────
	{
		id: 'arrival_threshold',
		title: 'Setting Things Down',
		phase: 'arrival',
		styles: ['breath', 'body_scan', 'open_awareness', 'loving_kindness'],
		minDurationSec: 50,
		maxDurationSec: 120,
		equivalentGroup: 'arrival_general',
		description: 'A plain beginning: stopping, and letting the day be unfinished for a while.',
		cues: [
			{ offsetRatio: 0.02, text: 'Welcome. There is nowhere else to be for a little while.', minimalKeep: true },
			{ offsetRatio: 0.26, text: 'Whatever you were doing can stay unfinished.' },
			{ offsetRatio: 0.5, text: 'Let the eyes close, or rest them on the floor ahead of you.', minimalKeep: true },
			{ offsetRatio: 0.76, text: 'Notice what it is like to have stopped.' }
		],
		svgId: 'med_arrival'
	},
	{
		id: 'arrival_three_breaths',
		title: 'Three Slow Breaths',
		phase: 'arrival',
		styles: ['breath', 'body_scan', 'loving_kindness'],
		minDurationSec: 60,
		maxDurationSec: 120,
		equivalentGroup: 'arrival_general',
		description: 'Three deliberate breaths mark the line between the day and the practice.',
		cues: [
			{ offsetRatio: 0.02, text: 'Begin with three slow breaths, in through the nose and out through the mouth.', minimalKeep: true },
			{ offsetRatio: 0.26, text: 'With the first, feel the chest widen, and then let it fall.' },
			{ offsetRatio: 0.48, text: 'With the second, let the shoulders come down.' },
			{ offsetRatio: 0.68, text: 'With the third, breathe out all the way to the end.' },
			{ offsetRatio: 0.88, text: 'Now let the breath look after itself.', minimalKeep: true }
		],
		svgId: 'med_arrival'
	},
	{
		id: 'arrival_sounds',
		title: 'Hearing the Room',
		phase: 'arrival',
		styles: ['open_awareness', 'breath'],
		minDurationSec: 60,
		maxDurationSec: 150,
		equivalentGroup: 'arrival_senses',
		description: 'Arriving through hearing, which needs no effort at all.',
		cues: [
			{ offsetRatio: 0.02, text: 'Before doing anything else, listen.', minimalKeep: true },
			{ offsetRatio: 0.22, text: 'Notice the sounds close by, and the ones further away.' },
			{ offsetRatio: 0.46, text: 'You do not have to reach for them. They are already being heard.', minimalKeep: true },
			{ offsetRatio: 0.74, text: 'Let the room be exactly as loud, or as quiet, as it is.' }
		],
		svgId: 'med_arrival'
	},
	{
		id: 'arrival_check_in',
		title: 'How Things Are',
		phase: 'arrival',
		styles: ['body_scan', 'loving_kindness', 'open_awareness'],
		minDurationSec: 60,
		maxDurationSec: 150,
		equivalentGroup: 'arrival_senses',
		description: 'A brief, honest look at the body and mood, with nothing to correct.',
		cues: [
			{ offsetRatio: 0.02, text: 'Take a moment to see how you are.', minimalKeep: true },
			{ offsetRatio: 0.2, text: 'The body may be tired, or restless, or at ease.' },
			{ offsetRatio: 0.42, text: 'The mind may be busy. That is fine. Busy minds are welcome here.' },
			{ offsetRatio: 0.7, text: 'Nothing needs to be different before you begin.', minimalKeep: true }
		],
		svgId: 'med_arrival'
	},

	// ───────────────────────── Posture ─────────────────────────
	{
		id: 'posture_tall_seat',
		title: 'Upright and Easy',
		phase: 'posture',
		styles: ['breath', 'open_awareness', 'loving_kindness'],
		minDurationSec: 60,
		maxDurationSec: 120,
		equivalentGroup: 'posture_seated',
		description: 'Building a seat from the ground up: stable below, light above.',
		cues: [
			{ offsetRatio: 0.02, text: 'Feel the weight of the body on the seat.', minimalKeep: true },
			{ offsetRatio: 0.22, text: 'From there, let the spine rise. Tall, but not stiff.', minimalKeep: true },
			{ offsetRatio: 0.44, text: 'Let the shoulders drop back, and the hands rest where they land.' },
			{ offsetRatio: 0.68, text: 'Tuck the chin slightly, so the back of the neck is long.' },
			{ offsetRatio: 0.88, text: 'Unclench the jaw. Soften the eyes.' }
		],
		svgId: 'med_posture'
	},
	{
		id: 'posture_points_of_contact',
		title: 'Points of Contact',
		phase: 'posture',
		styles: ['breath', 'body_scan', 'open_awareness', 'loving_kindness'],
		minDurationSec: 60,
		maxDurationSec: 120,
		equivalentGroup: 'posture_seated',
		description: 'Finding steadiness through the places where the body meets its support.',
		cues: [
			{ offsetRatio: 0.02, text: 'Notice where the body meets what is holding it.', minimalKeep: true },
			{ offsetRatio: 0.24, text: 'The feet on the floor. The legs on the seat. One hand resting.' },
			{ offsetRatio: 0.52, text: 'Let these places take a little more of your weight.' },
			{ offsetRatio: 0.78, text: 'The ground is doing its part. You can stop helping.', minimalKeep: true }
		],
		svgId: 'med_posture'
	},
	{
		id: 'posture_lying_down',
		title: 'Lying Down, Awake',
		phase: 'posture',
		styles: ['body_scan'],
		minDurationSec: 60,
		maxDurationSec: 150,
		equivalentGroup: 'posture_reclined',
		description: 'A supported reclining position for the body scan, restful but attentive.',
		cues: [
			{ offsetRatio: 0.02, text: 'If you can, lie down on your back, with the arms a little away from the sides.', minimalKeep: true },
			{ offsetRatio: 0.28, text: 'If the lower back is uneasy, bend the knees, or put something under them.' },
			{ offsetRatio: 0.54, text: 'Let the feet fall open and the palms turn up.' },
			{ offsetRatio: 0.78, text: 'The body can rest completely. Attention stays lightly awake.', minimalKeep: true }
		],
		svgId: 'med_posture'
	},
	{
		id: 'posture_softening',
		title: 'Undoing Extra Effort',
		phase: 'posture',
		styles: ['breath', 'body_scan', 'open_awareness', 'loving_kindness'],
		minDurationSec: 60,
		maxDurationSec: 120,
		equivalentGroup: 'posture_reclined',
		description: 'Releasing the small, habitual holding that posture does not need.',
		cues: [
			{ offsetRatio: 0.02, text: 'Find a position you can stay in without a struggle.', minimalKeep: true },
			{ offsetRatio: 0.24, text: 'Look for effort the body does not need.' },
			{ offsetRatio: 0.42, text: 'The forehead. The tongue. The hands. The belly.' },
			{ offsetRatio: 0.64, text: 'Where something can let go, let it.', minimalKeep: true },
			{ offsetRatio: 0.84, text: 'Where it cannot, leave it alone.' }
		],
		svgId: 'med_posture'
	},

	// ───────────────────────── Settling ─────────────────────────
	{
		id: 'settling_find_breath',
		title: 'Finding the Breath',
		phase: 'settling',
		styles: ['breath', 'loving_kindness'],
		minDurationSec: 75,
		maxDurationSec: 240,
		equivalentGroup: 'settling_breath',
		description: 'Locating the breath where it is easiest to feel, without changing it.',
		cues: [
			{ offsetRatio: 0.02, text: 'Notice that you are already breathing.' },
			{ offsetRatio: 0.18, text: 'Find where you feel it most clearly. The nostrils, the chest, or the belly.', minimalKeep: true },
			{ offsetRatio: 0.42, text: 'Choose one place, and let that be home.', minimalKeep: true },
			{ offsetRatio: 0.62, text: 'There is no better breath to be having. This one will do.' },
			{ offsetRatio: 0.84, text: 'Just this breath, coming in, and going out.' }
		],
		svgId: 'med_breath'
	},
	{
		id: 'settling_counting',
		title: 'Counting to Ten',
		phase: 'settling',
		styles: ['breath', 'open_awareness'],
		minDurationSec: 90,
		maxDurationSec: 300,
		equivalentGroup: 'settling_breath',
		description: 'A light count gives a scattered mind something simple to hold.',
		cues: [
			{ offsetRatio: 0.02, text: 'To help the mind settle, count the breaths. One as it rises, two as it falls.', minimalKeep: true },
			{ offsetRatio: 0.24, text: 'Go up to ten, and then begin again at one.', minimalKeep: true },
			{ offsetRatio: 0.48, text: 'Keep the counting quiet, like a voice in the next room.' },
			{ offsetRatio: 0.7, text: 'If you lose the number, that is no trouble. Start again at one.' },
			{ offsetRatio: 0.9, text: 'Now let the numbers go, and keep the breath.', minimalKeep: true }
		],
		svgId: 'med_breath'
	},
	{
		id: 'settling_whole_body',
		title: 'The Body as a Whole',
		phase: 'settling',
		styles: ['body_scan', 'open_awareness', 'breath'],
		minDurationSec: 75,
		maxDurationSec: 240,
		equivalentGroup: 'settling_body',
		description: 'Sensing the entire body at once before attention narrows or opens.',
		cues: [
			{ offsetRatio: 0.02, text: 'Feel the whole body, sitting or lying here.', minimalKeep: true },
			{ offsetRatio: 0.2, text: 'Not a picture of it. The feeling of it.' },
			{ offsetRatio: 0.4, text: 'Warmth, weight, pressure, perhaps a faint hum in the hands.' },
			{ offsetRatio: 0.64, text: 'Let the breath move through all of this, as one movement.', minimalKeep: true },
			{ offsetRatio: 0.86, text: 'Stay close to what is simple.' }
		],
		svgId: 'med_body_scan'
	},
	{
		id: 'settling_warmth',
		title: 'A Little Warmth',
		phase: 'settling',
		styles: ['loving_kindness', 'body_scan'],
		minDurationSec: 75,
		maxDurationSec: 240,
		equivalentGroup: 'settling_body',
		description: 'Resting attention at the centre of the chest and bringing an easy person to mind.',
		cues: [
			{ offsetRatio: 0.02, text: 'Let attention rest at the centre of the chest.', minimalKeep: true },
			{ offsetRatio: 0.2, text: 'Think of someone who is easy to care about. A friend, a child, an animal.', minimalKeep: true },
			{ offsetRatio: 0.44, text: 'Picture them for a moment, going about an ordinary day.' },
			{ offsetRatio: 0.66, text: 'Notice whatever happens in you. It may be very slight.' },
			{ offsetRatio: 0.87, text: 'Slight is enough.' }
		],
		svgId: 'med_metta'
	},

	// ───────────────────────── Core: breath ─────────────────────────
	{
		id: 'core_breath_anchor',
		title: 'One Breath at a Time',
		phase: 'core',
		styles: ['breath'],
		minDurationSec: 180,
		maxDurationSec: 1500,
		equivalentGroup: 'core_breath',
		description: 'The central practice: stay with the breath, notice wandering, return without comment.',
		cues: [
			{ offsetRatio: 0.02, text: 'Follow one breath from its beginning to its end. Then the next one.', minimalKeep: true },
			{ offsetRatio: 0.14, text: 'Notice the small turn, where in becomes out.' },
			{ offsetRatio: 0.28, text: 'At some point the mind will wander. This is what minds do.' },
			{ offsetRatio: 0.42, text: 'When you notice it has gone, you are already back. Feel the next breath.', minimalKeep: true },
			{ offsetRatio: 0.58, text: 'There is no need to go over where you went.' },
			{ offsetRatio: 0.74, text: 'Begin again. As many times as it takes.', minimalKeep: true },
			{ offsetRatio: 0.9, text: 'Only this breath. The last one is over, and the next has not come.' }
		],
		svgId: 'med_breath'
	},
	{
		id: 'core_breath_nostrils',
		title: 'The Touch of the Breath',
		phase: 'core',
		styles: ['breath'],
		minDurationSec: 180,
		maxDurationSec: 1500,
		equivalentGroup: 'core_breath',
		description: 'A narrower, Anapana-style focus on the natural breath at the entrance of the nostrils.',
		cues: [
			{ offsetRatio: 0.02, text: 'Bring attention to the small area below the nostrils, above the upper lip.', minimalKeep: true },
			{ offsetRatio: 0.15, text: 'Feel the breath touch there as it enters, and as it leaves.', minimalKeep: true },
			{ offsetRatio: 0.29, text: 'It may be cool coming in, and a little warmer going out.' },
			{ offsetRatio: 0.44, text: 'If it is long, know that it is long. If it is short, know that it is short.' },
			{ offsetRatio: 0.6, text: 'You are not breathing in any special way. You are only watching.' },
			{ offsetRatio: 0.76, text: 'If attention has drifted, bring it back to this one small place.', minimalKeep: true },
			{ offsetRatio: 0.91, text: 'Patient, and quietly alert.' }
		],
		svgId: 'med_breath'
	},

	// ───────────────────────── Core: body scan ─────────────────────────
	{
		id: 'core_scan_feet_upward',
		title: 'From the Feet Upward',
		phase: 'core',
		styles: ['body_scan'],
		minDurationSec: 240,
		maxDurationSec: 1800,
		equivalentGroup: 'core_body_scan',
		description: 'A slow passage of attention from the toes to the crown.',
		cues: [
			{ offsetRatio: 0.02, text: 'Bring attention all the way down to the toes. See what is there, if anything.', minimalKeep: true },
			{ offsetRatio: 0.12, text: 'The soles of the feet. The heels. The ankles.' },
			{ offsetRatio: 0.22, text: 'Move up through the shins and calves, to the knees.' },
			{ offsetRatio: 0.32, text: 'The thighs, their whole length, and the weight they carry.' },
			{ offsetRatio: 0.42, text: 'The hips and the belly. Let the belly move as it likes.', minimalKeep: true },
			{ offsetRatio: 0.53, text: 'The lower back, the upper back, the space between the shoulder blades.' },
			{ offsetRatio: 0.64, text: 'The hands and fingers. Then the arms, up to the shoulders.' },
			{ offsetRatio: 0.75, text: 'The neck and the throat. The jaw. The muscles around the eyes.', minimalKeep: true },
			{ offsetRatio: 0.87, text: 'And the crown of the head, open to the air above it.' }
		],
		svgId: 'med_body_scan'
	},
	{
		id: 'core_scan_sweeping',
		title: 'Rest, Part by Part',
		phase: 'core',
		styles: ['body_scan'],
		minDurationSec: 240,
		maxDurationSec: 1800,
		equivalentGroup: 'core_body_scan',
		description: 'A Yoga Nidra-style rotation, touching each place briefly and moving on.',
		cues: [
			{ offsetRatio: 0.02, text: 'As each part of the body is named, feel it, and then let it go.', minimalKeep: true },
			{ offsetRatio: 0.12, text: 'Right hand. Right forearm. Right shoulder. The right side of the ribs.' },
			{ offsetRatio: 0.24, text: 'Right hip. Right knee. Right foot.' },
			{ offsetRatio: 0.35, text: 'Left hand. Left forearm. Left shoulder. The left side of the ribs.' },
			{ offsetRatio: 0.47, text: 'Left hip. Left knee. Left foot.' },
			{ offsetRatio: 0.58, text: 'The whole back of the body, where it is held.', minimalKeep: true },
			{ offsetRatio: 0.7, text: 'The whole front of the body, where it is open.' },
			{ offsetRatio: 0.82, text: 'The face, with nothing left to express.' },
			{ offsetRatio: 0.92, text: 'The whole body, resting.', minimalKeep: true }
		],
		svgId: 'med_body_scan'
	},

	// ───────────────────────── Core: open awareness ─────────────────────────
	{
		id: 'core_open_field',
		title: 'Letting Everything In',
		phase: 'core',
		styles: ['open_awareness'],
		minDurationSec: 180,
		maxDurationSec: 1500,
		equivalentGroup: 'core_open',
		description: 'Releasing the single anchor so that sounds, sensations and thoughts can come and go.',
		cues: [
			{ offsetRatio: 0.02, text: 'Let go of any one thing to focus on, and let attention be wide.', minimalKeep: true },
			{ offsetRatio: 0.15, text: 'A sound appears. A sensation appears. Each one arrives by itself.' },
			{ offsetRatio: 0.3, text: 'You do not have to go and meet them.' },
			{ offsetRatio: 0.44, text: 'A thought is no different. It appears, it is known, and it is gone.', minimalKeep: true },
			{ offsetRatio: 0.6, text: 'If you find you are lost in one, simply notice that too.' },
			{ offsetRatio: 0.76, text: 'Nothing to follow. Nothing to push away.', minimalKeep: true },
			{ offsetRatio: 0.9, text: 'Rest as the space in which all of this is happening.' }
		],
		svgId: 'med_open'
	},
	{
		id: 'core_open_noting',
		title: 'Light Noting',
		phase: 'core',
		styles: ['open_awareness'],
		minDurationSec: 180,
		maxDurationSec: 1500,
		equivalentGroup: 'core_open',
		description: 'Naming experience with one soft word, then leaving it alone.',
		cues: [
			{ offsetRatio: 0.02, text: 'Rest with the breath, and stay open to whatever else becomes clear.', minimalKeep: true },
			{ offsetRatio: 0.16, text: 'When something draws you, give it one quiet word. Thinking. Hearing. Feeling.', minimalKeep: true },
			{ offsetRatio: 0.32, text: 'The word is light, like touching a glass with a feather.' },
			{ offsetRatio: 0.48, text: 'Then see what happens to the thing you named.' },
			{ offsetRatio: 0.62, text: 'If nothing stands out, come back to the breath and wait.' },
			{ offsetRatio: 0.78, text: 'You are not trying to empty the mind. Only to see what it is doing.', minimalKeep: true },
			{ offsetRatio: 0.92, text: 'Let the words become fewer.' }
		],
		svgId: 'med_open'
	},

	// ───────────────────────── Core: loving-kindness ─────────────────────────
	{
		id: 'core_metta_self_and_friend',
		title: 'Wishing Well',
		phase: 'core',
		styles: ['loving_kindness'],
		minDurationSec: 210,
		maxDurationSec: 1500,
		equivalentGroup: 'core_metta',
		description: 'Traditional phrases of goodwill, offered first to a friend and then to yourself.',
		cues: [
			{ offsetRatio: 0.02, text: 'Bring to mind someone you are glad to know.', minimalKeep: true },
			{ offsetRatio: 0.12, text: 'Offer them these words, slowly. May you be safe. May you be well.', minimalKeep: true },
			{ offsetRatio: 0.26, text: 'May you live with ease.' },
			{ offsetRatio: 0.38, text: 'You are not trying to produce a feeling. You are only meaning what you say.' },
			{ offsetRatio: 0.52, text: 'Now include yourself, as you would include a friend.', minimalKeep: true },
			{ offsetRatio: 0.63, text: 'May I be safe. May I be well. May I live with ease.', minimalKeep: true },
			{ offsetRatio: 0.78, text: 'If this feels awkward, let it be awkward, and continue.' },
			{ offsetRatio: 0.91, text: 'One phrase, and then a little silence.' }
		],
		svgId: 'med_metta'
	},
	{
		id: 'core_metta_widening',
		title: 'The Widening Circle',
		phase: 'core',
		styles: ['loving_kindness'],
		minDurationSec: 210,
		maxDurationSec: 1500,
		equivalentGroup: 'core_metta',
		description: 'Goodwill moves outward: someone close, someone barely known, someone difficult.',
		cues: [
			{ offsetRatio: 0.02, text: 'Start with someone close to you. May you be safe. May you be at peace.', minimalKeep: true },
			{ offsetRatio: 0.17, text: 'Now someone you hardly know. A neighbour, or a face from this week.', minimalKeep: true },
			{ offsetRatio: 0.31, text: 'They too want to be happy. They too have had hard days.' },
			{ offsetRatio: 0.45, text: 'May you be safe. May you be at peace.' },
			{ offsetRatio: 0.57, text: 'If it feels possible, bring in someone you find a little difficult.', minimalKeep: true },
			{ offsetRatio: 0.71, text: 'You do not have to approve of them. Only wish them less suffering.' },
			{ offsetRatio: 0.86, text: 'If it is too much today, go back to someone easy.' }
		],
		svgId: 'med_metta'
	},

	// ───────────────────────── Deepening ─────────────────────────
	{
		id: 'deepening_breath_stillness',
		title: 'The Pause Between',
		phase: 'deepening',
		styles: ['breath'],
		minDurationSec: 120,
		maxDurationSec: 1200,
		equivalentGroup: 'deepening_quiet',
		description: 'A finer attention to the quiet at the end of each breath out.',
		cues: [
			{ offsetRatio: 0.03, text: 'The breath may have become quieter. Let attention become quieter with it.', minimalKeep: true },
			{ offsetRatio: 0.25, text: 'Notice the end of the breath out, and the stillness after it.', minimalKeep: true },
			{ offsetRatio: 0.5, text: 'No need to hold it open. The next breath comes when it comes.' },
			{ offsetRatio: 0.78, text: 'Stay here, with very little to do.' }
		],
		svgId: 'med_deep'
	},
	{
		id: 'deepening_body_dissolving',
		title: 'Soft Edges',
		phase: 'deepening',
		styles: ['body_scan'],
		minDurationSec: 120,
		maxDurationSec: 1200,
		equivalentGroup: 'deepening_quiet',
		description: 'Resting in the body as one changing field of sensation.',
		cues: [
			{ offsetRatio: 0.03, text: 'Let go of the separate parts, and feel the body all at once.', minimalKeep: true },
			{ offsetRatio: 0.26, text: 'See whether you can find exactly where the hand ends and the air begins.' },
			{ offsetRatio: 0.52, text: 'Sensations come and go, like light on water.' },
			{ offsetRatio: 0.78, text: 'Let the body breathe, and rest inside it.', minimalKeep: true }
		],
		svgId: 'med_deep'
	},
	{
		id: 'deepening_looking_back',
		title: 'Looking for the One Who Looks',
		phase: 'deepening',
		styles: ['open_awareness'],
		minDurationSec: 120,
		maxDurationSec: 1200,
		equivalentGroup: 'deepening_inquiry',
		description: 'A brief turn of attention toward its own source, followed by rest.',
		cues: [
			{ offsetRatio: 0.03, text: 'For a moment, look for the one who is paying attention.', minimalKeep: true },
			{ offsetRatio: 0.24, text: 'Do not think about it. Just look, and see what you find.' },
			{ offsetRatio: 0.46, text: 'If you find nothing in particular, stay with that.', minimalKeep: true },
			{ offsetRatio: 0.68, text: 'Sounds are heard. Breath is felt. It all goes on by itself.' },
			{ offsetRatio: 0.88, text: 'Stop looking, and rest.', minimalKeep: true }
		],
		svgId: 'med_deep'
	},
	{
		id: 'deepening_all_beings',
		title: 'Without a Boundary',
		phase: 'deepening',
		styles: ['loving_kindness'],
		minDurationSec: 120,
		maxDurationSec: 1200,
		equivalentGroup: 'deepening_inquiry',
		description: 'Goodwill without a particular object, extended in every direction.',
		cues: [
			{ offsetRatio: 0.03, text: 'Let the wish widen past anyone in particular.', minimalKeep: true },
			{ offsetRatio: 0.22, text: 'This building. This street. People awake, and people asleep.' },
			{ offsetRatio: 0.46, text: 'May all beings be safe. May all beings be at ease.', minimalKeep: true },
			{ offsetRatio: 0.7, text: 'Let the words go now, and keep whatever warmth remains.' }
		],
		svgId: 'med_metta'
	},
	{
		id: 'deepening_silence',
		title: 'Unguided Silence',
		phase: 'deepening',
		styles: ['breath', 'body_scan', 'open_awareness', 'loving_kindness'],
		minDurationSec: 120,
		maxDurationSec: 1800,
		equivalentGroup: 'deepening_quiet',
		description: 'A long stretch of quiet, with only the lightest reminder partway through.',
		cues: [
			{ offsetRatio: 0.03, text: 'For a while now, there will be no instructions. Continue in your own way.', minimalKeep: true },
			{ offsetRatio: 0.55, text: 'If you have drifted, come back gently.' },
			{ offsetRatio: 0.92, text: 'Still here. Still breathing.' }
		],
		svgId: 'med_deep'
	},

	// ───────────────────────── Closing ─────────────────────────
	{
		id: 'closing_return',
		title: 'Coming Back',
		phase: 'closing',
		styles: ['breath', 'body_scan', 'open_awareness', 'loving_kindness'],
		minDurationSec: 60,
		maxDurationSec: 150,
		equivalentGroup: 'closing_general',
		description: 'A gradual return through sound, touch and small movements.',
		cues: [
			{ offsetRatio: 0.02, text: 'Let the practice loosen. For a few moments, there is nothing to do at all.' },
			{ offsetRatio: 0.26, text: 'Notice the sounds in the room, and the weight of the body.' },
			{ offsetRatio: 0.48, text: 'Move the fingers and the toes.', minimalKeep: true },
			{ offsetRatio: 0.66, text: 'When you are ready, open the eyes.', minimalKeep: true },
			{ offsetRatio: 0.86, text: 'Take your time getting up.' }
		],
		svgId: 'med_closing'
	},
	{
		id: 'closing_carry_forward',
		title: 'Into the Next Thing',
		phase: 'closing',
		styles: ['breath', 'open_awareness'],
		minDurationSec: 60,
		maxDurationSec: 150,
		equivalentGroup: 'closing_general',
		description: 'Linking the practice to whatever comes next, one ordinary moment at a time.',
		cues: [
			{ offsetRatio: 0.02, text: 'The practice is almost over. What you noticed does not have to be.', minimalKeep: true },
			{ offsetRatio: 0.24, text: 'Think of the very next thing you will do.' },
			{ offsetRatio: 0.44, text: 'See if you can bring one clear breath to the start of it.' },
			{ offsetRatio: 0.66, text: 'Let the eyes open, and take in the light.', minimalKeep: true },
			{ offsetRatio: 0.87, text: 'That is all. Thank you.' }
		],
		svgId: 'med_closing'
	},
	{
		id: 'closing_goodwill',
		title: 'A Good Wish',
		phase: 'closing',
		styles: ['loving_kindness', 'body_scan'],
		minDurationSec: 60,
		maxDurationSec: 150,
		equivalentGroup: 'closing_dedication',
		description: 'Ending with a simple wish for someone you will meet today.',
		cues: [
			{ offsetRatio: 0.02, text: 'Before you finish, think of someone you will see or speak to soon.' },
			{ offsetRatio: 0.24, text: 'Wish them well, privately. They never need to know.', minimalKeep: true },
			{ offsetRatio: 0.48, text: 'Then take one full breath for yourself.' },
			{ offsetRatio: 0.7, text: 'Open the eyes when you are ready.', minimalKeep: true },
			{ offsetRatio: 0.88, text: 'Go gently.' }
		],
		svgId: 'med_closing'
	},
	{
		id: 'closing_stillness',
		title: 'One Last Minute',
		phase: 'closing',
		styles: ['breath', 'body_scan', 'open_awareness'],
		minDurationSec: 60,
		maxDurationSec: 180,
		equivalentGroup: 'closing_dedication',
		description: 'A spare ending: a final minute of quiet, then the eyes open.',
		cues: [
			{ offsetRatio: 0.02, text: 'We are close to the end. Stay for one more minute.', minimalKeep: true },
			{ offsetRatio: 0.34, text: 'Notice how things are now. Better, worse, or the same. Any of these is fine.' },
			{ offsetRatio: 0.72, text: 'Let a deeper breath come, and let the eyes open.', minimalKeep: true }
		],
		svgId: 'med_closing'
	}
];

export const MEDITATION_SEGMENT_MAP: Record<string, MeditationSegment> = Object.fromEntries(
	MEDITATION_SEGMENTS.map((segment) => [segment.id, segment])
);
