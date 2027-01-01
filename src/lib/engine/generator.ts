import { EXERCISES, EXERCISE_MAP } from '$lib/data/exercises';
import {
	MEDITATION_ONE_MIN_CLOSINGS,
	MEDITATION_OPENINGS,
	MEDITATION_REFLECTIONS,
	MEDITATION_SEGMENTS
} from '$lib/data/meditation';
import { YOGA_POSES, YOGA_POSE_MAP } from '$lib/data/yoga-poses';
import type {
	BodyPart,
	CuratedWorkout,
	DurationMinutes,
	EquipmentId,
	Exercise,
	GeneratedSession,
	GuidanceLevel,
	IntensityLevel,
	MeditationStyle,
	ResetSettings,
	SessionStep,
	YogaFocus,
	YogaPhase,
	YogaPose,
	YogaStyle
} from '$lib/types';

/**
 * Session generator.
 *
 * Every mode follows the same three stages:
 *   1. SELECT  Fill each phase's time budget by scoring candidates and sampling the best few.
 *   2. FIT     Nudge step lengths, within per-item limits, until the session fills its time.
 *   3. EXPAND  Turn the plan into concrete steps (rounds, sides, rests).
 *
 * The same seed, settings and `recentWeights` always give the same steps.
 */

// ───────────────────────── Shared helpers ─────────────────────────

/** All durations sit on this grid, so timers show round numbers. */
const GRID_SEC = 5;
const SIDE_SWITCH_SEC = 5;

type Rng = () => number;

