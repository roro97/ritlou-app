export type ResetMode = 'workout' | 'stretch' | 'yoga' | 'meditation';

export type DurationMinutes = 2 | 4 | 5 | 10 | 15 | 20 | 25 | 40 | 45 | 60 | 90;

export const MODE_DURATIONS: Record<ResetMode, DurationMinutes[]> = {
	workout: [10, 15, 25, 45, 60],
	stretch: [2, 4, 10, 20],
	yoga: [10, 15, 25, 45, 60],
	meditation: [5, 10, 20, 40]
};

export const DURATION_OPTIONS: DurationMinutes[] = [10, 15, 25, 45, 60];

export type IntensityLevel = 1 | 2 | 3 | 4; // 1=Gentle, 2=Moderate, 3=Hard, 4=All-Out

export type BodyPart = 'shoulders' | 'chest' | 'back' | 'arms' | 'core' | 'glutes' | 'legs';

export type BodyPartWeights = Record<BodyPart, 0 | 1 | 2 | 3>;

export type EquipmentId =
	| 'none'
	| 'mat'
	| 'blocks_belt'
	| 'band'
	| 'dumbbells'
	| 'pullup_bar'
	| 'gym';

export type YogaStyle = 'dynamic' | 'balanced' | 'iyengar' | 'restorative';

export type YogaFocus = 'spine' | 'hips' | 'strength' | 'shoulders' | 'inversions';

export type MeditationStyle = 'breath' | 'body_scan' | 'open_awareness' | 'loving_kindness';

export type GuidanceLevel = 'guided' | 'minimal' | 'silent';

export type RitualId =
	| 'plank_finisher'
	| 'burpee_finisher'
	| 'wall_sit_finisher'
	| 'end_inversion'
	| 'long_savasana'
	| 'deep_pigeon'
	| 'spine_decompress'
	| 'three_sighs'
	| 'gratitude_close';

export interface ResetSettings {
	mode: ResetMode;
	duration: DurationMinutes;
	intensity: IntensityLevel;
	// Workout & Stretch body focus
	bodyParts: BodyPartWeights;
	equipment: EquipmentId[];
	// Yoga-specific
	yogaStyle: YogaStyle;
	yogaFocus: YogaFocus;
	yogaProps: ('mat' | 'blocks' | 'belt' | 'wall' | 'bolster')[];
	// Meditation-specific
	meditationStyle: MeditationStyle;
	guidance: GuidanceLevel;
	voiceEnabled: boolean;
	soundEnabled: boolean;
	ambientEnabled: boolean;
	/** Optional personal rituals (all off by default) */
	rituals: RitualId[];
}

export type ExercisePhase = 'warmup' | 'main' | 'core' | 'cooldown';

export interface Exercise {
	id: string;
	name: string;
	phase: ExercisePhase;
	category: 'push' | 'pull' | 'legs' | 'core' | 'cardio' | 'mobility' | 'full_body';
	bodyParts: Partial<Record<BodyPart, number>>; // 0..1 contribution
	equipment: EquipmentId[]; // empty or ['none'] means bodyweight
	difficulty: 1 | 2 | 3 | 4;
	defaultWorkSec: number;
	defaultRestSec: number;
	defaultReps?: string;
	bilateral?: boolean; // true if left/right sides
	equivalentGroup: string; // exercises in same group are interchangeable variants
	description: string;
	cues: string[];
	breathing: string;
	svgId: string;
}

export interface CuratedWorkout {
	id: string;
	title: string;
	duration: DurationMinutes;
	intensity: IntensityLevel;
	focus: string;
	equipment: EquipmentId[];
	bodyParts: BodyPart[];
	description: string;
	exerciseIds: string[];
	/** Run steps back to back at 30 s each, with no warmup/cooldown or rests. */
	continuous?: boolean;
}

export type YogaPhase =
	| 'centering'
	| 'warmup'
	| 'standing'
	| 'peak_prep'
	| 'peak'
	| 'seated'
	| 'inversion'
	| 'cooldown'
	| 'savasana';

export interface YogaPose {
	id: string;
	name: string;
	sanskrit: string;
	phase: YogaPhase;
	styles: YogaStyle[]; // styles this pose fits well
	focus: YogaFocus[];
	props: ('mat' | 'blocks' | 'belt' | 'wall' | 'bolster')[];
	difficulty: 1 | 2 | 3 | 4;
	holdDynamicSec: number;
	holdIyengarSec: number;
	bilateral?: boolean;
	equivalentGroup: string;
	counterposeIds?: string[];
	description: string;
	alignmentCues: string[];
	propModification: string;
	breathing: string;
	svgId: string;
}

export type MeditationPhase = 'arrival' | 'posture' | 'settling' | 'core' | 'deepening' | 'closing';

export interface MeditationSegment {
	id: string;
	title: string;
	phase: MeditationPhase;
	styles: MeditationStyle[];
	minDurationSec: number;
	maxDurationSec: number;
	equivalentGroup: string;
	description: string;
	/** Spoken lines timed across the segment (offsetRatio 0..1) */
	cues: {
		offsetRatio: number;
		text: string;
		minimalKeep?: boolean; // kept even in 'minimal' guidance mode
	}[];
	svgId: string;
}

export interface SessionStep {
	id: string;
	sourceId: string;
	title: string;
	subtitle?: string; // e.g., Sanskrit name or rep hint
	phase: string;
	durationSec: number;
	restAfterSec: number;
	side?: 'left' | 'right' | 'both';
	svgId: string;
	description: string;
	cues: string[];
	breathing?: string;
	propNote?: string;
	spokenCues?: { offsetSec: number; text: string; bell?: boolean }[];
	isRest?: boolean;
}

export interface GeneratedSession {
	id: string;
	createdAt: string;
	mode: ResetMode;
	title: string;
	subtitle: string;
	totalDurationSec: number;
	settingsSnapshot: ResetSettings;
	steps: SessionStep[];
	curatedWorkoutId?: string;
}

export interface CompletedReset {
	id: string;
	completedAt: string;
	mode: ResetMode;
	title: string;
	durationMin: number;
	actualDurationSec: number;
	stepsCompleted: number;
	totalSteps: number;
	sourceIds: string[]; // used by generator to vary future sessions
	settingsSnapshot: ResetSettings;
}
