/** Shared warm ligne claire figures. Mode colors inherit from the surrounding UI. */
export type Pt = [number, number];

export interface FigureSpec {
	head: Pt;
	headR?: number;
	/** Hair bun / back-of-head angle in degrees (0 = right, 180 = left, -90 = up) */
	bunAngle?: number;
	neck?: Pt;
	shoulder: Pt;
	hip: Pt;
	/** Optional mid-spine control point for curved backs (Cobra, Wheel, Cat-Cow, Forward Fold) */
	spineCtrl?: Pt;
	shoulderW?: number;
	hipW?: number;
	frontView?: boolean;
	farLeg?: Pt[];
	nearLeg?: Pt[];
	farArm?: Pt[];
	nearArm?: Pt[];
	propBack?: string;
	propFront?: string;
	floorY?: number | null;
}

const INK = '#222026';
const SKIN = '#f2d2bc';
const SKIN_FAR = '#dfb89f';
const TOP_FILL = 'var(--fig-top, #9ecae1)';
const SHORTS_FILL = 'var(--fig-shorts, #2b6cb0)';
const FAR_INK = '#4e4752';

const r1 = (n: number) => Math.round(n * 10) / 10;

export function capsulePath(a: Pt, b: Pt, ra: number, rb: number): string {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len = Math.hypot(dx, dy);
	if (len < 0.5) {
		return `M ${r1(a[0] - ra)} ${r1(a[1])} A ${r1(ra)} ${r1(ra)} 0 1 0 ${r1(a[0] + ra)} ${r1(a[1])} A ${r1(ra)} ${r1(ra)} 0 1 0 ${r1(a[0] - ra)} ${r1(a[1])} Z`;
	}
	const ux = dx / len;
	const uy = dy / len;
	const nx = -uy;
	const ny = ux;

	const aL: Pt = [a[0] + nx * ra, a[1] + ny * ra];
	const aR: Pt = [a[0] - nx * ra, a[1] - ny * ra];
	const bL: Pt = [b[0] + nx * rb, b[1] + ny * rb];
	const bR: Pt = [b[0] - nx * rb, b[1] - ny * rb];

	const midR = (ra + rb) * 0.53;
	const mX = (a[0] + b[0]) * 0.5;
	const mY = (a[1] + b[1]) * 0.5;
	const mL: Pt = [mX + nx * midR, mY + ny * midR];
	const mR: Pt = [mX - nx * midR, mY - ny * midR];

	return [
		`M ${r1(aL[0])} ${r1(aL[1])}`,
		`Q ${r1(mL[0])} ${r1(mL[1])} ${r1(bL[0])} ${r1(bL[1])}`,
		`A ${r1(rb)} ${r1(rb)} 0 0 0 ${r1(bR[0])} ${r1(bR[1])}`,
		`Q ${r1(mR[0])} ${r1(mR[1])} ${r1(aR[0])} ${r1(aR[1])}`,
		`A ${r1(ra)} ${r1(ra)} 0 0 0 ${r1(aL[0])} ${r1(aL[1])}`,
		'Z'
	].join(' ');
}

