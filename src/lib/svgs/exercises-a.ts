import { figure, stacked, PROPS as P, type FigureSpec, type Pt } from './anatomy';

type Detail = Partial<FigureSpec>;
const mirror = (points: Pt[]): Pt[] => points.map(([x, y]) => [200 - x, y]);
const offset = (points: Pt[], dx: number): Pt[] => points.map(([x, y]) => [x + dx, y]);
function side(head: Pt, shoulder: Pt, hip: Pt, legs: Pt[], arms: Pt[], detail: Detail = {}) {
  const nearLeg = [hip, ...legs],
    nearArm = [shoulder, ...arms];
  return figure({
    head,
    shoulder,
    hip,
    nearLeg,
    nearArm,
    farLeg: offset(nearLeg, -5),
    farArm: offset(nearArm, -5),
    ...detail,
  });
}
const relaxed: Pt[] = [
  [111, 38],
  [115, 61],
  [117, 82],
];
const stance: Pt[] = [
  [105, 80],
  [109, 110],
  [112, 138],
  [121, 140],
];
function front(nearArm: Pt[] = relaxed, detail: Detail = {}, nearLeg: Pt[] = stance) {
  return figure({
    frontView: true,
    head: [100, 22],
    shoulder: [100, 38],
    hip: [100, 80],
    nearArm,
    farArm: mirror(nearArm),
    nearLeg,
    farLeg: mirror(nearLeg),
    ...detail,
  });
}
const pair = (x: number, y: number, a = 0) => P.dumbbell(x, y, a) + P.dumbbell(200 - x, y, -a);
const cue = (d: string) => ({ propFront: P.arrow(d) });
const upright = (arms: Pt[], detail: Detail = {}) =>
  side(
    [102, 22],
    [100, 38],
    [100, 80],
    [
      [101, 110],
      [100, 138],
      [111, 140],
    ],
    arms,
    detail,
  );
const wide: Pt[] = [
  [111, 38],
  [134, 38],
  [155, 38],
];
const raised: Pt[] = [
  [111, 38],
  [131, 27],
  [143, 10],
];
const hips: Pt[] = [
  [111, 38],
  [122, 58],
  [109, 74],
];
const jackLeg: Pt[] = [
  [105, 80],
  [117, 108],
  [128, 138],
  [138, 140],
];
const roundBack = (cat: boolean) =>
  side(
    cat ? [135, 109] : [137, 83],
    [124, 95],
    [84, 107],
    [
      [85, 138],
      [57, 138],
      [47, 140],
    ],
    [
      [124, 118],
      [124, 139],
      [134, 140],
    ],
    { spineCtrl: cat ? [99, 73] : [107, 120] },
  );
const thread = (open: boolean) =>
  side(
    open ? [140, 87] : [136, 132],
    open ? [126, 96] : [122, 129],
    [86, 107],
    [
      [87, 138],
      [59, 138],
      [49, 140],
    ],
    open
      ? [
          [132, 74],
          [139, 54],
        ]
      : [
          [101, 138],
          [80, 139],
        ],
    {
      farArm: open
        ? [
            [122, 96],
            [121, 118],
            [121, 139],
            [130, 140],
          ]
        : [
            [122, 129],
            [143, 120],
            [151, 139],
            [160, 140],
          ],
    },
  );
const book = (open: boolean) =>
  side(
    [142, 132],
    [126, 130],
    [85, 133],
    [
      [105, 112],
      [78, 103],
      [69, 105],
    ],
    open
      ? [
          [105, 120],
          [85, 111],
        ]
      : [
          [148, 124],
          [169, 125],
        ],
    {
      farArm: [
        [126, 132],
        [148, 137],
        [169, 139],
      ],
      farLeg: [
        [85, 133],
        [99, 108],
        [72, 99],
        [63, 101],
      ],
      ...(open ? cue('M170 112 Q132 51 85 99 l8 -2 M85 99 l2 -8') : {}),
    },
  );