function createRng(seed: number): Rng {
	// mulberry32
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const toGrid = (sec: number) => Math.max(GRID_SEC, Math.round(sec / GRID_SEC) * GRID_SEC);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// ───────────────────────── Stage 1: selection ─────────────────────────

const TOP_K = 4;
const TEMPERATURE = 0.22;
const RECENCY_PENALTY = 1.2;
const STRETCH_PENALTY = 0.5;
/** An item may overshoot the remaining budget by this much; fitting absorbs the rest. */
const OVERSHOOT = 1.35;

interface Selectable {
	id: string;
	equivalentGroup: string;
}

interface SelectorOptions<T> {
	rng: Rng;
	recentWeights: Record<string, number>;
	/** Suits the request (targeted muscles, matching style). Preferred over everything else. */
	isRelevant: (item: T) => boolean;
	/** One level above the chosen intensity. Rationed by `stretchQuota`. */
	isStretch: (item: T) => boolean;
	stretchQuota: number;
}

interface FillRequest<T> {
	pool: T[];
	budgetSec: number;
	minCount: number;
	maxCount?: number;
	/** Accept less relevant items while less than this share of the budget is used. */
	minFill?: number;
	costOf: (item: T) => number;
	score: (item: T, picked: T[]) => number;
	onPick?: (item: T) => void;
	/** Allow items from earlier fills once fresh ones run out (e.g. a later circuit). */
	allowReuse?: boolean;
}

/** Remembers what a session already contains and samples what should come next. */
class Selector<T extends Selectable> {
	private readonly usedIds = new Set<string>();
	private readonly usedGroups = new Set<string>();
	private stretchLeft: number;

	constructor(private readonly options: SelectorOptions<T>) {
		this.stretchLeft = options.stretchQuota;
	}

	has(id: string): boolean {
		return this.usedIds.has(id);
	}

	markUsed(item: T): void {
		if (!this.usedIds.has(item.id) && this.options.isStretch(item)) this.stretchLeft--;
		this.usedIds.add(item.id);
		this.usedGroups.add(item.equivalentGroup);
	}

	/** Picks items until the budget is filled. Quality rules relax only below `minCount` or `minFill`. */
	fill(request: FillRequest<T>): T[] {
		const { pool, budgetSec, minCount, maxCount = Infinity, minFill = 0 } = request;
		const { costOf, score } = request;
		const picked: T[] = [];
		let remaining = budgetSec;

		while (picked.length < maxCount) {
			const missing = minCount - picked.length;
			const optional = missing <= 0;
			const allowance = Math.max(GRID_SEC, optional ? remaining : remaining / missing);
			const affordable = optional
				? pool.filter((item) => costOf(item) <= remaining * OVERSHOOT)
				: pool;
			const strict = optional && budgetSec - remaining >= budgetSec * minFill;
			const candidates = this.bestTier(affordable, picked, strict, request.allowReuse ?? false);
			if (candidates.length === 0) break;

			const choice = this.sample(
				candidates,
				(item) => score(item, picked) - Math.max(0, costOf(item) / allowance - 1)
			);
			picked.push(choice);
			this.markUsed(choice);
			request.onPick?.(choice);
			remaining -= costOf(choice);
		}
		return picked;
	}

	/** Softmax over the top-scoring candidates. */
	sample(candidates: T[], score: (item: T) => number): T {
		const { rng, recentWeights, isStretch } = this.options;
		const ranked = candidates
			.map((item) => ({
				item,
				score:
					score(item) -
					RECENCY_PENALTY * (recentWeights[item.id] ?? 0) -
					(isStretch(item) ? STRETCH_PENALTY : 0)
			}))
			.sort((a, b) => b.score - a.score)
			.slice(0, TOP_K);
		const weights = ranked.map((entry) => Math.exp((entry.score - ranked[0].score) / TEMPERATURE));
		let roll = rng() * sum(weights);
		for (let i = 0; i < ranked.length; i++) {
			roll -= weights[i];
			if (roll <= 0) return ranked[i].item;
		}
		return ranked[0].item;
	}

	/** The first non-empty tier, from "fresh and relevant" down to "anything usable". */
	private bestTier(pool: T[], picked: T[], strict: boolean, allowReuse: boolean): T[] {
		const { isRelevant, isStretch } = this.options;
		const available = pool.filter((item) => !picked.includes(item));
		const allowed = available.filter((item) => !isStretch(item) || this.stretchLeft > 0);
		const freshness: ((item: T) => boolean)[] = [
			(item) => !this.usedIds.has(item.id) && !this.usedGroups.has(item.equivalentGroup),
			(item) => !this.usedIds.has(item.id)
		];
		if (allowReuse) freshness.push(() => true);

		const pools = [allowed.filter(isRelevant)];
		if (!strict) pools.push(allowed, available);
		for (const candidates of pools) {
			for (const isFresh of freshness) {
				const tier = candidates.filter(isFresh);
				if (tier.length > 0) return tier;
			}
		}
		return [];
	}
}

// ───────────────────────── Stage 2: timing ─────────────────────────

interface Timed {
	sec: number;
	idealSec: number;
	minSec: number;
	maxSec: number;
	/** How many times this duration occurs in the session (rounds × sides). */
	copies: number;
}

interface Entry<T> extends Timed {
	item: T;
	restSec: number;
	sides: 1 | 2;
}

interface Block<T> {
	phase: string;
	label?: string;
	entries: Entry<T>[];
	rounds: number;
	roundRestSec: number;
	/** Rest after the block's final step. */
	exitRestSec: number;
}

function createEntry<T extends { bilateral?: boolean }>(
	item: T,
	idealSec: number,
	restSec: number,
	limits: { min: number; max: number }
): Entry<T> {
	const sec = toGrid(idealSec);
	return {
		item,
		sec,
		idealSec: sec,
		minSec: Math.min(sec, toGrid(sec * limits.min)),
		maxSec: Math.max(sec, toGrid(sec * limits.max)),
		restSec,
		sides: item.bilateral ? 2 : 1,
		copies: 1
	};
}

const entryCost = (entry: Entry<unknown>) =>
	entry.sides * entry.sec + (entry.sides - 1) * SIDE_SWITCH_SEC + entry.restSec;

function restAfter(block: Block<unknown>, index: number, round: number): number {
	const entry = block.entries[index];
	if (index < block.entries.length - 1) return entry.restSec;
	return round < block.rounds ? Math.max(entry.restSec, block.roundRestSec) : block.exitRestSec;
}

/** Everything in a block except the work itself: rests, side switches and recoveries. */
function restTotal(block: Block<unknown>): number {
	let total = 0;
	for (let round = 1; round <= block.rounds; round++) {
		block.entries.forEach((entry, index) => {
			total += (entry.sides - 1) * SIDE_SWITCH_SEC + restAfter(block, index, round);
		});
	}
	return total;
}

function workTotal(block: Block<unknown>, secOf: (entry: Entry<unknown>) => number): number {
	return block.rounds * sum(block.entries.map((entry) => entry.sides * secOf(entry)));
}

const blockTotal = (block: Block<unknown>, secOf = (entry: Entry<unknown>) => entry.sec) =>
	restTotal(block) + workTotal(block, secOf);

const totalOf = (blocks: Block<unknown>[], secOf?: (entry: Entry<unknown>) => number) =>
	sum(blocks.map((block) => blockTotal(block, secOf)));

/**
 * Moves durations toward `budgetSec` one grid step at a time, always adjusting the item
 * that is least distorted so far. Stops at the closest reachable total.
 */
function fitDurations(items: Timed[], budgetSec: number): void {
	let error = budgetSec - sum(items.map((item) => item.sec * item.copies));
	for (;;) {
		const direction = error > 0 ? 1 : -1;
		let best: Timed | undefined;
		let bestDistortion = Infinity;
		for (const item of items) {
			const next = item.sec + direction * GRID_SEC;
			if (next < item.minSec || next > item.maxSec) continue;
			if (Math.abs(error - direction * GRID_SEC * item.copies) >= Math.abs(error)) continue;
			const distortion = (direction * next) / item.idealSec;
			if (distortion < bestDistortion) {
				best = item;
				bestDistortion = distortion;
			}
		}
		if (!best) return;
		best.sec += direction * GRID_SEC;
		error -= direction * GRID_SEC * best.copies;
	}
}

/** Fits only `adjustable` blocks so that all `blocks` together last `targetSec`. */
function fitBlocks<T>(blocks: Block<T>[], adjustable: Block<T>[], targetSec: number): void {
	const entries = adjustable.flatMap((block) => {
		for (const entry of block.entries) entry.copies = block.rounds * entry.sides;
		return block.entries;
	});
	const adjustableWork = sum(adjustable.map((block) => workTotal(block, (entry) => entry.sec)));
	fitDurations(entries, targetSec - (totalOf(blocks) - adjustableWork));
}

// ───────────────────────── Stage 3: expansion ─────────────────────────

type StepDraft = Omit<SessionStep, 'id'>;

function expandBlocks<T extends { id: string }>(
	blocks: Block<T>[],
	sideOrder: ['left' | 'right', 'left' | 'right'],
	describe: (
		item: T,
		block: Block<T>
	) => Omit<StepDraft, 'sourceId' | 'phase' | 'durationSec' | 'restAfterSec' | 'side'>
): StepDraft[] {
	const steps: StepDraft[] = [];
	for (const block of blocks) {
		for (let round = 1; round <= block.rounds; round++) {
			const roundLabel = block.rounds > 1 ? `Round ${round}/${block.rounds}` : undefined;
			block.entries.forEach((entry, index) => {
				const content = describe(entry.item, block);
				const subtitle = [block.label, roundLabel, content.subtitle].filter(Boolean).join(' · ');
				const base = {
					...content,
					subtitle: subtitle || undefined,
					sourceId: entry.item.id,
					phase: block.phase,
					durationSec: entry.sec
				};
				const rest = restAfter(block, index, round);
				if (entry.sides === 2) {
					steps.push({ ...base, side: sideOrder[0], restAfterSec: SIDE_SWITCH_SEC });
					steps.push({ ...base, side: sideOrder[1], restAfterSec: rest });
				} else {
					steps.push({ ...base, side: 'both', restAfterSec: rest });
				}
			});
		}
	}
	return steps;
}

/** Field-by-field copy: `structuredClone` throws on Svelte state proxies. */
function snapshotSettings(settings: ResetSettings): ResetSettings {
	return {
		...settings,
		bodyParts: { ...settings.bodyParts },
		equipment: [...settings.equipment],
		yogaProps: [...settings.yogaProps]
	};
}

function assembleSession(
	settings: ResetSettings,
	title: string,
	subtitle: string,
	drafts: StepDraft[],
	rng: Rng
): GeneratedSession {
	const steps = drafts.map((draft, index) => ({
		id: [index + 1, draft.sourceId, draft.side === 'both' ? undefined : draft.side]
			.filter(Boolean)
			.join('-'),
		...draft
	}));
	const now = new Date();
	const suffix = Math.floor(rng() * 36 ** 6)
		.toString(36)
		.padStart(6, '0');
	return {
		id: `${settings.mode}-${now.getTime().toString(36)}-${suffix}`,
		createdAt: now.toISOString(),
		mode: settings.mode,
		title,
		subtitle,
		totalDurationSec: sum(steps.map((step) => step.durationSec + step.restAfterSec)),
		settingsSnapshot: snapshotSettings(settings),
		steps
	};
}

const INTENSITY_LABEL: Record<IntensityLevel, string> = {
	1: 'Gentle',
	2: 'Moderate',
	3: 'Hard',
	4: 'All-Out'
};

// ───────────────────────── Workout ─────────────────────────

const BODY_PARTS: BodyPart[] = ['shoulders', 'chest', 'back', 'arms', 'core', 'glutes', 'legs'];
const GYM_UNLOCKS: EquipmentId[] = ['dumbbells', 'pullup_bar', 'band', 'mat'];

const PACE: Record<
	IntensityLevel,
	{ work: number; rest: number; roundRestSec: number; circuitRestSec: number }
> = {
	1: { work: 0.85, rest: 1.4, roundRestSec: 60, circuitRestSec: 75 },
	2: { work: 1, rest: 1, roundRestSec: 45, circuitRestSec: 60 },
	3: { work: 1.1, rest: 0.8, roundRestSec: 40, circuitRestSec: 60 },
	4: { work: 1.2, rest: 0.6, roundRestSec: 30, circuitRestSec: 45 }
};

interface CircuitPlan {
	circuits: number;
	rounds: number;
}

const CIRCUIT_PLAN: Partial<Record<DurationMinutes, CircuitPlan>> = {
	10: { circuits: 1, rounds: 1 },
	15: { circuits: 1, rounds: 2 },
	25: { circuits: 1, rounds: 3 },
	45: { circuits: 2, rounds: 3 },
	60: { circuits: 2, rounds: 3 },
	// No longer offered, but sessions saved earlier may still ask for it.
	90: { circuits: 3, rounds: 3 }
};
const DEFAULT_CIRCUIT_PLAN: CircuitPlan = { circuits: 1, rounds: 3 };

const WARMUP_SHARE = 0.13;
const COOLDOWN_SHARE = 0.12;
const MIN_STATIONS = 4;
const MAX_GENERATED_ROUNDS = 4;
const MAX_CURATED_ROUNDS = 6;
/** Minimum affinity for an exercise to count as training the requested body parts. */
const RELEVANT_AFFINITY = 0.4;
/** Contribution at which an exercise is a real option for a body part. */
const PRIMARY_CONTRIBUTION = 0.6;

const WORK_LIMITS = { min: 0.75, max: 1.4 };
const STRETCH_LIMITS = { min: 0.7, max: 2 };

type PartVector = Record<BodyPart, number>;

const partVector = (valueOf: (part: BodyPart) => number) =>
	Object.fromEntries(BODY_PARTS.map((part) => [part, valueOf(part)])) as PartVector;

/** Target emphasis per body part, 0..1. All zeros means a balanced full body. */
function normalizeTarget(weights: PartVector): PartVector {
	const peak = Math.max(...BODY_PARTS.map((part) => weights[part]));
	return partVector((part) => (peak > 0 ? weights[part] / peak : 1));
}

/** Dot product with the target, blended with how little effort lands elsewhere. */
function bodyAffinity(exercise: Exercise, target: PartVector): number {
	const dot = sum(BODY_PARTS.map((part) => target[part] * (exercise.bodyParts[part] ?? 0)));
	const load = sum(BODY_PARTS.map((part) => exercise.bodyParts[part] ?? 0));
	return load === 0 ? 0 : 0.5 * Math.min(1, dot) + 0.5 * (dot / load);
}

/** Rewards exercises that train whatever is still behind its target share. */
function coverageGain(exercise: Exercise, target: PartVector, worked: PartVector): number {
	const targetTotal = sum(Object.values(target));
	const workedTotal = sum(Object.values(worked));
	const load = sum(BODY_PARTS.map((part) => exercise.bodyParts[part] ?? 0));
	if (load === 0) return 0;
	const gain = BODY_PARTS.map((part) => {
		const done = workedTotal > 0 ? worked[part] / workedTotal : 0;
		return (target[part] / targetTotal - done) * (exercise.bodyParts[part] ?? 0);
	});
	return (3 * sum(gain)) / load;
}

function addWork(worked: PartVector, exercise: Exercise, seconds: number): void {
	for (const part of BODY_PARTS) worked[part] += (exercise.bodyParts[part] ?? 0) * seconds;
}

/** 0..1 similarity of two exercises' muscle use. */
function muscleOverlap(a: Exercise, b: Exercise): number {
	const dot = sum(BODY_PARTS.map((part) => (a.bodyParts[part] ?? 0) * (b.bodyParts[part] ?? 0)));
	const norm = (e: Exercise) => Math.hypot(...BODY_PARTS.map((part) => e.bodyParts[part] ?? 0));
	return dot / (norm(a) * norm(b) || 1);
}

const fatigueCost = (a: Exercise, b: Exercise) =>
	(a.category === b.category ? 1 : 0) + muscleOverlap(a, b);

/**
 * Reorders a circuit so neighbours use different muscles. The circuit repeats,
 * so its last station also neighbours its first.
 */
function orderForRecovery(exercises: Exercise[]): Exercise[] {
	const order = [...exercises];
	const cost = () =>
		sum(order.map((exercise, i) => fatigueCost(exercise, order[(i + 1) % order.length])));
	let current = cost();
	for (let improved = true; improved; ) {
		improved = false;
		for (let i = 0; i < order.length; i++) {
			for (let j = i + 1; j < order.length; j++) {
				[order[i], order[j]] = [order[j], order[i]];
				const next = cost();
				if (next < current - 1e-9) {
					current = next;
					improved = true;
				} else {
					[order[i], order[j]] = [order[j], order[i]];
				}
			}
		}
	}
	return order;
}

function unlockedEquipment(selected: EquipmentId[]): Set<EquipmentId> {
	return new Set<EquipmentId>([
		'none',
		...selected,
		...(selected.includes('gym') ? GYM_UNLOCKS : [])
	]);
}

/**
 * Exercises the user can do. One level above the intensity is admitted at 3+, or where a
 * targeted body part would otherwise have no real option (e.g. gentle core without a mat).
 */
function eligibleExercises(settings: ResetSettings, target: PartVector): Exercise[] {
	const { intensity } = settings;
	const owned = unlockedEquipment(settings.equipment);
	const usable = EXERCISES.filter((exercise) => exercise.equipment.every((id) => owned.has(id)));
	const training = usable.filter((e) => e.phase === 'main' || e.phase === 'core');
	const trains = (exercise: Exercise, part: BodyPart) =>
		(exercise.bodyParts[part] ?? 0) >= PRIMARY_CONTRIBUTION;
	const gaps = BODY_PARTS.filter(
		(part) =>
			target[part] > 0 && !training.some((e) => e.difficulty <= intensity && trains(e, part))
	);
	return usable.filter(
		(exercise) =>
			exercise.difficulty <= intensity ||
			(exercise.difficulty === intensity + 1 &&
				(intensity >= 3 || gaps.some((part) => trains(exercise, part))))
	);
}

function exerciseEntry(exercise: Exercise, intensity: IntensityLevel): Entry<Exercise> {
	const isTraining = exercise.phase === 'main' || exercise.phase === 'core';
	const pace = PACE[intensity];
	return createEntry(
		exercise,
		exercise.defaultWorkSec * (isTraining ? pace.work : 1),
		toGrid(exercise.defaultRestSec * (isTraining ? pace.rest : 1)),
		isTraining ? WORK_LIMITS : STRETCH_LIMITS
	);
}

function exerciseBlock(
	phase: string,
	exercises: Exercise[],
	intensity: IntensityLevel,
	overrides: Partial<Block<Exercise>> = {}
): Block<Exercise> {
	return {
		phase,
		entries: exercises.map((exercise) => exerciseEntry(exercise, intensity)),
		rounds: 1,
		roundRestSec: PACE[intensity].roundRestSec,
		exitRestSec: 15,
		...overrides
	};
}

/** The round count that needs the least stretching or squeezing to last `budgetSec`. */
function bestRounds(block: Block<Exercise>, budgetSec: number, min: number, max: number): number {
	let best = min;
	let bestError = Infinity;
	for (let rounds = min; rounds <= max; rounds++) {
		const candidate = { ...block, rounds };
		const work = workTotal(candidate, (entry) => entry.sec);
		const neededScale = Math.max(0.01, (budgetSec - restTotal(candidate)) / work);
		const error = Math.abs(Math.log(neededScale));
		if (error < bestError) {
			best = rounds;
			bestError = error;
		}
	}
	return best;
}

function fitWorkout(
	warmup: Block<Exercise>,
	training: Block<Exercise>[],
	cooldown: Block<Exercise>,
	targetSec: number
): Block<Exercise>[] {
	const blocks = [warmup, ...training, cooldown].filter((block) => block.entries.length > 0);
	fitBlocks(blocks, training, targetSec);
	// Warmup and stretches absorb whatever the circuits could not.
	fitBlocks(blocks, [warmup, cooldown], targetSec);
	return blocks;
}

function repHint(exercise: Exercise): string | undefined {
	const reps = exercise.defaultReps?.replace(/(\d)-(\d)/g, '$1–$2');
	if (!reps) return undefined;
	const text = /[a-z]/i.test(reps) ? reps : `${reps} reps`;
	return exercise.bilateral ? `${text} per side` : text;
}

const describeExercise = (exercise: Exercise) => ({
	title: exercise.name,
	subtitle: repHint(exercise),
	svgId: exercise.svgId,
	description: exercise.description,
	cues: [...exercise.cues],
	breathing: exercise.breathing
});

function expandWorkout(blocks: Block<Exercise>[]): StepDraft[] {
	const steps = expandBlocks(blocks, ['left', 'right'], describeExercise);
	// Circuits mix main and core work, so those steps keep their own phase.
	return steps.map((step) =>
		step.phase === 'main' && EXERCISE_MAP[step.sourceId]?.phase === 'core'
			? { ...step, phase: 'core' }
			: step
	);
}

function describeTarget(weights: PartVector): string {
	const active = BODY_PARTS.filter((part) => weights[part] > 0);
	if (active.length === 0 || active.length >= 5) return 'Full Body';
	const names = active
		.sort((a, b) => weights[b] - weights[a])
		.slice(0, 2)
		.map((part) => part[0].toUpperCase() + part.slice(1));
	return names.join(' & ');
}

/** Pulse raiser, then floor mobility, then standing mobility, then whole-body flows. */
function warmupRank(exercise: Exercise): number {
	if (exercise.category === 'cardio') return 0;
	if (exercise.equivalentGroup === 'dynamic_flow') return 3;
	return exercise.equipment.includes('mat') ? 1 : 2;
}

// ───────────────────────── Continuous core flow ─────────────────────────

const FLOW_INTERVAL_SEC = 30;
/** Breather between moves at intensity 1–2. Harder sessions run back to back. */
const FLOW_TRANSITION_SEC = 5;

interface FlowMove {
	exercise: Exercise;
	label?: string;
}

/** Interval counts per section. A bilateral exercise takes two intervals. */
const CORE_FLOW: {
	label: string;
	pool: string[];
	gentle: { 10: number; 15: number };
	hard: { 10: number; 15: number };
}[] = [
	{
		label: 'Supine Crunches',
		pool: ['crunch', 'toe_reach_crunch', 'bicycle_crunch', 'tuck_in_crunch'],
		gentle: { 10: 4, 15: 6 },
		hard: { 10: 4, 15: 6 }
	},
	{
		label: 'Lower Abs',
		pool: ['reverse_crunch', 'tuck_in_crunch', 'leg_raise', 'flutter_kick', 'dead_bug'],
		gentle: { 10: 4, 15: 6 },
		hard: { 10: 4, 15: 7 }
	},
	{
		label: 'Obliques',
		pool: ['oblique_crunch', 'side_plank', 'side_plank_dip', 'sitting_crunch', 'russian_twist'],
		gentle: { 10: 4, 15: 6 },
		hard: { 10: 6, 15: 8 }
	},
	{
		label: 'Full Range',
		pool: ['jackknife', 'starfish_crunch', 'v_up', 'bicycle_crunch'],
		gentle: { 10: 2, 15: 5 },
		hard: { 10: 4, 15: 7 }
	}
];
/** Easiest moves, used to warm in. */
const FLOW_OPENERS = ['crunch', 'toe_reach_crunch'];

const flowIntervals = (exercise: Exercise) => (exercise.bilateral ? 2 : 1);

function isCoreDominant(weights: PartVector): boolean {
	return weights.core >= 2 && weights.core >= sum(Object.values(weights)) / 2;
}

/**
 * Lays moves out as fixed intervals. Whatever time the intervals leave is spent between
 * steps: `transitionSec` each, with any surplus going to section changes first.
 */
function expandFlow(moves: FlowMove[], targetSec: number, transitionSec: number): StepDraft[] {
	const steps = moves.flatMap(({ exercise, label }): StepDraft[] => {
		const content = describeExercise(exercise);
		const base = {
			...content,
			subtitle: [label, content.subtitle].filter(Boolean).join(' · ') || undefined,
			sourceId: exercise.id,
			phase: exercise.phase,
			durationSec: FLOW_INTERVAL_SEC,
			restAfterSec: transitionSec
		};
		return exercise.bilateral
			? [
					{ ...base, side: 'left' },
					{ ...base, side: 'right' }
				]
			: [{ ...base, side: 'both' }];
	});
	if (steps.length === 0) return steps;
	steps[steps.length - 1].restAfterSec = 0;

	const gaps = steps.slice(0, -1);
	const changesMove = (i: number) => steps[i].sourceId !== steps[i + 1].sourceId;
	const labels = moves.flatMap((m) => Array<string | undefined>(flowIntervals(m.exercise)).fill(m.label));
	const byPriority = [
		...gaps.filter((_, i) => labels[i] !== labels[i + 1]),
		...gaps.filter((_, i) => labels[i] === labels[i + 1] && changesMove(i))
	];
	let error = targetSec - sum(steps.map((step) => step.durationSec + step.restAfterSec));
	for (let i = 0; error >= GRID_SEC && byPriority.length > 0; i++) {
		byPriority[i % byPriority.length].restAfterSec += GRID_SEC;
		error -= GRID_SEC;
	}
	// Overshoot: run the last moves together.
	for (const gap of [...gaps].reverse()) {
		if (error >= 0) break;
		const cut = Math.min(gap.restAfterSec, -error);
		gap.restAfterSec -= cut;
		error += cut;
	}
	return steps;
}

/**
 * A nonstop abs session: crunches double as the warmup, then lower abs, obliques and
 * full-range work build up to an isometric finish. Undefined if the user has no mat.
 */
function generateCoreFlow(
	settings: ResetSettings,
	minutes: 10 | 15,
	recentWeights: Record<string, number>,
	rng: Rng
): GeneratedSession | undefined {
	const { intensity } = settings;
	const owned = unlockedEquipment(settings.equipment);
	if (!owned.has('mat')) return undefined;

	const isGentle = intensity <= 2;
	const selector = new Selector<Exercise>({
		rng,
		recentWeights,
		isRelevant: () => true,
		isStretch: (exercise) => exercise.difficulty > intensity,
		stretchQuota: 0
	});
	const timesUsed = new Map<string, number>();
	const moves: FlowMove[] = [];
	const add = (exercise: Exercise, label: string) => {
		moves.push({ exercise, label });
		timesUsed.set(exercise.id, (timesUsed.get(exercise.id) ?? 0) + 1);
	};
	const score = (exercise: Exercise) =>
		-2 * (timesUsed.get(exercise.id) ?? 0) -
		(moves.at(-1)?.exercise.equivalentGroup === exercise.equivalentGroup ? 0.3 : 0) -
		0.12 * Math.max(0, intensity - exercise.difficulty);

	for (const { label, pool, gentle, hard } of CORE_FLOW) {
		let left = (isGentle ? gentle : hard)[minutes];
		const usable = pool
			.map((id) => EXERCISE_MAP[id])
			.filter((exercise) => exercise.difficulty <= intensity + 1);
		// Gentler sessions borrow from the next level only when a section would repeat itself.
		const atLevel = usable.filter((exercise) => exercise.difficulty <= intensity);
		const isEnough = sum(atLevel.map(flowIntervals)) >= left;
		const candidates = isGentle && isEnough ? atLevel : usable;
		let needsPair = candidates.some((exercise) => exercise.bilateral);

		while (left > 0) {
			const options = candidates.filter(
				(exercise) =>
					flowIntervals(exercise) <= left &&
					exercise !== moves.at(-1)?.exercise &&
					(moves.length > 0 || FLOW_OPENERS.includes(exercise.id)) &&
					(!needsPair || exercise.bilateral)
			);
			if (options.length === 0) break;
			const choice = selector.sample(options, score);
			add(choice, label);
			needsPair = false;
			left -= flowIntervals(choice);
		}
	}
	// Hollow hold is out of reach for gentle sessions; bird dog is the steady alternative.
	add(EXERCISE_MAP[intensity >= 2 ? 'hollow_hold' : 'bird_dog'], 'Finisher');
	add(EXERCISE_MAP.forearm_plank, 'Finisher');
	if (isGentle) add(EXERCISE_MAP.cobra_stretch, 'Stretch');

	return assembleSession(
		settings,
		`${INTENSITY_LABEL[intensity]} Core Flow`,
		`${minutes} min · ${timesUsed.size} exercises · ${isGentle ? 'Short transitions' : 'No rest'}`,
		expandFlow(moves, minutes * 60, isGentle ? FLOW_TRANSITION_SEC : 0),
		rng
	);
}

/**
 * General express continuous-flow workout for ALL 10 and 15 min sessions:
 * minimal warmup & cooldown (1 × 30s each, or nonstop on 10m All-Out) and
 * back-to-back 30s intervals with smart muscle alternation so you can sustain
 * full power without long rests.
 */
function generateExpressFlow(
	settings: ResetSettings,
	minutes: 10 | 15,
	recentWeights: Record<string, number>,
	rng: Rng
): GeneratedSession {
	const { intensity } = settings;
	const targetSec = minutes * 60;
	const target = normalizeTarget(settings.bodyParts);
	const eligible = eligibleExercises(settings, target);
	const trainingPool = eligible.filter((e) => e.phase === 'main' || e.phase === 'core');
	const warmupPool = eligible.filter((e) => e.phase === 'warmup');
	const cooldownPool = eligible.filter((e) => e.phase === 'cooldown');

	const transitionSec = intensity >= 3 ? 0 : intensity === 2 ? 5 : 10;
	const hasWarmup = warmupPool.length > 0 && !(minutes === 10 && intensity === 4);
	const hasCooldown = cooldownPool.length > 0 && !(minutes === 10 && intensity === 4);

	// Total 30s intervals that fit inside targetSec with the chosen transitionSec
	const totalIntervals = Math.max(
		6,
		Math.floor((targetSec + transitionSec) / (FLOW_INTERVAL_SEC + transitionSec))
	);
	const mainIntervals = totalIntervals - (hasWarmup ? 1 : 0) - (hasCooldown ? 1 : 0);

	const worked = partVector(() => 0);
	const timesUsed = new Map<string, number>();
	const selector = new Selector<Exercise>({
		rng,
		recentWeights,
		isRelevant: (exercise) => bodyAffinity(exercise, target) >= RELEVANT_AFFINITY,
		isStretch: (exercise) => exercise.difficulty > intensity,
		stretchQuota: intensity >= 3 ? 2 : 0
	});

	const moves: FlowMove[] = [];
	const pushMove = (exercise: Exercise, label?: string) => {
		moves.push({ exercise, label });
		timesUsed.set(exercise.id, (timesUsed.get(exercise.id) ?? 0) + 1);
		if (exercise.phase === 'main' || exercise.phase === 'core') {
			addWork(worked, exercise, FLOW_INTERVAL_SEC * flowIntervals(exercise));
		}
	};

	// 1. Minimal 30s dynamic warmup opener (bilateral=false so it stays a crisp 30s)
	if (hasWarmup) {
		const singleWarmups = warmupPool.filter((e) => !e.bilateral);
		const pool = singleWarmups.length > 0 ? singleWarmups : warmupPool;
		const opener = selector.sample(pool, (e) => {
			const cardioBonus = e.category === 'cardio' ? 0.5 : 0;
			return 1.2 * bodyAffinity(e, target) + cardioBonus;
		});
		pushMove(opener, 'Warmup');
	}

	// 2. Continuous main power flow with muscle-group alternation
	let left = mainIntervals;
	const recentGroup = () => moves.at(-1)?.exercise.equivalentGroup;
	const lastExercise = () => moves.at(-1)?.exercise;

	while (left > 0) {
		const prev = lastExercise();
		const fitting = trainingPool.filter((e) => flowIntervals(e) <= left);
		if (fitting.length === 0) break;

		const nonRepeat = fitting.filter((e) => e.id !== prev?.id);
		const candidates = nonRepeat.length > 0 ? nonRepeat : fitting;
		const isFinisher = left <= 2;

		const choice = selector.sample(candidates, (e) => {
			const uses = timesUsed.get(e.id) ?? 0;
			const prevFatigue = prev ? fatigueCost(prev, e) : 0;
			const sameGroupPenalty = recentGroup() === e.equivalentGroup ? 0.5 : 0;
			const finisherBonus =
				isFinisher && (e.category === 'cardio' || e.category === 'full_body' || e.phase === 'core')
					? 0.45
					: 0;
			return (
				1.6 * bodyAffinity(e, target) +
				coverageGain(e, target, worked) +
				finisherBonus -
				1.4 * uses -
				0.75 * prevFatigue -
				sameGroupPenalty -
				0.1 * Math.max(0, intensity - e.difficulty)
			);
		});
		pushMove(choice, isFinisher ? 'Finisher' : 'Flow');
		left -= flowIntervals(choice);
	}

	// 3. Minimal 30s targeted cooldown stretch
	if (hasCooldown) {
		const workedTarget = normalizeTarget(worked);
		const singleStretches = cooldownPool.filter((e) => !e.bilateral);
		const pool = singleStretches.length > 0 ? singleStretches : cooldownPool;
		const stretch = selector.sample(pool, (e) => 1.5 * bodyAffinity(e, workedTarget));
		pushMove(stretch, 'Cooldown');
	}

	const paceLabel =
		transitionSec === 0 ? 'Continuous · No rest' : `Express flow · ${transitionSec}s transitions`;
	return assembleSession(
		settings,
		`${INTENSITY_LABEL[intensity]} ${describeTarget(settings.bodyParts)} Flow`,
		`${minutes} min · ${timesUsed.size} exercises · ${paceLabel}`,
		expandFlow(moves, targetSec, transitionSec),
		rng
	);
}

function generateWorkout(
	settings: ResetSettings,
	recentWeights: Record<string, number>,
	rng: Rng
): GeneratedSession {
	const { intensity, duration } = settings;
	if (duration === 10 || duration === 15) {
		if (isCoreDominant(settings.bodyParts)) {
			const flow = generateCoreFlow(settings, duration, recentWeights, rng);
			if (flow) return flow;
		}
		return generateExpressFlow(settings, duration, recentWeights, rng);
	}
	const targetSec = duration * 60;
	const pace = PACE[intensity];
	const target = normalizeTarget(settings.bodyParts);
	const eligible = eligibleExercises(settings, target);
	const costOf = (exercise: Exercise) => entryCost(exerciseEntry(exercise, intensity));
	const isStretch = (exercise: Exercise) => exercise.difficulty > intensity;

	// Main and core first: warmup and cooldown are then matched to the muscles really used.
	const plan = CIRCUIT_PLAN[duration] ?? DEFAULT_CIRCUIT_PLAN;
	const trainingSec = targetSec * (1 - WARMUP_SHARE - COOLDOWN_SHARE);
	const circuitSec = trainingSec / plan.circuits - pace.circuitRestSec;
	const roundSec = (circuitSec - (plan.rounds - 1) * pace.roundRestSec) / plan.rounds;
	const trainingPool = eligible.filter((e) => e.phase === 'main' || e.phase === 'core');
	const worked = partVector(() => 0);
	const selector = new Selector<Exercise>({
		rng,
		recentWeights,
		isRelevant: (exercise) => bodyAffinity(exercise, target) >= RELEVANT_AFFINITY,
		isStretch,
		stretchQuota: duration >= 45 ? 2 : 1
	});
	const stationScore = (exercise: Exercise, picked: Exercise[]) => {
		const previous = picked.at(-1);
		const sameCategory = picked.filter((other) => other.category === exercise.category).length;
		return (
			1.5 * bodyAffinity(exercise, target) +
			coverageGain(exercise, target, worked) -
			(previous ? 0.4 * fatigueCost(previous, exercise) : 0) -
			0.2 * sameCategory -
			0.12 * Math.max(0, intensity - exercise.difficulty)
		);
	};

	const circuits: Block<Exercise>[] = [];
	for (let index = 0; index < plan.circuits; index++) {
		const shared = {
			costOf,
			score: stationScore,
			allowReuse: index > 0,
			onPick: (exercise: Exercise) => addWork(worked, exercise, costOf(exercise))
		};
		// A dedicated core station whenever core is requested; the rest competes freely.
		const core =
			target.core > 0
				? selector.fill({
						...shared,
						pool: trainingPool.filter((exercise) => exercise.phase === 'core'),
						budgetSec: roundSec / MIN_STATIONS,
						minCount: 1,
						maxCount: 1
					})
				: [];
		const stations = selector.fill({
			...shared,
			pool: trainingPool.filter((exercise) => !core.includes(exercise)),
			budgetSec: roundSec - sum(core.map(costOf)),
			minCount: MIN_STATIONS - core.length,
			// With few suitable exercises, other muscles fill the round while the targets recover.
			minFill: 0.9
		});
		const block = exerciseBlock('main', orderForRecovery([...core, ...stations]), intensity, {
			label: plan.circuits > 1 ? `Circuit ${index + 1}` : undefined,
			exitRestSec: pace.circuitRestSec
		});
		block.rounds = bestRounds(block, circuitSec, Math.min(2, plan.rounds), MAX_GENERATED_ROUNDS);
		circuits.push(block);
	}

	const workedTarget = normalizeTarget(worked);
	const supportSelector = new Selector<Exercise>({
		rng,
		recentWeights,
		isRelevant: (exercise) => bodyAffinity(exercise, workedTarget) >= RELEVANT_AFFINITY,
		isStretch,
		stretchQuota: 0
	});
	const pickSupport = (phase: 'warmup' | 'cooldown', budgetSec: number, lead: Exercise[] = []) => {
		const covered = partVector(() => 0);
		const onPick = (exercise: Exercise) => addWork(covered, exercise, costOf(exercise));
		lead.forEach(onPick);
		return supportSelector.fill({
			pool: eligible.filter((e) => e.phase === phase && !lead.includes(e)),
			budgetSec: budgetSec - sum(lead.map(costOf)),
			minCount: 2 - lead.length,
			minFill: 0.7,
			costOf,
			score: (exercise) =>
				1.5 * bodyAffinity(exercise, workedTarget) + coverageGain(exercise, workedTarget, covered),
			onPick
		});
	};
	const warmupSec = targetSec * WARMUP_SHARE;
	const pulse = supportSelector.fill({
		pool: eligible.filter((e) => e.phase === 'warmup' && e.category === 'cardio'),
		budgetSec: warmupSec / 2,
		minCount: 1,
		maxCount: 1,
		costOf,
		score: (exercise) => bodyAffinity(exercise, workedTarget)
	});
	const warmupExercises = [...pulse, ...pickSupport('warmup', warmupSec, pulse)].sort(
		(a, b) => warmupRank(a) - warmupRank(b)
	);
	// Standing stretches first, so the session ends on the floor.
	const cooldownExercises = pickSupport('cooldown', targetSec * COOLDOWN_SHARE).sort(
		(a, b) => Number(a.equipment.includes('mat')) - Number(b.equipment.includes('mat'))
	);

	const warmup = exerciseBlock('warmup', warmupExercises, intensity);
	const cooldown = exerciseBlock('cooldown', cooldownExercises, intensity, { exitRestSec: 0 });
	fitBlocks([warmup], [warmup], warmupSec);
	fitBlocks([cooldown], [cooldown], targetSec * COOLDOWN_SHARE);
	const blocks = fitWorkout(warmup, circuits, cooldown, targetSec);

	const exerciseCount = new Set(blocks.flatMap((b) => b.entries.map((e) => e.item.id))).size;
	return assembleSession(
		settings,
		`${INTENSITY_LABEL[intensity]} ${describeTarget(settings.bodyParts)}`,
		`${duration} min · ${exerciseCount} exercises`,
		expandWorkout(blocks),
		rng
	);
}

/**
 * Expands a curated workout into timed steps, repeating its middle section in rounds.
 * The workout's own duration and intensity apply, and are recorded in the settings snapshot.
 */
export function generateFromCuratedWorkout(
	workout: CuratedWorkout,
	settings: ResetSettings
): GeneratedSession {
	const { intensity, duration } = workout;
	const targetSec = duration * 60;
	const exercises = workout.exerciseIds.flatMap((id) => EXERCISE_MAP[id] ?? []);
	const assemble = (detail: string, steps: StepDraft[]): GeneratedSession => ({
		...assembleSession(
			{ ...settings, mode: 'workout', duration, intensity },
			workout.title,
			`${duration} min · ${workout.focus}${detail}`,
			steps,
			createRng(randomSeed())
		),
		curatedWorkoutId: workout.id
	});

	if (workout.continuous) {
		const moves = exercises.map((exercise) => ({ exercise }));
		const transitionSec = intensity <= 2 ? FLOW_TRANSITION_SEC : 0;
		return assemble('', expandFlow(moves, targetSec, transitionSec));
	}

	// Split by position, keeping the authored order. Mobility sessions have little main work,
	// so their repeated section is everything but the opening and closing moves.
	const isTraining = (e: Exercise) => e.phase === 'main' || e.phase === 'core';
	let start = exercises.findIndex(isTraining);
	let end = exercises.findLastIndex(isTraining) + 1;
	if (end - start < exercises.length / 3) {
		start = Math.min(2, exercises.length);
		end = Math.max(start, exercises.length - 2);
	}

	const warmup = exerciseBlock('warmup', exercises.slice(0, start), intensity);
	const cooldown = exerciseBlock('cooldown', exercises.slice(end), intensity, { exitRestSec: 0 });
	const circuit = exerciseBlock('main', exercises.slice(start, end), intensity, {
		exitRestSec: PACE[intensity].roundRestSec
	});
	const training = circuit.entries.length > 0 ? [circuit] : [];
	if (training.length > 0) {
		const budgetSec = targetSec - blockTotal(warmup) - blockTotal(cooldown);
		circuit.rounds = bestRounds(circuit, budgetSec, 1, MAX_CURATED_ROUNDS);
	}
	const blocks = fitWorkout(warmup, training, cooldown, targetSec);

	const rounds = circuit.rounds > 1 ? ` · ${circuit.rounds} rounds` : '';
	return assemble(rounds, expandWorkout(blocks));
}

// ───────────────────────── Stretch ─────────────────────────

const STRETCH_TRANSITION_SEC = 5;
/** A stretch may come round once more when few others suit the request. */
const MAX_STRETCH_VISITS = 2;
/** Warmup moves slow enough to sit among held stretches when the cooldown pool runs short. */
const GENTLE_MOBILITY = new Set(['cat_cow', 'open_book', 'standing_torso_twist', 'deep_squat_hold']);
/** Where to go once the requested areas are well stretched. */
const NEIGHBOURING_PARTS: Record<BodyPart, BodyPart[]> = {
	shoulders: ['chest', 'back', 'arms'],
	chest: ['shoulders', 'arms'],
	back: ['shoulders', 'core', 'glutes'],
	arms: ['shoulders', 'chest'],
	core: ['back', 'glutes'],
	glutes: ['legs', 'back'],
	legs: ['glutes', 'back']
};
const NEIGHBOUR_WEIGHT = 0.35;

/** Typical hold: short resets keep moving, longer sessions sink in. */
function stretchHoldSeconds(minutes: number): number {
	if (minutes <= 4) return 30;
	return minutes <= 10 ? 40 : 62;
}

/**
 * Held stretches for the chosen body parts. Every side counts as one hold; the number of
 * holds follows from the duration, and the holds then share the time evenly.
 */
function generateStretch(
	settings: ResetSettings,
	recentWeights: Record<string, number>,
	rng: Rng
): GeneratedSession {
	const { duration, intensity } = settings;
	const targetSec = duration * 60;
	const target = normalizeTarget(settings.bodyParts);
	const widerTarget = partVector((part) =>
		Math.max(
			target[part],
			...BODY_PARTS.filter((other) => NEIGHBOURING_PARTS[other].includes(part)).map(
				(other) => NEIGHBOUR_WEIGHT * target[other]
			)
		)
	);

	const owned = unlockedEquipment(settings.equipment);
	const pool = EXERCISES.filter(
		(exercise) =>
			(exercise.phase === 'cooldown' || GENTLE_MOBILITY.has(exercise.id)) &&
			exercise.difficulty <= intensity &&
			exercise.equipment.every((id) => owned.has(id))
	);
	const isRelevant = (exercise: Exercise) => bodyAffinity(exercise, target) >= RELEVANT_AFFINITY;
	const holdsOf = (exercise: Exercise) => (exercise.bilateral ? 2 : 1);

	const maxHolds = Math.round(
		(targetSec + STRETCH_TRANSITION_SEC) / (stretchHoldSeconds(duration) + STRETCH_TRANSITION_SEC)
	);
	// Shorter sessions may end one hold early instead of squeezing in an unrelated stretch.
	const minHolds = duration <= 10 ? maxHolds - 1 : maxHolds;

	const selector = new Selector<Exercise>({
		rng,
		recentWeights,
		isRelevant,
		isStretch: () => false,
		stretchQuota: 0
	});
	const visits = new Map<string, number>();
	const visitsOf = (exercise: Exercise) => visits.get(exercise.id) ?? 0;
	const usedGroups = new Set<string>();
	const covered = partVector(() => 0);
	const picks: { exercise: Exercise; visit: number }[] = [];
	let holds = 0;

	while (holds < maxHolds) {
		const left = maxHolds - holds;
		const open = pool.filter((e) => holdsOf(e) <= left && visitsOf(e) < MAX_STRETCH_VISITS);
		const held = open.filter((e) => e.phase === 'cooldown');
		const fresh = (e: Exercise) => visitsOf(e) === 0;
		// Fresh stretches for the target, then a second pass over them, then their neighbours.
		const relevantTiers = [
			held.filter((e) => isRelevant(e) && fresh(e) && !usedGroups.has(e.equivalentGroup)),
			held.filter((e) => isRelevant(e) && fresh(e)),
			open.filter((e) => isRelevant(e) && fresh(e)),
			held.filter(isRelevant)
		];
		const isNearby = (e: Exercise) => bodyAffinity(e, widerTarget) > 0;
		const widerTiers = [
			held.filter((e) => fresh(e) && isNearby(e)),
			held.filter(fresh),
			open.filter(fresh),
			open
		];
		const tiers = holds >= minHolds ? relevantTiers : [...relevantTiers, ...widerTiers];
		const candidates = tiers.find((tier) => tier.length > 0);
		if (!candidates) break;

		const choice = selector.sample(
			candidates,
			(e) =>
				1.5 * bodyAffinity(e, widerTarget) +
				coverageGain(e, widerTarget, covered) -
				// One-sided stretches use up a short session twice as fast.
				(duration <= 4 && e.bilateral ? 0.15 : 0)
		);
		picks.push({ exercise: choice, visit: visitsOf(choice) + 1 });
		visits.set(choice.id, visitsOf(choice) + 1);
		usedGroups.add(choice.equivalentGroup);
		addWork(covered, choice, holdsOf(choice));
		holds += holdsOf(choice);
	}

	// Standing first, then down to the floor once. Second visits come after all first ones.
	const needsMat = (exercise: Exercise) => Number(exercise.equipment.includes('mat'));
	picks.sort((a, b) => needsMat(a.exercise) - needsMat(b.exercise) || a.visit - b.visit);

	// Start just under the even share, so fitting only ever has to add time.
	const evenShare = (targetSec - (holds - 1) * STRETCH_TRANSITION_SEC) / Math.max(1, holds);
	const startSec = Math.floor(evenShare / GRID_SEC) * GRID_SEC;
	const block: Block<Exercise> = {
		phase: 'cooldown',
		entries: picks.map(({ exercise }) =>
			createEntry(exercise, startSec, STRETCH_TRANSITION_SEC, { min: 1, max: 2 })
		),
		rounds: 1,
		roundRestSec: 0,
		exitRestSec: 0
	};
	fitBlocks([block], [block], targetSec);
	// Paired sides can leave one grid step over; spend it on the move to the floor.
	const spareSec = targetSec - blockTotal(block);
	if (spareSec > 0 && block.entries.length > 1) {
		const firstOnMat = picks.findIndex(({ exercise }) => needsMat(exercise) === 1);
		block.entries[Math.max(0, firstOnMat - 1)].restSec += spareSec;
	}

	const label = describeTarget(settings.bodyParts);
	return assembleSession(
		settings,
		`${label} Stretch`,
		`${duration} min · ${visits.size} stretches · ${startSec}s holds`,
		expandBlocks([block], ['left', 'right'], describeExercise),
		rng
	);
}

// ───────────────────────── Yoga ─────────────────────────

const HEADSTAND = 'salamba_sirsasana';
const SHOULDERSTAND = 'salamba_sarvangasana';
const HEADSTAND_COMPANIONS = [SHOULDERSTAND, 'viparita_karani'];
const PLOUGH = 'halasana';
const EAR_PRESSURE = 'karnapidasana';
/** Entered from shoulderstand, so never chosen on their own. */
const SHOULDERSTAND_FOLLOWERS = [PLOUGH, EAR_PRESSURE];
const IYENGAR_ABDOMINALS = ['urdhva_prasarita_padasana', 'paripurna_navasana'];
/** Iyengar classes nearly always include an inversion; intensity decides which. */
const IYENGAR_INVERSIONS = {
	gentle: ['viparita_karani', 'setu_bandha_sarvangasana'],
	strong: [HEADSTAND, SHOULDERSTAND]
};
/**
 * Geeta Iyengar's progression: open-hip, closed-hip, then forward and wide-legged poses,
 * then balances. Ardha Chandrasana keeps its traditional place after Warrior I.
 */
const STANDING_ORDER = [
	'tadasana',
	'urdhva_hastasana',
	'utkatasana',
	'utthita_trikonasana',
	'virabhadrasana_ii',
	'utthita_parsvakonasana',
	'virabhadrasana_i',
	'parivrtta_trikonasana',
	'parivrtta_parsvakonasana',
	'ardha_chandrasana',
	'parsvottanasana',
	'prasarita_padottanasana',
	'parighasana',
	'vrksasana',
	'garudasana',
	'utthita_hasta_padangusthasana',
	'virabhadrasana_iii'
];
/** The core of the *Yoga in Action* standing syllabus, preferred in Iyengar sessions. */
const IYENGAR_STANDING = new Set([
	'tadasana',
	'utthita_trikonasana',
	'virabhadrasana_ii',
	'utthita_parsvakonasana',
	'virabhadrasana_i',
	'ardha_chandrasana',
	'parsvottanasana',
	'prasarita_padottanasana'
]);
/** Poses in these groups load the spine or hamstrings enough to deserve a counterpose. */
const COUNTERPOSE_GROUPS = new Set([
	'prone_backbend',
	'supine_backbend_prep',
	'seated_forward_bend'
]);

const YOGA_STYLE: Record<
	YogaStyle,
	{
		label: string;
		transitionSec: number;
		savasanaShare: number;
		/** Holds may stretch this far before sequences repeat instead. */
		comfortableStretch: number;
		repeats: boolean;
	}
> = {
	dynamic: {
		label: 'Dynamic Flow',
		transitionSec: 5,
		savasanaShare: 0.1,
		comfortableStretch: 1.15,
		repeats: true
	},
	balanced: {
		label: 'Balanced Yoga',
		transitionSec: 5,
		savasanaShare: 0.11,
		comfortableStretch: 1.2,
		repeats: true
	},
	iyengar: {
		label: 'Iyengar Yoga',
		transitionSec: 10,
		savasanaShare: 0.12,
		comfortableStretch: 1.25,
		repeats: true
	},
	restorative: {
		label: 'Restorative Yoga',
		transitionSec: 15,
		savasanaShare: 0.15,
		comfortableStretch: 3,
		repeats: false
	}
};

const FOCUS_LABEL: Record<YogaFocus, string> = {
	spine: 'Spine',
	hips: 'Hips',
	strength: 'Strength',
	shoulders: 'Shoulders',
	inversions: 'Inversions'
};

type PhaseShares = Partial<Record<YogaPhase, number>>;

/** Relative time per phase, in practice order. Savasana is budgeted separately. */
const FULL_ARC: PhaseShares = {
	centering: 0.07,
	warmup: 0.14,
	standing: 0.3,
	peak_prep: 0.1,
	peak: 0.1,
	seated: 0.15,
	inversion: 0.07,
	cooldown: 0.07
};
const SHORT_ARC: PhaseShares = {
	centering: 0.12,
	warmup: 0.17,
	standing: 0.35,
	seated: 0.22,
	cooldown: 0.14
};
const SHORT_INVERSION_ARC: PhaseShares = {
	centering: 0.12,
	warmup: 0.18,
	standing: 0.28,
	inversion: 0.28,
	cooldown: 0.14
};
const SHORT_ABDOMINAL_ARC: PhaseShares = {
	centering: 0.12,
	warmup: 0.16,
	standing: 0.34,
	peak_prep: 0.12,
	seated: 0.14,
	cooldown: 0.12
};
const RESTORATIVE_ARC: PhaseShares = {
	centering: 0.14,
	warmup: 0.16,
	seated: 0.28,
	cooldown: 0.2,
	inversion: 0.22
};

const FOCUS_EMPHASIS: Record<YogaFocus, PhaseShares> = {
	spine: { peak: 1.3, seated: 1.3 },
	hips: { standing: 1.15, seated: 1.5 },
	strength: { standing: 1.3, peak_prep: 1.4, peak: 1.2 },
	shoulders: { warmup: 1.3, peak_prep: 1.4 },
	inversions: { peak_prep: 1.2, inversion: 2.2 }
};

const REQUIRED_PHASES = new Set<YogaPhase>(['centering', 'warmup', 'standing', 'seated', 'cooldown']);
const PHASE_MAX_POSES: PhaseShares = { centering: 2, peak: 3, inversion: 3, cooldown: 4 };
/** Phases that can take extra poses, or be repeated, when a session has time to spare. */
const EXPANDABLE_PHASES: YogaPhase[] = ['warmup', 'standing', 'peak_prep', 'seated', 'cooldown'];
const REPEATABLE_PHASES: YogaPhase[] = ['standing', 'warmup', 'peak_prep', 'seated', 'peak'];
const MAX_YOGA_ROUNDS = 4;

const POSE_ORDER = new Map(YOGA_POSES.map((pose, index) => [pose.id, index]));
const byPracticeOrder = (a: YogaPose, b: YogaPose) =>
	(POSE_ORDER.get(a.id) ?? 0) - (POSE_ORDER.get(b.id) ?? 0);
const byStandingOrder = (a: YogaPose, b: YogaPose) =>
	STANDING_ORDER.indexOf(a.id) - STANDING_ORDER.indexOf(b.id);

function holdSeconds(pose: YogaPose, style: YogaStyle): number {
	switch (style) {
		case 'dynamic':
			return pose.holdDynamicSec;
		case 'balanced':
			return 0.55 * pose.holdDynamicSec + 0.45 * pose.holdIyengarSec;
		case 'iyengar':
			return pose.holdIyengarSec;
		case 'restorative':
			return 1.25 * pose.holdIyengarSec;
	}
}

function eligiblePoses(settings: ResetSettings): YogaPose[] {
	const { intensity, yogaStyle } = settings;
	const props = new Set<string>(['mat', ...settings.yogaProps]);
	return YOGA_POSES.filter((pose) => {
		if (!pose.props.every((prop) => props.has(prop))) return false;
		if (yogaStyle === 'restorative' && !pose.styles.includes('restorative')) return false;
		if (pose.phase === 'inversion' && pose.difficulty >= 3 && intensity < 3) return false;
		return pose.difficulty <= intensity + 1;
	});
}

function poseEntry(pose: YogaPose, style: YogaStyle): Entry<YogaPose> {
	const { comfortableStretch, transitionSec } = YOGA_STYLE[style];
	// Demanding poses never become endurance tests, however long the session.
	const max = pose.difficulty >= 3 ? 1.1 : comfortableStretch * 1.2;
	const min = pose.phase === 'centering' || pose.phase === 'inversion' ? 0.4 : 0.6;
	return createEntry(pose, holdSeconds(pose, style), transitionSec, { min, max });
}

/** After a peak pose, deep backbend or forward fold, add a release unless one follows anyway. */
function insertCounterposes(
	blocks: Block<YogaPose>[],
	eligible: YogaPose[],
	style: YogaStyle,
	limit: number
): void {
	const scheduled = new Set(blocks.flatMap((block) => block.entries.map((e) => e.item.id)));
	let inserted = 0;
	blocks.forEach((block, blockIndex) => {
		for (let i = 0; i < block.entries.length && inserted < limit; i++) {
			const pose = block.entries[i].item;
			const isIntense =
				pose.difficulty >= 2 || pose.equivalentGroup === 'prone_backbend';
			const needsRelease =
				isIntense && (pose.phase === 'peak' || COUNTERPOSE_GROUPS.has(pose.equivalentGroup));
			if (!needsRelease) continue;
			const next = (block.entries[i + 1] ?? blocks[blockIndex + 1]?.entries[0])?.item;
			const options = pose.counterposeIds ?? [];
			if (next && options.includes(next.id)) continue;
			const release = options
				.map((id) => YOGA_POSE_MAP[id])
				.find(
					(option) =>
						option &&
						option.phase !== 'savasana' &&
						!scheduled.has(option.id) &&
						eligible.includes(option)
				);
			if (!release) continue;
			const entry = poseEntry(release, style);
			entry.sec = Math.max(entry.minSec, toGrid(entry.idealSec * 0.7));
			block.entries.splice(i + 1, 0, entry);
			scheduled.add(release.id);
			inserted++;
			i++;
		}
	});
}

/** Shoulderstand and Plough, which are kept or dropped together. */
const isShoulderstandPair = (block: Block<YogaPose>) =>
	block.entries.length === 2 &&
	block.entries[0].item.id === SHOULDERSTAND &&
	block.entries[1].item.id === PLOUGH;

/** Drops poses until the shortest acceptable holds fit the time available. */
function trimToFit(blocks: Block<YogaPose>[], targetSec: number): void {
	while (totalOf(blocks, (entry) => entry.minSec) > targetSec) {
		const crowded = blocks.filter(
			(block) => block.entries.length > 1 && !isShoulderstandPair(block)
		);
		const optional = blocks.filter(
			(block) => block.entries.length > 0 && !REQUIRED_PHASES.has(block.phase as YogaPhase)
		);
		const block = (crowded.length > 0 ? crowded : optional).sort(
			(a, b) => blockTotal(b) - blockTotal(a)
		)[0];
		if (!block) return;
		if (isShoulderstandPair(block)) {
			blocks.splice(blocks.indexOf(block), 1);
			continue;
		}
		// Inversions lose their first pose, so a headstand never outlives its companion.
		// Once shoulderstand leads, they lose their last, so it keeps Plough.
		const index =
			block.phase === 'inversion'
				? block.entries[0].item.id === SHOULDERSTAND
					? block.entries.length - 1
					: 0
				: block.entries.reduce(
						(worst, entry, i, all) => (entryCost(entry) > entryCost(all[worst]) ? i : worst),
						0
					);
		block.entries.splice(index, 1);
		if (block.entries.length === 0) blocks.splice(blocks.indexOf(block), 1);
	}
}

/** Shoulderstand or Legs Up the Wall must last at least as long as the headstand before it. */
function balanceHeadstand(blocks: Block<YogaPose>[]): void {
	const entries = blocks.flatMap((block) => block.entries);
	const headstand = entries.find((entry) => entry.item.id === HEADSTAND);
	const companion = entries.find((entry) => HEADSTAND_COMPANIONS.includes(entry.item.id));
	if (!headstand || !companion || companion.sec >= headstand.sec) return;
	const total = headstand.sec + companion.sec;
	headstand.sec = Math.floor(total / 2 / GRID_SEC) * GRID_SEC;
	companion.sec = total - headstand.sec;
}

function phaseShares(settings: ResetSettings): PhaseShares {
	const { yogaStyle, yogaFocus, duration, intensity } = settings;
	if (yogaStyle === 'restorative') return RESTORATIVE_ARC;
	const isIyengar = yogaStyle === 'iyengar';
	if (duration <= 15) {
		if (yogaFocus === 'inversions') return SHORT_INVERSION_ARC;
		return isIyengar && yogaFocus === 'strength' ? SHORT_ABDOMINAL_ARC : SHORT_ARC;
	}
	const inversionScale = isIyengar ? (intensity >= 3 ? 2.5 : 1.5) : 1;
	const emphasis = FOCUS_EMPHASIS[yogaFocus];
	const peakScale = 0.5 + intensity * 0.2;
	const weighted = Object.entries(FULL_ARC).map(([phase, share]) => [
		phase,
		share * (emphasis[phase as YogaPhase] ?? 1) * (phase === 'peak' ? peakScale : 1) *
			(phase === 'inversion' ? inversionScale : 1)
	]);
	const total = sum(weighted.map(([, share]) => share as number));
	return Object.fromEntries(
		weighted.map(([phase, share]) => [phase, (share as number) / total])
	) as PhaseShares;
}

function generateYoga(
	settings: ResetSettings,
	recentWeights: Record<string, number>,
	rng: Rng
): GeneratedSession {
	const { yogaStyle: style, yogaFocus: focus, intensity, duration } = settings;
	const styleConfig = YOGA_STYLE[style];
	const targetSec = duration * 60;
	const eligible = eligiblePoses(settings);

	const selector = new Selector<YogaPose>({
		rng,
		recentWeights,
		isRelevant: (pose) => pose.styles.includes(style),
		isStretch: (pose) => pose.difficulty > intensity,
		stretchQuota: Math.floor(duration / 15)
	});
	const score = (pose: YogaPose) => {
		const focusRank = pose.focus.indexOf(focus);
		const focusScore = focusRank === 0 ? 1 : focusRank > 0 ? 0.7 : 0;
		// Poses that fit few styles are the most characteristic of the chosen one.
		const styleScore = pose.styles.includes(style) ? 0.4 + 0.4 / pose.styles.length : 0;
		const intensityScore = 0.6 * (1 - Math.abs(intensity - pose.difficulty) / 3);
		const syllabusScore = style === 'iyengar' && IYENGAR_STANDING.has(pose.id) ? 0.5 : 0;
		return focusScore + styleScore + intensityScore + syllabusScore;
	};

	const savasanaSec = clamp(toGrid(targetSec * styleConfig.savasanaShare), 60, 600);
	const savasanaPose = selector.sample(
		eligible.filter((pose) => pose.phase === 'savasana'),
		score
	);
	const savasana: Block<YogaPose> = {
		phase: 'savasana',
		entries: [
			{
				...createEntry(savasanaPose, savasanaSec, 0, { min: 1, max: 1 }),
				sec: savasanaSec
			}
		],
		rounds: 1,
		roundRestSec: 0,
		exitRestSec: 0
	};

	const isIyengar = style === 'iyengar';
	const isIyengarClass = isIyengar && duration >= 25;
	const plough = eligible.find((pose) => pose.id === PLOUGH);
	const earPressure = eligible.find((pose) => pose.id === EAR_PRESSURE);
	const companions = eligible.filter((pose) =>
		(isIyengar && intensity >= 3 ? [SHOULDERSTAND] : HEADSTAND_COMPANIONS).includes(pose.id)
	);
	const costOf = (pose: YogaPose): number => {
		const own = entryCost(poseEntry(pose, style));
		if (pose.id === SHOULDERSTAND && plough) return own + entryCost(poseEntry(plough, style));
		// A headstand is only affordable together with the pose that must follow it.
		if (pose.id !== HEADSTAND || companions.some((c) => selector.has(c.id))) return own;
		return own + Math.min(...companions.map(costOf));
	};
	const poolFor = (phase: YogaPhase) => {
		if (phase === 'inversion' && isIyengarClass) {
			const ids = intensity >= 3 ? IYENGAR_INVERSIONS.strong : IYENGAR_INVERSIONS.gentle;
			return eligible.filter((pose) => ids.includes(pose.id));
		}
		return eligible.filter(
			(pose) =>
				(pose.phase === phase && !SHOULDERSTAND_FOLLOWERS.includes(pose.id)) ||
				// Supported bridge is the restorative backbend, practised with the supine poses.
				(style === 'restorative' && phase === 'cooldown' && pose.phase === 'peak')
		);
	};

	const activeSec = targetSec - savasanaSec;
	const shares = phaseShares(settings);
	const plans = (Object.keys(shares) as YogaPhase[]).map((phase) => {
		const budgetSec = activeSec * (shares[phase] ?? 0);
		// Iyengar standing work starts from Tadasana, and strength sessions include abdominals.
		const leadIds =
			phase === 'standing' && isIyengarClass
				? ['tadasana']
				: phase === 'peak_prep' && isIyengar && focus === 'strength'
					? IYENGAR_ABDOMINALS
					: [];
		const lead = selector.fill({
			pool: eligible.filter((pose) => leadIds.includes(pose.id)),
			budgetSec,
			minCount: 1,
			maxCount: 1,
			costOf,
			score
		});
		const isRequired =
			REQUIRED_PHASES.has(phase) ||
			style === 'restorative' ||
			duration <= 15 ||
			(phase === 'inversion' && isIyengarClass);
		const poses = selector.fill({
			pool: poolFor(phase),
			budgetSec: budgetSec - sum(lead.map(costOf)),
			minCount: isRequired && lead.length === 0 ? 1 : 0,
			maxCount: PHASE_MAX_POSES[phase],
			costOf,
			score
		});
		return { phase, budgetSec, poses: [...lead, ...poses] };
	});

	const inversions = plans.find((plan) => plan.phase === 'inversion')?.poses;
	if (
		inversions?.some((pose) => pose.id === HEADSTAND) &&
		!inversions.some((pose) => HEADSTAND_COMPANIONS.includes(pose.id))
	) {
		const companion = selector.sample(companions, score);
		selector.markUsed(companion);
		inversions.push(companion);
	}
	if (plough && inversions?.some((pose) => pose.id === SHOULDERSTAND)) {
		inversions.push(plough);
		if (earPressure && duration >= 45 && (focus === 'inversions' || rng() < 0.5)) {
			inversions.push(earPressure);
		}
	}

	// Spread leftover time over more poses, starting with the least-filled phase.
	const plannedSec = (poses: YogaPose[]) => sum(poses.map((p) => entryCost(poseEntry(p, style))));
	const open = plans.filter((plan) => EXPANDABLE_PHASES.includes(plan.phase));
	while (open.length > 0) {
		const shortage = activeSec - sum(plans.map((plan) => plannedSec(plan.poses)));
		if (shortage <= 0) break;
		open.sort(
			(a, b) => plannedSec(a.poses) / a.budgetSec - plannedSec(b.poses) / b.budgetSec
		);
		const added = selector.fill({
			pool: poolFor(open[0].phase),
			budgetSec: shortage,
			minCount: 0,
			maxCount: 1,
			costOf,
			score
		});
		if (added.length > 0) open[0].poses.push(...added);
		else open.shift();
	}

	// Iyengar standing work opens with Tadasana into Urdhva Hastasana.
	const warmupPoses = plans.find((plan) => plan.phase === 'warmup')?.poses ?? [];
	const standingPoses = plans.find((plan) => plan.phase === 'standing')?.poses ?? [];
	const armRaise = warmupPoses.findIndex((pose) => pose.id === 'urdhva_hastasana');
	if (
		isIyengar &&
		armRaise >= 0 &&
		warmupPoses.length > 1 &&
		standingPoses.some((pose) => pose.id === 'tadasana')
	) {
		standingPoses.push(...warmupPoses.splice(armRaise, 1));
	}

	const active: Block<YogaPose>[] = plans
		.filter((plan) => plan.poses.length > 0)
		.map((plan) => ({
			phase: plan.phase,
			entries: plan.poses
				.sort(plan.phase === 'standing' ? byStandingOrder : byPracticeOrder)
				.map((pose) => poseEntry(pose, style)),
			rounds: 1,
			roundRestSec: styleConfig.transitionSec,
			exitRestSec: styleConfig.transitionSec
		}));
	if (style !== 'restorative') {
		insertCounterposes(active, eligible, style, Math.floor(duration / 12));
	}
	trimToFit(active, activeSec);

	// Long sessions repeat whole sequences rather than overstretching holds.
	const comfortable = (entry: Entry<unknown>) =>
		Math.min(entry.maxSec, entry.idealSec * styleConfig.comfortableStretch);
	const repeatable = REPEATABLE_PHASES.flatMap(
		(phase) => active.find((block) => block.phase === phase) ?? []
	);
	while (styleConfig.repeats && totalOf(active, comfortable) < activeSec) {
		const next = repeatable
			.filter((block) => block.rounds < MAX_YOGA_ROUNDS)
			.sort((a, b) => a.rounds - b.rounds)[0];
		if (!next) break;
		next.rounds++;
	}

	fitBlocks(active, active, activeSec);
	balanceHeadstand(active);

	const steps = expandBlocks([...active, savasana], ['right', 'left'], (pose) => ({
		title: pose.name,
		subtitle: pose.sanskrit,
		svgId: pose.svgId,
		description: pose.description,
		cues: [...pose.alignmentCues],
		breathing: pose.breathing,
		propNote: pose.propModification
	}));
	const poseCount = new Set(steps.map((step) => step.sourceId)).size;
	return assembleSession(
		settings,
		styleConfig.label,
		`${duration} min · ${FOCUS_LABEL[focus]} · ${poseCount} poses`,
		steps,
		rng
	);
}

// ───────────────────────── Meditation ─────────────────────────

const OPENING_SEC = 60;
const FINAL_MINUTE_SEC = 60;

/** Minutes between interval bells, counted from the start of the sit. */
function bellIntervalMinutes(duration: number): number {
	if (duration <= 10) return 2;
	return duration <= 20 ? 4 : 5;
}

const MEDITATION_LABEL: Record<MeditationStyle, string> = {
	breath: 'Breath Awareness',
	body_scan: 'Body Scan',
	open_awareness: 'Open Awareness',
	loving_kindness: 'Loving-Kindness'
};

const GUIDANCE_LABEL: Record<GuidanceLevel, string> = {
	guided: 'Guided',
	minimal: 'Minimal guidance',
	silent: 'Silent'
};

type SpokenCue = NonNullable<SessionStep['spokenCues']>[number];

/** A random item for the style, favouring ones written for it and ones not heard lately. */
function pickForStyle<T extends { id: string; styles: MeditationStyle[] }>(
	items: T[],
	style: MeditationStyle,
	recentWeights: Record<string, number>,
	rng: Rng
): T {
	const options = items.filter((item) => item.styles.includes(style));
	const weights = options.map(
		(item) => (1 - 0.9 * clamp(recentWeights[item.id] ?? 0, 0, 1)) / Math.sqrt(item.styles.length)
	);
	let roll = rng() * sum(weights);
	return options.find((_, index) => (roll -= weights[index]) <= 0) ?? options[0];
}

/** Distinct reflections, alternating between the style's own and the shared ones. */
function drawReflections(style: MeditationStyle, count: number, rng: Rng): string[] {
	const styleCount = Object.keys(MEDITATION_LABEL).length;
	const own = MEDITATION_REFLECTIONS.filter(
		({ styles }) => styles.includes(style) && styles.length < styleCount
	);
	const shared = MEDITATION_REFLECTIONS.filter(({ styles }) => styles.length === styleCount);
	return Array.from({ length: Math.min(count, own.length + shared.length) }, (_, index) => {
		const preferred = index % 2 === 0 ? own : shared;
		const source = preferred.length > 0 ? preferred : index % 2 === 0 ? shared : own;
		return source.splice(Math.floor(rng() * source.length), 1)[0].text;
	});
}

/**
 * One continuous sit: a short opening, an unbroken practice marked by soft interval bells,
 * and a final minute that leads back out. Silent sits keep the bells and drop the words,
 * so a bell cue may have empty `text`.
 */
function generateMeditation(
	settings: ResetSettings,
	recentWeights: Record<string, number>,
	rng: Rng
): GeneratedSession {
	const { meditationStyle: style, guidance, duration } = settings;
	const targetSec = duration * 60;
	const isSilent = guidance === 'silent';

	const opening = pickForStyle(MEDITATION_OPENINGS, style, recentWeights, rng);
	const practice = pickForStyle(
		MEDITATION_SEGMENTS.filter((segment) => segment.phase === 'core'),
		style,
		recentWeights,
		rng
	);
	const closing = pickForStyle(MEDITATION_ONE_MIN_CLOSINGS, style, recentWeights, rng);

	const openingCues = isSilent
		? []
		: opening.cues.slice(0, guidance === 'minimal' ? 1 : undefined).map((cue) => ({ ...cue }));

	// Bells follow the clock of the whole sit, e.g. at 2, 4, 6 and 8 minutes.
	const intervalSec = bellIntervalMinutes(duration) * 60;
	const bellTimes: number[] = [];
	for (let at = intervalSec; at < targetSec - FINAL_MINUTE_SEC; at += intervalSec) {
		bellTimes.push(at);
	}
	// Minimal sits speak at every other bell.
	const speaksAt = (index: number) =>
		guidance === 'guided' || (guidance === 'minimal' && index % 2 === 0);
	const reflections = drawReflections(style, bellTimes.filter((_, i) => speaksAt(i)).length, rng);
	const practiceCues = bellTimes.map(
		(at, index): SpokenCue => ({
			offsetSec: at - OPENING_SEC,
			text: speaksAt(index) ? (reflections.shift() ?? '') : '',
			bell: true
		})
	);

	const toStep = (
		step: Pick<
			StepDraft,
			'sourceId' | 'title' | 'phase' | 'durationSec' | 'svgId' | 'description'
		>,
		spokenCues: SpokenCue[]
	): StepDraft => ({
		...step,
		restAfterSec: 0,
		side: 'both',
		cues: spokenCues.map((cue) => cue.text).filter(Boolean),
		spokenCues
	});
	const steps = [
		toStep(
			{
				sourceId: opening.id,
				title: 'Opening',
				phase: 'arrival',
				durationSec: OPENING_SEC,
				svgId: 'med_posture',
				description: 'Settle into your posture and take the first slow breaths.'
			},
			openingCues
		),
		toStep(
			{
				sourceId: practice.id,
				title: 'Practice',
				phase: 'core',
				durationSec: targetSec - OPENING_SEC - FINAL_MINUTE_SEC,
				svgId: practice.svgId,
				description: practice.description
			},
			practiceCues
		),
		toStep(
			{
				sourceId: closing.id,
				title: 'Final Minute',
				phase: 'closing',
				durationSec: FINAL_MINUTE_SEC,
				svgId: 'med_closing',
				description: 'A last quiet minute before the closing bowl.'
			},
			[{ offsetSec: 0, text: isSilent ? '' : closing.text, bell: true }]
		)
	];
	return assembleSession(
		settings,
		MEDITATION_LABEL[style],
		`${duration} min · ${GUIDANCE_LABEL[guidance]}`,
		steps,
		rng
	);
}

// ───────────────────────── Entry point ─────────────────────────

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

// ───────────────────────── Optional personal rituals ─────────────────────────

const PLANK_RITUAL_SEC: Record<IntensityLevel, number> = { 1: 45, 2: 60, 3: 90, 4: 120 };
const BURPEE_RITUAL_SEC: Record<IntensityLevel, number> = { 1: 30, 2: 45, 3: 60, 4: 75 };
const WALL_SIT_RITUAL_SEC: Record<IntensityLevel, number> = { 1: 45, 2: 60, 3: 90, 4: 120 };

function makeExerciseRitualStep(
	exerciseId: string,
	durationSec: number,
	phase: string,
	side: 'left' | 'right' | 'both' = 'both',
	restAfterSec = 10
): SessionStep | null {
	const ex = EXERCISE_MAP[exerciseId];
	if (!ex) return null;
	return {
		id: `ritual_${exerciseId}_${side}_${durationSec}`,
		sourceId: ex.id,
		title: ex.name,
		subtitle: 'Ritual',
		phase,
		durationSec,
		restAfterSec,
		side,
		svgId: ex.svgId,
		description: ex.description,
		cues: ex.cues,
		breathing: ex.breathing
	};
}

function makeYogaRitualStep(poseId: string, durationSec: number): SessionStep | null {
	const pose = YOGA_POSE_MAP[poseId];
	if (!pose) return null;
	return {
		id: `ritual_${poseId}_${durationSec}`,
		sourceId: pose.id,
		title: pose.name,
		subtitle: pose.sanskrit,
		phase: pose.phase,
		durationSec,
		restAfterSec: 8,
		side: 'both',
		svgId: pose.svgId,
		description: pose.description,
		cues: pose.alignmentCues,
		breathing: pose.breathing,
		propNote: pose.propModification
	};
}

function applyRituals(session: GeneratedSession, settings: ResetSettings): GeneratedSession {
	const rituals = settings.rituals ?? [];
	if (rituals.length === 0) return session;

	const steps: SessionStep[] = session.steps.map((s) => ({
		...s,
		...(s.spokenCues ? { spokenCues: s.spokenCues.map((c) => ({ ...c })) } : {})
	}));
	const has = (r: ResetSettings['rituals'][number]) => rituals.includes(r);

	if (settings.mode === 'workout') {
		const finishers: SessionStep[] = [];
		if (has('plank_finisher')) {
			const s = makeExerciseRitualStep('forearm_plank', PLANK_RITUAL_SEC[settings.intensity], 'core');
			if (s) finishers.push(s);
		}
		if (has('wall_sit_finisher')) {
			const s = makeExerciseRitualStep('wall_sit', WALL_SIT_RITUAL_SEC[settings.intensity], 'main');
			if (s) finishers.push(s);
		}
		if (has('burpee_finisher')) {
			const s = makeExerciseRitualStep('burpee', BURPEE_RITUAL_SEC[settings.intensity], 'main');
			if (s) finishers.push(s);
		}
		if (finishers.length > 0) {
			const firstCooldownIdx = steps.findIndex((s) => s.phase === 'cooldown');
			if (firstCooldownIdx >= 0) {
				steps.splice(firstCooldownIdx, 0, ...finishers);
			} else {
				finishers[finishers.length - 1].restAfterSec = 0;
				steps.push(...finishers);
			}
		}
	} else if (settings.mode === 'yoga') {
		if (has('end_inversion') && !steps.some((s) => s.phase === 'inversion')) {
			const invSteps: SessionStep[] = [];
			if (settings.intensity <= 1) {
				const s = makeYogaRitualStep('viparita_karani', 90);
				if (s) invSteps.push(s);
			} else if (settings.intensity <= 3) {
				const s1 = makeYogaRitualStep('sarvangasana', 90);
				const s2 = makeYogaRitualStep('halasana', 45);
				if (s1) invSteps.push(s1);
				if (s2) invSteps.push(s2);
			} else {
				const s1 = makeYogaRitualStep('sirsasana', 90);
				const s2 = makeYogaRitualStep('sarvangasana', 90);
				if (s1) invSteps.push(s1);
				if (s2) invSteps.push(s2);
			}
			if (invSteps.length > 0) {
				const insertIdx = steps.findIndex((s) => s.phase === 'cooldown' || s.phase === 'savasana');
				if (insertIdx >= 0) steps.splice(insertIdx, 0, ...invSteps);
				else steps.push(...invSteps);
			}
		}
		if (has('long_savasana')) {
			const savasana = [...steps].reverse().find((s) => s.phase === 'savasana');
			if (savasana) {
				savasana.durationSec = Math.max(savasana.durationSec + 120, 240);
			}
		}
	} else if (settings.mode === 'stretch') {
		if (has('deep_pigeon') && !steps.some((s) => s.sourceId === 'pigeon_stretch')) {
			const l = makeExerciseRitualStep('pigeon_stretch', 50, 'cooldown', 'left', 5);
			const r = makeExerciseRitualStep('pigeon_stretch', 50, 'cooldown', 'right', 0);
			if (steps.length > 0) steps[steps.length - 1].restAfterSec = 5;
			if (l) steps.push(l);
			if (r) steps.push(r);
		}
		if (has('spine_decompress') && !steps.some((s) => s.sourceId === 'supine_twist')) {
			const l = makeExerciseRitualStep('supine_twist', 40, 'cooldown', 'left', 5);
			const r = makeExerciseRitualStep('supine_twist', 40, 'cooldown', 'right', 0);
			if (steps.length > 0) steps[steps.length - 1].restAfterSec = 5;
			if (l) steps.push(l);
			if (r) steps.push(r);
		}
	} else if (settings.mode === 'meditation') {
		if (has('three_sighs') && steps[0]) {
			steps[0].spokenCues = [
				{
					offsetSec: 2,
					text: 'Take three slow double-inhales through the nose, and sigh out softly through the mouth.'
				},
				...(steps[0].spokenCues ?? []).map((c) => ({ ...c, offsetSec: Math.min(c.offsetSec + 12, steps[0].durationSec - 6) }))
			];
		}
		if (has('gratitude_close') && steps.length > 0) {
			const last = steps[steps.length - 1];
			last.spokenCues = [
				...(last.spokenCues ?? []),
				{
					offsetSec: 24,
					text: 'Bring to mind one quiet thing you are grateful for today, and let it rest in your chest.'
				}
			];
		}
	}

	const totalDurationSec = steps.reduce((sum, s) => sum + s.durationSec + s.restAfterSec, 0);
	return { ...session, steps, totalDurationSec };
}

/**
 * Generates a session for `settings.mode`.
 *
 * @param recentWeights Source id → 0..1 recency; recent items give way to equivalents.
 * @param seed Fixes the random choices, for tests and reproducible sessions.
 */
export function generateSession(
	settings: ResetSettings,
	recentWeights: Record<string, number> = {},
	seed: number = randomSeed()
): GeneratedSession {
	const rng = createRng(seed);
	let session: GeneratedSession;
	switch (settings.mode) {
		case 'workout':
			session = generateWorkout(settings, recentWeights, rng);
			break;
		case 'stretch':
			session = generateStretch(settings, recentWeights, rng);
			break;
		case 'yoga':
			session = generateYoga(settings, recentWeights, rng);
			break;
		case 'meditation':
			session = generateMeditation(settings, recentWeights, rng);
			break;
	}
	return applyRituals(session, settings);
}