export function torsoPath(
	sh: Pt,
	hp: Pt,
	sw = 8.4,
	hw = 6.9,
	ctrl?: Pt,
	frontView = false
): string {
	const mid: Pt = ctrl ?? [(sh[0] + hp[0]) / 2, (sh[1] + hp[1]) / 2];

	const t1x = mid[0] - sh[0];
	const t1y = mid[1] - sh[1];
	const l1 = Math.hypot(t1x, t1y) || 1;
	const n1x = -t1y / l1;
	const n1y = t1x / l1;

	const t2x = hp[0] - mid[0];
	const t2y = hp[1] - mid[1];
	const l2 = Math.hypot(t2x, t2y) || 1;
	const n2x = -t2y / l2;
	const n2y = t2x / l2;

	const nmx = (n1x + n2x) / 2;
	const nmy = (n1y + n2y) / 2;
	const lm = Math.hypot(nmx, nmy) || 1;
	const mx = nmx / lm;
	const my = nmy / lm;

	const waistW = frontView ? Math.min(sw, hw) * 0.76 : Math.min(sw, hw) * 0.82;

	const sL: Pt = [sh[0] + n1x * sw, sh[1] + n1y * sw];
	const sR: Pt = [sh[0] - n1x * sw, sh[1] - n1y * sw];
	const wL: Pt = [mid[0] + mx * waistW, mid[1] + my * waistW];
	const wR: Pt = [mid[0] - mx * waistW, mid[1] - my * waistW];
	const hL: Pt = [hp[0] + n2x * hw, hp[1] + n2y * hw];
	const hR: Pt = [hp[0] - n2x * hw, hp[1] - n2y * hw];

	return [
		`M ${r1(sL[0])} ${r1(sL[1])}`,
		`Q ${r1(wL[0])} ${r1(wL[1])} ${r1(hL[0])} ${r1(hL[1])}`,
		`A ${r1(hw)} ${r1(hw)} 0 0 0 ${r1(hR[0])} ${r1(hR[1])}`,
		`Q ${r1(wR[0])} ${r1(wR[1])} ${r1(sR[0])} ${r1(sR[1])}`,
		`A ${r1(sw)} ${r1(sw)} 0 0 0 ${r1(sL[0])} ${r1(sL[1])}`,
		'Z'
	].join(' ');
}

function quadPt(a: Pt, ctrl: Pt, b: Pt, t: number): Pt {
	const mt = 1 - t;
	return [
		mt * mt * a[0] + 2 * mt * t * ctrl[0] + t * t * b[0],
		mt * mt * a[1] + 2 * mt * t * ctrl[1] + t * t * b[1]
	];
}

function chainPaths(pts: Pt[], radii: number[]): string[] {
	const paths: string[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const ra = radii[i] ?? radii[radii.length - 1];
		const rb = radii[i + 1] ?? radii[radii.length - 1];
		paths.push(capsulePath(pts[i], pts[i + 1], ra, rb));
	}
	return paths;
}

/**
 * Renders a seamless *ligne claire* outlined limb chain:
 * Pass 1 draws thick ink stroke around all segments;
 * Pass 2 fills interior with clean skin tone so internal elbow/knee seams vanish
 * while the outer ink contour remains razor-sharp!
 */
function renderOutlinedChain(
	pts: Pt[],
	radii: number[],
	fill: string,
	stroke: string,
	strokeW = 3.5
): string {
	if (pts.length < 2) return '';
	const paths = chainPaths(pts, radii);
	return [
		`<g fill="none" stroke="${stroke}" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round">${paths.map((d) => `<path d="${d}"/>`).join('')}</g>`,
		`<g fill="${fill}">${paths.map((d) => `<path d="${d}"/>`).join('')}</g>`
	].join('');
}

const LEG_RADII = [6.4, 4.4, 2.7, 2.1];
const ARM_RADII = [4.4, 3.3, 2.4, 1.9];

/**
 * Renders a crisp *ligne claire* anatomical figure (Iyengar Yoga Berlin style)
 * in a 200×160 canvas.
 */