const stretch = (turn: boolean) =>
  side(
    turn ? [140, 83] : [143, 102],
    [128, 96],
    [89, 112],
    [
      [119, 110],
      [126, 138],
      [137, 140],
    ],
    turn
      ? [
          [131, 73],
          [135, 52],
        ]
      : [
          [141, 115],
          [144, 139],
          [153, 140],
        ],
    {
      farArm: [
        [126, 96],
        [119, 118],
        [114, 139],
        [123, 140],
      ],
      farLeg: [
        [89, 112],
        [60, 122],
        [34, 132],
        [41, 140],
      ],
    },
  );

// Support heights stay fixed throughout each repetition.
function push(low: boolean, kind = 'standard') {
  const hands = kind === 'incline' ? 106 : 139,
    feet = kind === 'decline' ? 106 : 140;
  const knee = kind === 'knee',
    x = knee ? 119 : 139;
  const y = hands - (low ? 15 : 44),
    sy = feet - 9;
  const hip: Pt = [x - 40, y + (sy - y) * 0.43];
  const wrist = x - (kind === 'diamond' ? 9 : 0);
  const arm: Pt[] = low
    ? [
        [wrist - 3, hands - 21],
        [wrist, hands],
        [wrist + 9, hands + 1],
      ]
    : [
        [wrist, y + 23],
        [wrist, hands],
        [wrist + 9, hands + 1],
      ];
  return side(
    [x + 15, y + 3],
    [x, y],
    hip,
    knee
      ? [
          [50, 138],
          [27, 122],
          [20, 115],
        ]
      : [
          [x - 68, y + (sy - y) * 0.72],
          [x - 95, sy],
          [x - 89, feet],
        ],
    arm,
    {
      propBack: hands < 139 ? P.bench(118, 109, 56) : feet < 140 ? P.bench(22, 108, 45) : '',
      farArm:
        kind === 'archer'
          ? [
              [x, y],
              [x + 19, (y + hands) / 2],
              [x + 39, hands],
              [x + 46, hands],
            ]
          : [
              [x - 4, y],
              [x - (low ? 16 : 8), hands - 22],
              [wrist - (kind === 'diamond' ? 2 : 10), hands],
              [wrist - 3, hands + 1],
            ],
    },
  );
}
const rep = (kind: string) => stacked(push(false, kind), push(true, kind));
const pike = (low: boolean) =>
  side(
    low ? [143, 132] : [132, 106],
    low ? [128, 121] : [119, 97],
    low ? [98, 91] : [87, 70],
    low
      ? [
          [72, 110],
          [53, 132],
          [62, 140],
        ]
      : [
          [69, 101],
          [53, 132],
          [62, 140],
        ],
    low
      ? [
          [149, 119],
          [145, 139],
          [155, 140],
        ]
      : [
          [134, 117],
          [145, 139],
          [155, 140],
        ],
  );
const dip = (low: boolean, bars: boolean) => {
  const y = bars ? 72 : 101,
    s = y - (low ? 17 : 43),
    x = low ? 94 : 88;
  return side(
    [x + 5, s - 16],
    [x, s],
    [x + 4, s + 41],
    bars
      ? [
          [105, s + 68],
          [80, s + 79],
          [71, s + 76],
        ]
      : low
        ? [
            [127, 114],
            [141, 138],
            [151, 140],
          ]
        : [
            [120, 111],
            [141, 138],
            [151, 140],
          ],
    low
      ? [
          [72, y - 21],
          [77, y],
          [85, y],
        ]
      : [
          [81, y - 21],
          [77, y],
          [85, y],
        ],
    {
      propBack: bars ? P.bench(51, 75, 47) + P.bench(105, 75, 43) : P.bench(27, 104, 56),
      farArm: bars
        ? [
            [x + 5, s],
            [low ? 126 : 108, y - 21],
            [115, y],
            [123, y],
          ]
        : [
            [x - 4, s],
            [low ? 67 : 76, y - 21],
            [71, y],
            [79, y],
          ],
    },
  );
};
const press = (up: boolean, band: boolean) => {
  const arm: Pt[] = up
    ? [
        [111, 43],
        [120, 24],
        [120, 6],
      ]
    : [
        [111, 43],
        [134, 48],
        [134, 27],
      ];
  const [x, y] = arm[2];
  return front(arm, {
    head: [100, 27],
    shoulder: [100, 43],
    propBack: band ? P.band(`M${200 - x} ${y} L88 139 H112 L${x} ${y}`) : '',
    propFront: band ? '' : pair(x, y),
  });
};
const liftArc = P.arrow('M130 84Q161 78 169 54l-10 6M169 54l4 11M70 84Q39 78 31 54l10 6M31 54l-4 11', true);
const quarter = { head: [103, 22] as Pt, bunAngle: -124, farLeg: [[95,80],[86,108],[81,134],[72,136]] as Pt[] };
const lateral = (up: boolean, band: boolean) =>
  front(
    up ? wide : relaxed,
    band
      ? { ...quarter, propFront: liftArc, propBack: P.band(up ? 'M45 38L88 139H112L155 38' : 'M83 82L88 139H112L117 82') }
      : { ...quarter, propFront: liftArc + (up ? pair(155, 38, 90) : pair(117, 82, 65)) },
  );
