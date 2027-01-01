import { figure, stacked, PROPS as P, type FigureSpec, type Pt } from './anatomy';

type Chain = [number, number, number, number, number, number] | [number, number, number, number];
type Body = [number, number, number, number, number, number];

// Coordinates run from head to pelvis, then outward from each joint.
function pose(
	[x, y, s, t, h, k]: Body,
	leg: Chain,
	arm: Chain,
	rear?: Chain,
	reach?: Chain,
	options: Partial<FigureSpec> = {},
) {
	function limb(a: number, b: number, c: Chain, offset: number): Pt[] {
		const points: Pt[] = [
			[a, b],
			[c[0], c[1]],
			[c[2], c[3]],
		];
		if (c.length === 6) points.push([c[4], c[5]]);
		return points.map(([u, v]): Pt => [u + offset, v]);
	}
	const front = options.frontView;
	return figure({
		head: [x, y],
		shoulder: [s, t],
		hip: [h, k],
		nearLeg: limb(h + (front ? 5 : 0), k, leg, 0),
		farLeg: limb(h - (front ? 5 : 0), k, rear ?? leg, rear ? 0 : -6),
		nearArm: limb(s + (front ? 9 : 0), t, arm, 0),
		farArm: limb(s - (front ? 9 : 0), t, reach ?? arm, reach ? 0 : -6),
		...options,
	});
}
const front = { frontView: true };
const upright: Body = [100, 22, 100, 38, 100, 80];
const foot: Chain = [101, 110, 100, 138, 111, 140];
const rest: Chain = [103, 61, 105, 81, 106, 86];
const guard: Chain = [115, 58, 123, 39];
const stand = pose(upright, foot, rest);
const wide: Chain = [113, 110, 118, 138, 128, 140];
const left: Chain = [87, 110, 82, 138, 72, 140];
const open: Chain = [117, 60, 120, 81];
const closed: Chain = [83, 60, 80, 81];
const ready = pose(upright, wide, open, left, closed, front);
const squat: Body = [118, 54, 110, 69, 88, 105];
const bent: Chain = [118, 111, 109, 138, 121, 140];
const crouch = pose(squat, bent, [132, 76, 151, 68]);
const jump = pose(
	[100, 28, 100, 44, 100, 85],
	[104, 113, 124, 126, 132, 129],
	[128, 31, 143, 15],
	[95, 112, 76, 126, 68, 129],
	[72, 31, 57, 15],
	front,
);
function split(raised = false) {
	const options = { propBack: raised ? P.bench(33, 113, 39) : '' };
	return stacked(
		pose(
			[101, 28, 101, 44, 99, 86],
			[116, 111, 125, 138, 136, 140],
			[117, 61, 124, 42],
			raised ? [76, 105, 57, 110, 47, 111] : [83, 112, 65, 132, 73, 140],
			undefined,
			options,
		),
		pose(
			[110, 49, 106, 65, 98, 106],
			[128, 110, 125, 138, 136, 140],
			[124, 80, 130, 60],
			raised ? [83, 132, 62, 111, 51, 111] : [88, 135, 60, 131, 68, 140],
			undefined,
			options,
		),
	);
}
const lying: Body = [40, 133, 56, 133, 98, 134];
const along: Chain = [78, 138, 99, 139, 105, 140];
const flat: Chain = [128, 136, 156, 138, 159, 128];
const knees: Chain = [120, 113, 134, 138, 145, 140];
const table: Chain = [98, 104, 126, 104, 135, 105];
const vertical: Chain = [98, 104, 98, 76, 107, 75];
const sky: Chain = [56, 110, 56, 89, 56, 84];
const back: Chain = [34, 130, 14, 127];
const supine = pose(lying, knees, along);
function bridge(single = false) {
	return stacked(
		pose(lying, knees, along, single ? [126, 124, 153, 115, 162, 112] : undefined),
		pose(
			[40, 133, 56, 133, 94, 115],
			[121, 105, 134, 138, 145, 140],
			along,
			single ? [121, 101, 146, 88, 154, 84] : undefined,
			undefined,
			{ spineCtrl: [75, 125] },
		),
	);
}
const hinge: Body = [139, 76, 123, 73, 81, 82];
const soft: Chain = [102, 105, 100, 138, 111, 140];
const drop: Chain = [121, 96, 119, 117];
const rack: Chain = [121, 54, 112, 37];
const plankBody: Body = [152, 96, 136, 96, 96, 110];
const plankLeg: Chain = [68, 121, 42, 131, 47, 140];
const support: Chain = [136, 118, 136, 139, 144, 140];
const plank = pose(plankBody, plankLeg, support);
const low = pose(
	[152, 116, 136, 116, 95, 123],
	[66, 127, 39, 132, 43, 140],
	[135, 138, 156, 139, 162, 140],
);
const side = (dip = false) =>
	pose(
		[154, 108, 138, 114, 98, dip ? 134 : 123],
		[69, dip ? 136 : 130, 41, 138, 31, 140],
		[139, 91, 140, 70, 140, 65],
		undefined,
		[138, 138, 159, 139, 165, 140],
	);