export function figure(spec: FigureSpec): string {
	const floorY = spec.floorY === undefined ? 142 : spec.floorY;
	const headR = spec.headR ?? 8.4;
	const sw = spec.shoulderW ?? (spec.frontView ? 11.4 : 8.0);
	const hw = spec.hipW ?? (spec.frontView ? 9.6 : 6.9);

	const out: string[] = [];

	// 1. Subtle ground/mat line
	if (floorY !== null) {
		out.push(
			`<rect x="16" y="${floorY}" width="168" height="4" rx="2" fill="var(--fig-mat, #e7dfd5)" stroke="${INK}" stroke-opacity="0.16"/>`
		);
	}

	// 2. Back props (wall, bolster, block, bench, bar)
	if (spec.propBack) out.push(spec.propBack);

	// 3. Far-side limbs
	if (spec.farLeg) out.push(renderOutlinedChain(spec.farLeg, LEG_RADII, SKIN_FAR, FAR_INK));
	if (spec.farArm) out.push(renderOutlinedChain(spec.farArm, ARM_RADII, SKIN_FAR, FAR_INK));

	// 4. Neck (skin fill + ink outline)
	const neckStart: Pt = spec.neck ?? [
		spec.shoulder[0] + (spec.head[0] - spec.shoulder[0]) * 0.22,
		spec.shoulder[1] + (spec.head[1] - spec.shoulder[1]) * 0.22
	];
	const neckD = capsulePath(neckStart, spec.head, 3.4, 3.0);
	out.push(`<path d="${neckD}" fill="${SKIN}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>`);

	// 5. Torso in two-piece athletic garment
	const ctrl = spec.spineCtrl ?? [
		(spec.shoulder[0] + spec.hip[0]) / 2,
		(spec.shoulder[1] + spec.hip[1]) / 2
	];
	const waistPt = quadPt(spec.shoulder, ctrl, spec.hip, 0.62);
	const fullTorsoD = torsoPath(spec.shoulder, spec.hip, sw, hw, spec.spineCtrl, spec.frontView);
	const shortsD = capsulePath(waistPt, spec.hip, hw * 0.92, hw * 1.04);

	// Full torso top
	out.push(
		`<path d="${fullTorsoD}" fill="${TOP_FILL}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>`
	);
	// Shorts/pelvis anchor
	out.push(
		`<path d="${shortsD}" fill="${SHORTS_FILL}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>`
	);

	// 6. Head
	const hx = r1(spec.head[0]);
	const hy = r1(spec.head[1]);
	out.push(
		`<circle cx="${hx}" cy="${hy}" r="${r1(headR)}" fill="${SKIN}" stroke="${INK}" stroke-width="1.75"/>`
	);

	// Hair cap positioned on the back/top of the head (defaults to opposite shoulder->head or bunAngle)
	const hairDeg =
		spec.bunAngle !== undefined
			? spec.bunAngle
			: spec.frontView
				? -90
				: (Math.atan2(spec.shoulder[1] - spec.head[1], spec.shoulder[0] - spec.head[0]) * 180) /
						Math.PI -
					140;
	const a1 = ((hairDeg - 78) * Math.PI) / 180;
	const a2 = ((hairDeg + 78) * Math.PI) / 180;
	const hr = headR + 0.35;
	const p1x = r1(spec.head[0] + Math.cos(a1) * hr);
	const p1y = r1(spec.head[1] + Math.sin(a1) * hr);
	const p2x = r1(spec.head[0] + Math.cos(a2) * hr);
	const p2y = r1(spec.head[1] + Math.sin(a2) * hr);
	const midRad = (hairDeg * Math.PI) / 180;
	// Subtle inward hairline curve so the entire back crown of the head fills cleanly with hair
	const cx = r1(spec.head[0] - Math.cos(midRad) * (hr * 0.12));
	const cy = r1(spec.head[1] - Math.sin(midRad) * (hr * 0.12));
	out.push(
		`<path d="M ${p1x} ${p1y} A ${r1(hr)} ${r1(hr)} 0 0 1 ${p2x} ${p2y} Q ${cx} ${cy} ${p1x} ${p1y} Z" fill="#2a211f"/>`
	);
	if (spec.bunAngle !== undefined) {
		const bx = r1(spec.head[0] + Math.cos(midRad) * (headR + 2.0));
		const by = r1(spec.head[1] + Math.sin(midRad) * (headR + 2.0));
		out.push(`<circle cx="${bx}" cy="${by}" r="3.2" fill="#2a211f"/>`);
	}

	// 7. Near-side limbs
	if (spec.nearLeg) out.push(renderOutlinedChain(spec.nearLeg, LEG_RADII, SKIN, INK));
	if (spec.nearArm) out.push(renderOutlinedChain(spec.nearArm, ARM_RADII, SKIN, INK));

	// 8. Front props / motion cues
	if (spec.propFront) out.push(spec.propFront);

	return out.join('');
}

function badge(y: number, label: string) {
	const w = Math.max(20, Math.round(label.length * 5.8 + 10));
	const cx = w / 2;
	return `<g transform="translate(5 ${y})"><rect width="${w}" height="15" rx="7.5" fill="#f8dfce"/><text x="${cx}" y="11" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" font-weight="600" fill="${INK}">${label}</text></g>`;
}