const curl = (up: boolean, kind: string) => {
  const y = up ? 43 : 82,
    x = up ? 122 : 117;
  return front(
    [
      [111, 38],
      [115, 61],
      [x, y],
    ],
    kind === 'band'
      ? { propBack: P.band(`M${200 - x} ${y}L88 139H112L${x} ${y}`) }
      : { propFront: pair(x, y, kind === 'hammer' ? 90 : 0) },
  );
};
const supine = (up: boolean, bench: boolean) => {
  const y = bench ? 101 : 133,
    w = y - (up ? 44 : 18);
  return side(
    [54, y],
    [70, y],
    [112, y],
    bench
      ? [
          [141, 110],
          [142, 138],
          [153, 140],
        ]
      : [
          [132, 110],
          [147, 138],
          [157, 140],
        ],
    up
      ? [
          [70, y - 23],
          [70, w],
        ]
      : [
          [91, y + 3],
          [83, w],
        ],
    {
      farArm: [
        [70, y],
        [up ? 62 : 50, y - (up ? 23 : 0)],
        [57, w],
      ],
      propBack: bench ? P.bench(37, 109, 88) : '',
      propFront: bench ? P.barbell(38, w, 103, w) : P.dumbbell(57, w) + P.dumbbell(up ? 77 : 83, w),
    },
  );
};
const prone = (lift: boolean) =>
  side(
    [136, lift ? 107 : 132],
    [121, lift ? 114 : 133],
    [82, 134],
    lift
      ? [
          [53, 124],
          [26, 115],
          [17, 112],
        ]
      : [
          [52, 136],
          [24, 138],
          [15, 140],
        ],
    lift
      ? [
          [143, 107],
          [163, 99],
        ]
      : [
          [144, 136],
          [165, 139],
        ],
    { spineCtrl: [105, 135] },
  );
// Overhead view for movements in the plane of the mat.
const seatedBandRow = (pulled: boolean) =>
  side(
    pulled ? [68, 73] : [78, 74],
    pulled ? [66, 89] : [76, 90],
    [70, 131],
    [[100, 131], [130, 134], [134, 120]],
    pulled ? [[50, 106], [73, 108]] : [[98, 96], [120, 102]],
    {
      floorY: 138,
      propFront: P.band(pulled
        ? 'M68 108L134 124Q142 128 134 131L73 108'
        : 'M115 102L134 124Q142 128 134 131L120 102'),
    },
  );
const overhead = (arm: Pt[]) =>
  front(arm, {
    floorY: null,
    propBack: '<rect x="62" y="10" width="76" height="138" rx="4" fill="none" stroke="#111111" stroke-width="1.2" opacity="0.24"/>',
    head: [100, 30], shoulder: [100, 46], hip: [100, 88] }, [
    [105, 88],
    [109, 116],
    [114, 139],
    [118, 144],
  ]);