const curl: Body = [55, 96, 65, 110, 101, 133];
const cradle: Chain = [82, 96, 62, 90];
const hover: Chain = [130, 124, 157, 116, 166, 114];
const hollow = pose([46, 113, 60, 121, 99, 134], hover, [39, 112, 20, 103], undefined, undefined, {
	spineCtrl: [76, 134],
});
function hanging(leg: Chain) {
	const frame = (l: Chain) =>
		pose([100, 41, 100, 56, 100, 98], l, [115, 35, 121, 14], undefined, [85, 35, 79, 14], {
			...front,
			floorY: null,
			propBack: P.bar(),
		});
	return stacked(frame([106, 126, 106, 151, 114, 155]), frame(leg));
}
const step = pose(
	[118, 85, 112, 100, 75, 115],
	[102, 128, 91, 138, 102, 140],
	[124, 119, 135, 139, 142, 140],
	[49, 125, 24, 132, 30, 140],
);
const box = { propBack: P.bench(46, 112, 52) };
const rowBase = { propBack: P.bench(40, 120, 89) + P.block(145, 115, 21, 26) };
const db = P.dumbbell;
const weights = (y: number) => db(96, y) + db(122, y);
const two = stacked;
const folded: Chain = [89, 108, 66, 91, 61, 83];
const lift: Chain = [130, 78, 130, 106, 141, 108];
const guardLow: Chain = [125, 78, 136, 60];
const skate = pose(
	[137, 54, 126, 66, 103, 101],
	[128, 116, 116, 138, 127, 140],
	[111, 84, 130, 94],
	[78, 119, 54, 105, 45, 109],
	[105, 55, 85, 47],
);
const quadruped: Body = [144, 96, 128, 96, 88, 107];
const kneel: Chain = [86, 137, 58, 139, 47, 140];
const shortSupport: Chain = [128, 118, 128, 139, 137, 140];
const allFours = pose(quadruped, kneel, shortSupport);
function raise(other?: Chain) {
	return pose(
		[104, 11, 104, 27, 104, 69],
		[105, 99, 104, 126, 111, 140],
		[107, 50, 109, 70],
		other && [93, 97, 70, 80, 65, 72],
		undefined,
		{ propFront: P.arrow('M85 136V114M80 120L85 114L90 120') },
	);
}
function row(up: boolean) {
	return pose(
		[152, 91, 136, 91, 96, 107],
		plankLeg,
		up ? [114, 82, 112, 103] : [142, 113, 146, 136],
		undefined,
		[125, 112, 120, 136],
		{ propFront: db(120, 136) + (up ? db(112, 103) : db(146, 136)) },
	);
}
function press(out: boolean) {
	const x = out ? 142 : 105;
	return pose(
		upright,
		wide,
		out ? [127, 50, x, 42] : [123, 55, x, 47],
		left,
		out ? [112, 48, x, 42] : [79, 58, x, 47],
		{ ...front, head: [104,22], bunAngle: -130, shoulderW: 9,
			propFront: P.arrow('M120 32Q138 23 155 32l-7 -10M155 32l-12 2', true), propBack: P.wall(23) + P.band('M23 46L' + x + ' ' + (out ? 42 : 47)) },
	);
}
function twist(d: number) {
	return pose(
		[100, 75, 100, 91, 100, 133],
		[122, 114, 146, 128, 154, 124],
		[109 + 14 * d, 109, 100 + 34 * d, 119],
		[78, 114, 54, 128, 46, 124],
		[91 + 18 * d, 104, 100 + 34 * d, 119],
		front,
	);
}