/**
 * Composes TWO figures stacked vertically in a single 200×220 viewBox
 * with generous framing (scale 0.78) so dynamic movements read clearly at a glance.
 */
export function stacked(topInner: string, bottomInner: string, label1 = '1', label2 = '2'): string {
	return [
		`<g transform="translate(22, -4) scale(0.78)">${topInner}</g>`,
		badge(5, label1),
		`<line x1="12" y1="110" x2="88" y2="110" stroke="${INK}" stroke-width="0.75" opacity="0.18"/>`,
		`<path d="M100 104.5V115.5M96 111.5L100 115.5L104 111.5" fill="none" stroke="var(--accent, #e0633c)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`,
		`<line x1="112" y1="110" x2="188" y2="110" stroke="${INK}" stroke-width="0.75" opacity="0.18"/>`,
		`<g transform="translate(22, 110) scale(0.78)">${bottomInner}</g>`,
		badge(119, label2)
	].join('');
}

export const PROPS = {
	block: (x: number, y: number, w = 16, h = 24) =>
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="#d9b38c" stroke="${INK}" stroke-width="1.75"/>`,
	bolster: (x: number, y: number, w = 44, h = 16) =>
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#dce7e1" stroke="${INK}" stroke-width="1.75"/>`,
	wall: (x: number, y1 = 10, y2 = 142) =>
		`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${INK}" stroke-width="2.2" opacity="0.32"/>`,
	strap: (x1: number, y1: number, x2: number, y2: number) =>
		`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.75" stroke-dasharray="3 2" opacity="0.85"/>`,
	bar: (x1 = 44, x2 = 156, y = 14) =>
		`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><line x1="${x1 + 6}" y1="${y - 6}" x2="${x1 + 6}" y2="${y + 4}" stroke="${INK}" stroke-width="1.75"/><line x1="${x2 - 6}" y1="${y - 6}" x2="${x2 - 6}" y2="${y + 4}" stroke="${INK}" stroke-width="1.75"/>`,
	bench: (x: number, y: number, w = 56) =>
		`<rect x="${x}" y="${y}" width="${w}" height="6" fill="#dce7e1" stroke="${INK}" stroke-width="1.75"/><line x1="${x + 8}" y1="${y + 6}" x2="${x + 8}" y2="142" stroke="${INK}" stroke-width="1.8"/><line x1="${x + w - 8}" y1="${y + 6}" x2="${x + w - 8}" y2="142" stroke="${INK}" stroke-width="1.8"/>`,
	dumbbell: (x: number, y: number, angle = 0) =>
		`<g transform="translate(${x} ${y}) rotate(${angle})"><line x1="-8" y1="0" x2="8" y2="0" stroke="${INK}" stroke-width="2.4"/><rect x="-11" y="-5" width="4" height="10" rx="1" fill="#3b4252"/><rect x="7" y="-5" width="4" height="10" rx="1" fill="#3b4252"/></g>`,
	kettlebell: (x: number, y: number) =>
		`<g transform="translate(${x} ${y})"><path d="M-4 -4A4 4 0 0 1 4 -4" fill="none" stroke="${INK}" stroke-width="1.9"/><circle cx="0" cy="3" r="6" fill="#3b4252"/></g>`,
	barbell: (x1: number, y1: number, x2: number, y2: number) =>
		`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="2.4"/><circle cx="${x1}" cy="${y1}" r="7.5" fill="#3b4252" stroke="${INK}" stroke-width="1.8"/><circle cx="${x2}" cy="${y2}" r="7.5" fill="#3b4252" stroke="${INK}" stroke-width="1.8"/>`,
	band: (d: string) =>
		`<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.75" stroke-dasharray="4 2" opacity="0.75"/>`,
	arrow: (d: string, bold = false) =>
		bold ? `<path d="${d}" fill="none" stroke="var(--accent, #c94d29)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>` :
		`<path d="${d}" fill="none" stroke="var(--accent, #e0633c)" stroke-width="1.75" stroke-dasharray="3 2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>`
};