const hang = (height: number, narrow = false) => {
  const y = 69 - height,
    x = narrow ? 114 : 130;
  return front(
    [
      [111, y],
      [height > 15 ? (narrow ? 127 : 136) : 121, height > 15 ? 48 : 51 - height / 2],
      [x, 33],
    ],
    {
      floorY: null,
      head: [100, y - 16],
      shoulder: [100, y],
      hip: [100, y + 41],
      propBack: P.bar(43, 157, 33),
    },
    [
      [105, y + 41],
      [111, y + 69],
      [99, y + 82],
      [91, y + 83],
    ],
  );
};
const pullDown = (down: boolean, cable: boolean) => {
  const y = down ? 58 : 16,
    x = down ? 136 : 126;
  return front(
    [
      [111, 59],
      [down ? 137 : 119, down ? 79 : 37],
      [x, y],
    ],
    {
      head: [100, 43],
      shoulder: [100, 59],
      hip: [100, 100],
      propBack:
        P.bench(70, 108, 60) +
        (cable
          ? `<path d="M100 3V${y}" stroke="#111" stroke-width="2"/>`
          : P.band(`M${200 - x} ${y}L100 4L${x} ${y}`)),
      propFront: cable ? P.bar(55, 145, y) : '',
    },
    [
      [105, 100],
      [121, 110],
      [121, 138],
      [131, 140],
    ],
  );
};
const row = (pull: boolean, seated: boolean) => {
  const y = seated ? 72 : 38,
    x = pull ? 112 : 143;
  return side(
    [103, y - 16],
    [100, y],
    [98, y + 42],
    seated
      ? [
          [127, 112],
          [154, 127],
          [159, 117],
        ]
      : [
          [101, 110],
          [100, 138],
          [111, 140],
        ],
    pull
      ? [
          [90, y + 20],
          [112, y + 13],
        ]
      : [
          [123, y + 3],
          [143, y + 6],
        ],
    {
      propBack: seated
        ? P.bench(73, 122, 49) +
          P.wall(178, 42) +
          `<path d="M178 80L${x} ${y + (pull ? 13 : 6)}" stroke="#111" stroke-width="2"/>`
        : P.band(`M176 43L${x} ${y + (pull ? 13 : 6)}`),
    },
  );
};
const hinge = (pull: boolean) =>
  side(
    [128, 63],
    [113, 69],
    [76, 89],
    [
      [94, 112],
      [85, 138],
      [96, 140],
    ],
    pull
      ? [
          [91, 62],
          [99, 82],
        ]
      : [
          [111, 92],
          [109, 113],
        ],
    {
      farArm: [
        [110, 70],
        [125, 88],
        [129, 109],
      ],
      propBack: P.bench(116, 112, 53),
      propFront: P.dumbbell(pull ? 99 : 109, pull ? 82 : 113, 15),
    },
  );
const fly = (up: boolean) =>
  front(
    up
      ? [
          [111, 65],
          [134, 62],
          [154, 55],
        ]
      : [
          [111, 65],
          [115, 88],
          [114, 109],
        ],
    {
      head: [100, 49],
      shoulder: [100, 65],
      hip: [100, 91],
      propFront: up ? pair(154, 55, 75) : pair(114, 109),
    },
    [
      [105, 91],
      [117, 112],
      [114, 138],
      [124, 140],
    ],
  );
