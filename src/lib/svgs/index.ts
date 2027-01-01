import { EXERCISE_SVGS_A } from './exercises-a';
import { EXERCISE_SVGS_B } from './exercises-b';
import { YOGA_SVGS_A } from './yoga-a';
import { YOGA_SVGS_B } from './yoga-b';
import { MEDITATION_SVGS } from './meditation';

export const EXERCISE_SVGS: Record<string, string> = {
	...EXERCISE_SVGS_A,
	...EXERCISE_SVGS_B
};

export const YOGA_SVGS: Record<string, string> = {
	...YOGA_SVGS_A,
	...YOGA_SVGS_B
};

export { MEDITATION_SVGS };
export { EQUIPMENT_SVGS } from './equipment';

const FALLBACK_SVG =
	'<circle cx="100" cy="80" r="32" fill="none" stroke="currentColor" stroke-width="2" /><circle cx="100" cy="80" r="4" fill="currentColor" />';

export function getStepIllustration(svgId: string): { markup: string; viewBox: string } {
	if (MEDITATION_SVGS[svgId]) {
		return { markup: MEDITATION_SVGS[svgId], viewBox: '0 0 200 200' };
	}
	const markup = YOGA_SVGS[svgId] ?? EXERCISE_SVGS[svgId];
	if (markup) {
		const isStacked =
			markup.includes('translate(22, 110)') ||
			markup.includes('translate(26, 112)') ||
			markup.includes('translate(36, 114)');
		return { markup, viewBox: isStacked ? '0 0 200 220' : '0 0 200 160' };
	}
	return { markup: FALLBACK_SVG, viewBox: '0 0 200 160' };
}