export const EXERCISE_SVGS_B: Record<string, string> = {
	toe_reach_crunch: stacked(
		pose([49,125,66,125,108,126], [108,96,108,66,98,65], [74,105,82,87,86,81],
			undefined, undefined, { floorY: 134, bunAngle: 175 }),
		pose([68,88,75,103,108,126], [108,96,108,66,98,65], [85,86,95,70,99,65],
			undefined, undefined, { floorY: 134, bunAngle: -155, spineCtrl: [83,122] }),
	),
	tuck_in_crunch: stacked(
		pose([52,105,66,114,106,126], [137,119,167,112,176,109], [46,104,28,95,21,92],
			undefined, undefined, { floorY: 134, bunAngle: 175 }),
		pose([75,81,79,97,106,126], [104,95,133,107,142,109], [98,89,117,99,121,104],
			undefined, undefined, { floorY: 134, bunAngle: -140, spineCtrl: [81,120] }),
	),
	oblique_crunch: stacked(
		pose([46,124,63,125,105,126], [134,117,159,130,169,130], [58,105,40,119,39,125],
			[128,109,153,123,163,124], [85,128,104,130,111,130], { floorY: 134, bunAngle: 174 }),
		pose([63,91,72,105,105,126], [134,117,159,130,169,130], [88,88,66,83,59,86],
			[128,109,153,123,163,124], [85,123,104,130,111,130], {
				floorY: 134, bunAngle: -158, spineCtrl: [80,122],
				propFront: P.arrow('M39 97 Q51 53 95 74 M85 75 L95 74 L91 65'),
			}),
	),
	sitting_crunch: stacked(
		pose([44,94,59,103,94,126], [124,118,154,110,163,106], [42,115,31,130,23,131],
			undefined, undefined, { floorY: 134, bunAngle: -140 }),
		pose([91,70,85,86,94,126], [112,101,140,114,149,116], [70,108,62,130,54,131],
			undefined, undefined, { floorY: 134, bunAngle: -118, spineCtrl: [80,110] }),
	),
	jackknife: stacked(
		pose([50,125,67,125,109,126], [140,124,170,122,179,120], [46,129,27,130,20,131],
			undefined, undefined, { floorY: 134, bunAngle: 173 }),
		pose([69,77,78,91,101,126], [115,98,129,70,124,62], [98,79,117,67,124,62],
			undefined, undefined, { floorY: 134, bunAngle: -140 }),
	),
	starfish_crunch: stacked(
		pose([100,30,100,46,100,84], [128,106,151,128,160,132], [129,32,148,19,155,15],
			[72,106,49,128,40,132], [71,32,52,19,45,15], { ...front, floorY: null, bunAngle: -90 }),
		pose([94,43,103,56,100,88], [128,109,151,128,160,132], [90,58,72,40,68,28],
			[83,61,71,34,68,28], [70,38,51,24,44,20], { ...front, floorY: null, bunAngle: -65 }),
	),
	split_squat: split(),
	bulgarian_split_squat: split(true),
	pistol_box_squat: two(
		pose(upright, foot, [122, 40, 143, 41], [123, 99, 149, 110, 158, 109], undefined, box),
		pose(squat, bent, [132, 70, 153, 70], [118, 98, 146, 95, 155, 91], undefined, box),
	),
	lateral_lunge: two(
		ready,
		pose(
			[123, 48, 120, 64, 109, 104],
			[139, 112, 137, 138, 148, 140],
			[143, 75, 123, 77],
			[79, 121, 56, 138, 46, 140],
			[100, 82, 121, 77],
			{ ...front, bunAngle: -125, propFront: P.arrow('M69 44Q85 54 85 79l-8 -10M85 79l7 -10', true) },
		),
	),
	curtsy_lunge: two(
		ready,
		pose(
			[110, 46, 108, 62, 104, 104],
			[125, 112, 116, 138, 127, 140],
			[135, 77, 113, 80],
			[111, 130, 143, 128, 151, 135],
			[82, 78, 103, 80],
			{ ...front, bunAngle: -125, propFront: P.arrow('M65 110Q74 139 105 134l-10 -6M105 134l-8 9', true) },
		),
	),
	banded_lateral_walk: two(
		...(([12, 39] as const).map((d) =>
			pose(
				[106, 34, 103, 50, 100, 92],
				[106 + d / 2, 115, 100 + d, 138, 110 + d, 140],
				[128, 63, 110, 72],
				[84, 115, 86, 138, 76, 140],
				[72, 63, 90, 72],
				{
					...front,
					propFront:
						P.band(`M80 110 Q100 115 ${110+d/2} 110 v-6 Q100 109 80 104Z`) + P.arrow('M134 100Q155 93 173 104l-7 -11M173 104l-12 2', true),
				},
			),
		) as [string, string]),
	),
	glute_bridge: bridge(false),
	single_leg_glute_bridge: bridge(true),
	single_leg_deadlift: two(stand, pose(hinge, soft, drop, [51, 84, 23, 86, 15, 87])),
	band_good_morning: two(
		pose(upright, foot, rack, undefined, undefined, { propFront: P.band('M95 139L90 34L107 139') }),
		pose(hinge, soft, [126, 96, 134, 77], undefined, undefined, {
			propFront: P.band('M96 139L115 65L107 139'),
		}),
	),
	dumbbell_romanian_deadlift: two(
		pose(upright, foot, [113, 60, 122, 80], undefined, [97, 60, 96, 80], { propFront: weights(80) }),
		pose(hinge, soft, drop, undefined, [111, 95, 104, 115], { propFront: db(119, 117) + db(104, 115) }),
	),
	barbell_deadlift: two(
		pose([131, 79, 117, 89, 80, 107], bent, [118, 111, 117, 134], undefined, undefined, {
			propFront: P.barbell(85, 134, 145, 134),
		}),
		pose(upright, foot, rest, undefined, undefined, { propFront: P.barbell(74, 81, 134, 81) }),
	),
	calf_raise: two(stand, raise()),
	single_leg_calf_raise: two(pose(upright, foot, rest, folded), raise(folded)),
	squat_jump: two(crouch, jump),
	jumping_jacks: two(
		ready,
		pose(
			[100, 31, 100, 47, 100, 89],
			[121, 114, 135, 138, 145, 140],
			[129, 34, 140, 15],
			[79, 114, 65, 138, 55, 140],
			[71, 34, 60, 15],
			front,
		),
	),
	high_knees: two(
		pose(upright, foot, guard, lift, [82, 53, 66, 40]),
		pose(upright, lift, [82, 53, 66, 40], foot, guard),
	),
	shadow_boxing: two(
		pose(upright, wide, guard, left, [82, 53, 98, 38]),
		pose([107, 27, 105, 43, 98, 84], wide, [128, 43, 149, 41, 155, 41], left, [89, 60, 109, 47]),
	),
	rowing_machine: two(
		pose(
			[118, 60, 109, 73, 94, 113],
			[123, 101, 139, 126, 145, 117],
			[130, 82, 149, 91],
			undefined,
			undefined,
			{ propBack: rowBase.propBack + P.strap(149, 91, 158, 116) },
		),
		pose(
			[49, 60, 57, 74, 72, 113],
			[102, 114, 130, 125, 141, 120],
			[50, 96, 71, 95],
			undefined,
			undefined,
			{ propBack: rowBase.propBack + P.strap(71, 95, 158, 116) },
		),
	),
	skater_hop: two(skate, '<g transform="translate(200 0) scale(-1 1)">' + skate + '</g>'),
	jump_lunge: two(
		pose(
			[110, 49, 106, 65, 98, 106],
			[128, 110, 125, 138, 136, 140],
			guardLow,
			[88, 135, 60, 131, 68, 140],
		),
		pose(
			[100, 21, 100, 37, 100, 79],
			[78, 100, 55, 115, 61, 124],
			[80, 49, 65, 35],
			[123, 98, 130, 125, 140, 128],
			guard,
		),
	),
	mountain_climber: two(plank, pose(plankBody, [120, 128, 92, 134, 99, 140], support, plankLeg)),
	bear_crawl: two(
		allFours,
		pose(
			[143, 97, 127, 97, 85, 97],
			[103, 122, 77, 133, 83, 140],
			[143, 114, 155, 138, 161, 140],
			[77, 126, 50, 132, 56, 140],
			[118, 118, 108, 138, 115, 140],
		),
	),
	burpee: two(plank, jump),
	step_back_burpee: two(step, plank),
	kettlebell_swing: two(
		pose(hinge, soft, [108, 91, 91, 104], undefined, undefined, { propFront: P.kettlebell(90, 111) }),
		pose(upright, foot, [123, 40, 144, 42], undefined, undefined, {
			propFront: P.kettlebell(144, 49) + P.arrow('M155 91Q164 72 157 54l-2 6'),
		}),
	),
	dumbbell_thruster: two(
		pose(squat, bent, [131, 81, 124, 61], undefined, [96, 86, 95, 65], {
			propFront: db(124, 61) + db(95, 65),
		}),
		pose(upright, wide, [128, 26, 133, 8], left, [72, 26, 67, 8], {
			...front,
			propFront: db(133, 8) + db(67, 8),
		}),
	),
	renegade_row: two(row(false), row(true)),
	forearm_plank: low,
	hollow_hold: hollow,
	shoulder_tap_plank: two(plank, pose(plankBody, plankLeg, [118, 113, 139, 91], undefined, support, {
		propFront: '<path d="M118 113L139 91" stroke="white" stroke-width="9" stroke-linecap="round"/>' +
			'<path d="M118 113L139 91" stroke="#111111" stroke-width="6" stroke-linecap="round"/>' +
			P.arrow('M151 126Q162 109 145 104M150 111L145 104L153 102'),
	})),
	plank_up_down: two(low, plank),
	side_plank: side(),
	side_plank_dip: two(side(), side(true)),
	dead_bug: two(pose(lying, table, sky), pose(lying, hover, sky, table, back)),
	bird_dog: two(
		allFours,
		pose(quadruped, [56, 109, 28, 109, 19, 109], shortSupport, kneel, [151, 96, 172, 96, 178, 96]),
	),
	pallof_press: two(press(false), press(true)),
	crunch: two(
		supine,
		pose(curl, [122, 113, 134, 138, 145, 140], cradle, undefined, undefined, { spineCtrl: [76, 132] }),
	),
	v_up: two(
		hollow,
		pose([67, 86, 77, 99, 102, 133], [122, 110, 140, 88, 148, 85], [99, 94, 120, 89, 126, 88]),
	),
	bicycle_crunch: two(
		pose(curl, [88, 106, 115, 98, 123, 96], cradle, hover, [85, 120, 68, 106]),
		pose(curl, hover, [85, 120, 68, 106], [88, 106, 115, 98, 123, 96], cradle),
	),
	russian_twist: two(twist(-1), twist(1)),
	reverse_crunch: two(
		pose(lying, table, along),
		pose([40, 133, 56, 133, 93, 115], [67, 100, 87, 80, 95, 76], along, undefined, undefined, {
			spineCtrl: [82, 134],
		}),
	),
	leg_raise: two(pose(lying, flat, along), pose(lying, vertical, along)),
	flutter_kick: two(pose(lying, hover, along, flat), pose(lying, flat, along, hover)),
	hanging_knee_raise: hanging([131, 84, 136, 112, 145, 115]),
	hanging_leg_raise: hanging([135, 98, 163, 98, 172, 96]),
	child_pose: pose(
		[128, 133, 114, 124, 74, 127],
		[103, 137, 75, 138, 64, 140],
		[134, 136, 155, 139, 162, 140],
		undefined,
		undefined,
		{ spineCtrl: [94, 111] },
	),
	cobra_stretch: pose(
		[132, 80, 128, 96, 101, 134],
		[71, 137, 43, 138, 32, 140],
		[125, 118, 128, 139, 136, 140],
		undefined,
		undefined,
		{ spineCtrl: [124, 128] },
	),
	supine_twist: pose(
		[35, 132, 51, 132, 93, 134],
		[76, 109, 102, 98, 112, 98],
		[42, 111, 34, 91],
		flat,
		[73, 137, 94, 139],
	),
	standing_forward_fold: pose(
		[117, 133, 117, 117, 94, 81],
		foot,
		[139, 122, 127, 139, 120, 140],
		undefined,
		undefined,
		{ spineCtrl: [117, 91] },
	),
	neck_side_stretch: stacked(ready, pose([111,26,100,38,100,80], wide, [134,30,117,16,108,16], left, closed,
		{ ...front, bunAngle:-54, propFront:P.arrow('M81 13Q94 5 104 10l-6 -1M104 10l-4 -6',true) })),
	doorway_pec_stretch: pose([121,25,114,40,98,80], [123,105,128,138,139,140], [91,42,91,20,91,14],
		[79,107,68,138,79,140], [134,51,140,72], {propBack:P.block(83,9,7,133), propFront:P.arrow('M128 34q17 1 26 14l-10 -3M154 48l-1 -10',true)}),
	lat_side_stretch: pose([78,31,86,46,100,83], wide, [95,22,74,14,66,15], left, [68,65,67,86],
		{...front,spineCtrl:[102,59],bunAngle:-122,propFront:P.arrow('M127 51Q130 21 106 13l6 9M106 13l11 -2',true)}),
	wrist_forearm_stretch: pose([88,22,86,38,86,80], [94,110,99,138,110,140], [109,39,131,39,132,50],
		[76,109,71,138,81,140], [105,56,127,51,133,48], {propFront:P.arrow('M142 31q12 14 -1 28l1 -10M141 59l10 -2',true)}),
	seated_hamstring_stretch: pose([121,101,105,104,75,133], [106,136,137,138,139,127], [125,112,139,128],
		[103,130,133,131,135,121], [124,101,135,120], {spineCtrl:[85,111],bunAngle:-66}),
	butterfly_groin_stretch: pose([100,71,100,87,100,128], [135,123,108,138,101,135], [121,109,105,132],
		[65,123,92,138,99,135], [79,109,95,132], {...front,propFront:P.arrow('M53 92v22l-6 -8M53 114l6 -8M147 92v22l-6 -8M147 114l6 -8',true)}),
	lizard_hip_stretch: pose([146,91,131,94,92,112], [124,109,127,138,139,140], [145,115,147,139,156,140],
		[63,125,34,134,26,140], [133,117,134,138,143,140], {bunAngle:-75}),
	seated_glute_twist: pose([77,74,83,90,89,133], [108,105,123,137,133,140], [103,101,119,115],
		[119,134,148,138,155,132], [66,112,61,138,52,140], {bunAngle:-47,propFront:P.arrow('M113 76Q140 65 105 56l8 -4M105 56l6 7',true)}),
	lying_quad_stretch: pose([47,120,63,126,104,131], [134,125,113,101,104,99], [87,115,109,102],
		[134,136,164,138,174,139], [43,138,39,119], {bunAngle:208}),
	thread_needle_stretch: stacked(allFours, pose([139,131,123,130,88,107], kneel, [107,137,86,139,79,139],
		[91,135,63,136,53,136], [146,135,168,138,176,139], {bunAngle:-62,propFront:P.arrow('M114 116Q92 130 70 119l10 -2M70 119l6 9',true)})),
	calf_stretch: pose(
		[133, 37, 125, 51, 103, 87],
		[130, 109, 126, 138, 137, 140],
		[147, 55, 168, 52, 168, 45],
		[82, 110, 68, 138, 80, 140],
		[146, 62, 168, 60],
		{ propBack: P.wall(170) },
	),
	kneeling_hip_flexor_stretch: pose(
		[102, 51, 102, 67, 100, 109],
		[130, 110, 130, 138, 141, 140],
		[115, 86, 102, 105],
		[87, 137, 59, 139, 48, 140],
	),
	standing_quad_stretch: pose(
		upright,
		[94, 110, 73, 91, 66, 84],
		[86, 57, 74, 78, 73, 88],
		foot,
		[122, 40, 143, 41],
	),
	figure_four_stretch: pose(lying, [108, 105, 131, 115, 139, 112], [76, 120, 96, 113, 102, 111], knees),
	pigeon_stretch: pose(
		[116, 76, 112, 92, 99, 132],
		[129, 137, 104, 139, 94, 140],
		[126, 111, 138, 139, 145, 140],
		[69, 136, 41, 138, 31, 140],
	),
	standing_chest_opener: pose(
		upright,
		foot,
		[87, 57, 71, 71],
		[93, 110, 89, 138, 100, 140],
		[81, 52, 71, 71],
	),
	cross_body_shoulder_stretch: pose(
		upright,
		wide,
		[86, 42, 65, 45],
		[87, 110, 82, 138, 72, 140],
		[83, 60, 92, 40],
		front,
	),
	overhead_triceps_stretch: pose(
		upright,
		wide,
		[117, 16, 105, 34],
		left,
		[79, 19, 99, 11, 105, 12],
		front,
	),
};