function squat(low: boolean, kind = 'free') {
  const x = low ? 95 : 100,
    y = low ? 71 : 38;
  const bar = kind === 'bar',
    goblet = kind === 'goblet';
  return side(
    [x + 5, y - 16],
    [x, y],
    low ? [78, 109] : [100, 80],
    low
      ? [
          [108, 111],
          [98, 138],
          [110, 140],
        ]
      : [
          [100, 110],
          [98, 138],
          [110, 140],
        ],
    bar
      ? [
          [x - 16, y + 15],
          [x - 8, y - 3],
        ]
      : goblet
        ? [
            [x + 10, y + 20],
            [x + 14, y],
          ]
        : low
          ? [
              [118, 70],
              [139, 69],
            ]
          : [
              [106, 60],
              [109, 81],
            ],
    {
      propFront: bar ? P.barbell(x - 38, y - 2, x + 22, y - 2) : goblet ? P.dumbbell(x + 14, y, 90) : '',
    },
  );
}
const split = (low: boolean) =>
  side(
    low ? [110, 54] : [104, 22],
    low ? [106, 70] : [101, 38],
    low ? [99, 111] : [100, 80],
    low
      ? [
          [129, 110],
          [130, 138],
          [141, 140],
        ]
      : [
          [106, 110],
          [107, 138],
          [118, 140],
        ],
    low
      ? [
          [89, 85],
          [99, 104],
        ]
      : [
          [85, 54],
          [98, 71],
        ],
    {
      farLeg: low
        ? [
            [99, 111],
            [84, 138],
            [56, 133],
            [51, 140],
          ]
        : [
            [100, 80],
            [94, 110],
            [91, 138],
            [101, 140],
          ],
    },
  );
const slide = (up: boolean) =>
  front(
    up
      ? raised
      : [
          [111, 38],
          [134, 40],
          [134, 19],
        ],
    { propBack: P.wall(48) + P.wall(152) },
  );
const pass = (back: boolean) =>
  upright(
    back
      ? [
          [79, 48],
          [60, 58],
        ]
      : [
          [121, 48],
          [140, 58],
        ],
    {
      farLeg: [[97,80],[88,107],[79,135],[90,137]],
      farArm: back
        ? [
            [100, 38],
            [84, 54],
            [68, 68],
          ]
        : [
            [100, 38],
            [116, 54],
            [132, 68],
          ],
      propFront:
        P.band(back ? 'M59 57L69 69' : 'M141 57L131 69') +
        P.arrow('M150 45C143 -8 57 -8 50 45L44 34M50 45L60 37', true),
    },
  );
const rock = (forward: boolean) =>
  side(
    [112, 53],
    [108, 69],
    [97, 109],
    forward
      ? [
          [128, 113],
          [113, 138],
          [124, 140],
        ]
      : [
          [114, 111],
          [113, 138],
          [124, 140],
        ],
    [
      [122, 88],
      [forward ? 128 : 114, 108],
    ],
    {
      farLeg: [
        [97, 109],
        [83, 138],
        [55, 138],
        [45, 140],
      ],
    },
  );
const chest = (out: boolean) =>
  upright(
    out
      ? [
          [123, 40],
          [144, 40],
        ]
      : [
          [85, 55],
          [105, 49],
        ],
    { farLeg: [[97,80],[85,108],[72,135],[83,137]],
      propFront: P.arrow('M115 29Q137 19 159 29l-7 -10M159 29l-12 2', true),
      propBack: P.band(out ? 'M43 42L144 40' : 'M43 42L105 49') + P.wall(43) },
  );
const extension = (up: boolean) =>
  side(
    [101, 32],
    [100, 48],
    [97, 87],
    [
      [127, 110],
      [127, 138],
      [138, 140],
    ],
    [[91, 26], up ? [91, 6] : [74, 39]],
    { propFront: P.dumbbell(up ? 91 : 74, up ? 6 : 39), propBack: P.bench(73, 95, 45) },
  );
const sumo = front(
  [
    [111, 69],
    [116, 91],
    [102, 106],
  ],
  { head: [100, 52], shoulder: [100, 69], hip: [100, 110] },
  [
    [105, 110],
    [135, 111],
    [133, 138],
    [144, 140],
  ],
);
const scap = (high: boolean) =>
  side(
    [154, high ? 88 : 105],
    [139, high ? 92 : 104],
    [99, 111],
    [
      [71, 121],
      [44, 131],
      [50, 140],
    ],
    [
      [139, 118],
      [139, 139],
      [149, 140],
    ],
    {
      spineCtrl: high ? [119, 81] : [121, 121],
      ...cue(high ? 'M121 77V54M116 60L121 54L126 60' : 'M121 68V91M116 85L121 91L126 85'),
    },
  );
const twist = (right: boolean) =>
  front(
    right
      ? [
          [110, 38],
          [130, 49],
          [148, 38],
        ]
      : [
          [110, 38],
          [94, 51],
          [75, 41],
        ],
    {
      farArm: right
        ? [
            [90, 38],
            [106, 51],
            [125, 41],
          ]
        : [
            [90, 38],
            [70, 49],
            [52, 38],
          ],
      head: [right ? 107 : 93, 22], shoulder: [right ? 104 : 96, 38], shoulderW: 9,
      bunAngle: right ? -135 : -45,
      propFront: P.arrow(right ? 'M54 60Q100 89 146 60l-12 0M146 60l-5 11' : 'M146 60Q100 89 54 60l12 0M54 60l5 11', true),
    },
  );
export const EXERCISE_SVGS_A: Record<string, string> = {
  march_in_place: stacked(
    front(),
    upright(
      [
        [81, 51],
        [92, 69],
      ],
      {
        nearLeg: [
          [100, 80],
          [130, 81],
          [128, 109],
          [138, 111],
        ],
        farArm: [
          [100, 38],
          [118, 53],
          [133, 38],
        ],
      },
    ),
  ),
  step_jacks: stacked(front(), front(raised, {}, jackLeg)),
  arm_circles: stacked(
    front([[111,38],[132,48],[150,57]], quarter),
    front([[111,38],[132,28],[150,19]], { ...quarter, propFront: P.arrow('M158 13A24 24 0 1 1 144 55l2 11M144 55l12 1M42 13A24 24 0 1 0 56 55l-2 11M56 55l-12 1', true) }),
  ),
  band_pass_through: stacked(pass(false), pass(true)),
  wall_slide: stacked(slide(false), slide(true)),
  scapular_pushup: stacked(scap(false), scap(true)),
  cat_cow: stacked(roundBack(true), roundBack(false), 'Cat', 'Cow'),
  standing_torso_twist: stacked(twist(false), twist(true)),
  thread_the_needle: stacked(thread(true), thread(false)),
  open_book: stacked(book(false), book(true)),
  hip_circles: stacked(
    front(hips, { ...quarter, hip: [92,80], nearLeg: [[97,80],[107,109],[112,138],[121,140]] }),
    front(
      hips,
      {
        hip: [110, 80],
        farLeg: [
          [105, 80],
          [92, 109],
          [88, 138],
          [79, 140],
        ],
        propFront: P.arrow('M70 76C47 101 161 103 146 76Q143 70 131 70l9 -6M131 70l8 7', true),
      },
      [
        [115, 80],
        [113, 110],
        [112, 138],
        [121, 140],
      ],
    ),
  ),
  leg_swings: stacked(
    upright(
      [
        [116, 55],
        [132, 42],
      ],
      {
        nearLeg: [
          [100, 80],
          [78, 102],
          [58, 121],
          [66, 128],
        ],
      },
    ),
    upright(
      [
        [85, 55],
        [96, 73],
      ],
      {
        nearLeg: [
          [100, 80],
          [128, 91],
          [155, 98],
          [165, 95],
        ],
      },
    ),
  ),
  ankle_rocks: stacked(rock(false), rock(true)),
  deep_squat_hold: front(
    [
      [111, 81],
      [122, 100],
      [101, 88],
    ],
    { head: [100, 64], shoulder: [100, 81], hip: [100, 122] },
    [
      [105, 122],
      [130, 108],
      [122, 138],
      [133, 140],
    ],
  ),
  worlds_greatest_stretch: stacked(stretch(false), stretch(true)),
  inchworm: stacked(
    side(
      [121, 116],
      [109, 106],
      [80, 77],
      [
        [77, 108],
        [75, 138],
        [86, 140],
      ],
      [
        [98, 126],
        [114, 139],
        [123, 140],
      ],
    ),
    push(false),
  ),
  incline_pushup: rep('incline'),
  knee_pushup: rep('knee'),
  pushup: rep('standard'),
  decline_pushup: rep('decline'),
  archer_pushup: rep('archer'),
  diamond_pushup: rep('diamond'),
  chair_dip: stacked(dip(false, false), dip(true, false)),
  pike_pushup: stacked(pike(false), pike(true)),
  wall_handstand_hold: side(
    [110, 111],
    [99, 95],
    [92, 54],
    [
      [85, 28],
      [81, 6],
      [72, 8],
    ],
    [
      [100, 118],
      [100, 139],
      [111, 140],
    ],
    {
      propBack: P.wall(72, 4),
      farLeg: [
        [92, 54],
        [90, 28],
        [84, 7],
        [73, 10],
      ],
    },
  ),
  band_chest_press: stacked(chest(false), chest(true)),
  band_shoulder_press: stacked(press(false, true), press(true, true)),
  band_lateral_raise: stacked(lateral(false, true), lateral(true, true)),
  dumbbell_floor_press: stacked(supine(false, false), supine(true, false)),
  dumbbell_shoulder_press: stacked(press(false, false), press(true, false)),
  dumbbell_lateral_raise: stacked(lateral(false, false), lateral(true, false)),
  dumbbell_triceps_extension: stacked(extension(false), extension(true)),
  barbell_bench_press: stacked(supine(false, true), supine(true, true)),
  parallel_bar_dip: stacked(dip(false, true), dip(true, true)),
  superman: stacked(prone(false), prone(true)),
  reverse_snow_angel: stacked(
    overhead([
      [111, 46],
      [120, 67],
      [116, 88],
    ]),
    overhead([
      [111, 46],
      [125, 28],
      [131, 8],
    ]),
  ),
  prone_ytw: stacked(
    overhead([
      [111, 46],
      [128, 30],
      [144, 15],
    ]),
    overhead([
      [111, 46],
      [131, 58],
      [143, 41],
    ]),
    'Y',
    'T → W',
  ),
  band_row: stacked(seatedBandRow(false), seatedBandRow(true)),
  band_pull_apart: stacked(
    front(
      [
        [111, 38],
        [119, 48],
        [114, 41],
      ],
      { ...quarter, propFront: P.band('M86 41H114') },
    ),
    front(wide, { ...quarter, propFront: P.band('M45 38H155') + P.arrow('M81 55Q60 60 38 52l11 -4M38 52l6 10M119 55Q140 60 162 52l-11 -4M162 52l-6 10', true) }),
  ),
  band_lat_pulldown: stacked(pullDown(false, false), pullDown(true, false)),
  band_curl: stacked(curl(false, 'band'), curl(true, 'band')),
  dead_hang: hang(0),
  scapular_pullup: stacked(hang(0), hang(7)),
  negative_pullup: stacked(hang(32), hang(0)),
  pullup: stacked(hang(0), hang(32)),
  chinup: stacked(hang(0, true), hang(32, true)),
  dumbbell_row: stacked(hinge(false), hinge(true)),
  dumbbell_reverse_fly: stacked(fly(false), fly(true)),
  dumbbell_curl: stacked(curl(false, 'standard'), curl(true, 'standard')),
  hammer_curl: stacked(curl(false, 'hammer'), curl(true, 'hammer')),
  lat_pulldown: stacked(pullDown(false, true), pullDown(true, true)),
  seated_cable_row: stacked(row(false, true), row(true, true)),
  bodyweight_squat: stacked(squat(false), squat(true)),
  sumo_squat: stacked(front(relaxed, {}, jackLeg), sumo),
  wall_sit: side(
    [84, 52],
    [81, 68],
    [81, 110],
    [
      [111, 110],
      [111, 138],
      [122, 140],
    ],
    [
      [104, 69],
      [125, 69],
    ],
    { propBack: P.wall(73) },
  ),
  goblet_squat: stacked(squat(false, 'goblet'), squat(true, 'goblet')),
  barbell_back_squat: stacked(squat(false, 'bar'), squat(true, 'bar')),
  reverse_lunge: stacked(split(false), split(true)),
};
