import { figure, stacked, PROPS, type FigureSpec, type Pt } from './anatomy';

type Reach = [Pt, Pt, Pt];

// Profile views use a small perspective offset for the opposite limbs.
function plate(head: Pt, shoulder: Pt, hip: Pt, leg: Reach, arm: Reach, options: Partial<FigureSpec> = {}) {
	const offset = (points: Pt[], dx: number): Pt[] => points.map(([x,y]) => [x+dx,y]);
	const nearLeg = [hip,...leg];
	const nearArm = [shoulder,...arm];
	// The builder traces the left edge first. Sweep outward at each end
	// so the tapered segments meet around a full, rounded joint.
	return figure({
		head, shoulder, hip, nearLeg, nearArm, bunAngle: -145,
		farLeg: offset(nearLeg,-5), farArm: offset(nearArm,-6), ...options
	}).replaceAll(' 0 0 1 ', ' 0 0 0 ');
}

const straight: Reach = [[108,136],[137,139],[139,128]];
const seated: Pt = [78,135];
const resting: Reach = [[87,137],[108,139],[116,140]];
const longLeg: Reach = [[137,136],[165,139],[173,132]];
const supine = (leg: Reach, arm: Reach, extra: Partial<FigureSpec> = {}) =>
	plate([50,134],[66,134],[108,135],leg,arm,{
		bunAngle:195, farLeg:[[108,135],...longLeg],farArm:[[66,134],...resting],...extra
	});

const crow = (lift: boolean) => plate(
	lift ? [138,100] : [129,98],lift ? [123,103] : [114,101],lift ? [87,88] : [78,90],
	lift ? [[110,108],[83,116],[73,113]] : [[101,110],[81,131],[87,140]],
	[[105,118],[109,139],[119,140]],{spineCtrl:[106,82],bunAngle:215}
);

const headstand = (vertical: boolean) => plate([93,134],[102,119],vertical?[102,78]:[111,80],
	vertical?[[102,48],[102,20],[100,10]]:[[88,99],[115,105],[125,101]],
	[[114,138],[93,139],[85,139]],{bunAngle:180,farArm:[[97,119],[104,137],[84,138],[81,134]]}
);

const support: Reach = [[93,138],[105,120],[106,112]];
const shoulderStand = (vertical:boolean) => plate([55,134],[72,134],vertical?[86,96]:[98,102],
	vertical?[[85,66],[84,38],[82,28]]:[[76,81],[102,70],[111,65]],
	vertical?[[94,138],[89,117],[87,109]]:support,
	{spineCtrl:vertical?[87,125]:[92,127],bunAngle:195}
);

const bridge = (grip:boolean) => plate([49,134],[66,134],[102,114],
	[[131,111],[grip?117:124,139],[grip?128:135,140]],
	grip?[[89,137],[110,139],[118,139]]:[[89,138],[109,139],[116,140]],
	{spineCtrl:[82,116],bunAngle:195,farArm:grip?[[66,132],[85,135],[105,137],[112,138]]:[[66,132],[87,135],[107,139],[116,140]]}
);

const fold = (farLeg: Pt[], rise:number) => plate([129,119-rise],[114,116-rise],seated,
	straight,[[134,105-rise],[139,125-rise],[138,132-rise]],
	{farLeg,spineCtrl:[92,111-rise],bunAngle:235,farArm:[[110,115-rise],[128,111-rise],[134,129],[135,135]]}
);

export const YOGA_SVGS_B: Record<string,string> = {
	urdhva_prasarita_padasana: stacked(
		plate([54,125],[71,125],[113,126], [[135,104],[157,82],[151,75]],
			[[50,130],[30,130],[23,130]], { floorY:134, bunAngle:175 }),
		plate([54,125],[71,125],[113,126], [[113,95],[113,64],[104,63]],
			[[50,130],[30,130],[23,130]], { floorY:134, bunAngle:175 }),
	),
	karnapidasana: plate([78,133],[95,133],[87,91],
		[[70,119],[44,136],[34,139]], [[117,137],[138,138],[146,139]], {
			bunAngle:180, spineCtrl:[104,107],
			farLeg:[[84,91],[61,125],[37,136],[27,139]],
			farArm:[[95,131],[116,131],[136,132],[144,133]],
		}),
	padmasana_pranayama: figure({
		frontView:true, head:[100,66], bunAngle:-90, shoulder:[100,78], hip:[100,122],
		nearLeg:[[106,122],[134,134],[89,126],[79,123]],
		farLeg:[[94,122],[66,134],[111,126],[121,123]],
		nearArm:[[110,79],[120,103],[133,123],[139,124]],
		farArm:[[90,79],[80,103],[67,123],[61,124]],
		propFront:'<g fill="white" stroke="#111" stroke-width="1.4"><circle cx="140" cy="121" r="2.5"/><circle cx="60" cy="121" r="2.5"/><path d="M95 69q2 2 4 0m2 0q2 2 4 0" fill="none"/></g>',
	}),
	urdhva_mukha_svanasana: plate([128,80],[129,96],[100,125],
		[[71,132],[43,138],[32,140]],[[128,118],[127,139],[137,140]],
		{spineCtrl:[127,123],bunAngle:175}),
	purvottanasana: plate([46,99],[62,97],[100,113],
		[[128,125],[154,136],[164,140]],[[58,119],[55,139],[65,140]],{bunAngle:150}),
	paripurna_navasana: plate([67,88],[78,100],[101,135],
		[[119,111],[136,89],[143,81]],[[101,103],[122,104],[131,104]],
		{farArm:[[76,98],[98,97],[119,98],[128,98]],farLeg:[[100,135],[113,109],[129,86],[136,78]]}),
	bakasana: stacked(crow(false),plate([145,93],[129,97],[89,73],
		[[118,103],[84,103],[73,99]],[[119,117],[113,139],[124,140]],
		{spineCtrl:[111,66],bunAngle:215}),'1','2'),
	hanumanasana_prep: plate([123,90],[109,98],[70,111],
		[[96,126],[121,139],[124,128]],[[109,120],[111,139],[120,140]],
		{farLeg:[[70,111],[68,138],[40,139],[30,140]],farArm:[[104,98],[95,119],[91,139],[100,140]]}),
	eka_pada_rajakapotasana: plate([104,76],[105,92],[100,132],
		[[136,136],[111,138],[101,140]],[[112,115],[119,138],[128,140]],
		{spineCtrl:[110,111],farLeg:[[100,132],[65,135],[30,138],[18,140]],farArm:[[100,93],[94,116],[88,138],[80,140]]}),
	ustrasana: plate([65,85],[81,83],[112,106],
		[[112,136],[80,138],[68,140]],[[81,109],[80,134],[76,138]],
		{spineCtrl:[111,69],bunAngle:160}),
	dhanurasana: plate([139,99],[130,112],[97,135],
		[[70,121],[84,96],[93,91]],[[109,103],[89,96],[83,96]],
		{spineCtrl:[124,136],bunAngle:200}),
	urdhva_dhanurasana: plate([58,113],[67,100],[103,93],
		[[128,110],[139,139],[150,140]],[[57,120],[50,139],[60,140]],
		{spineCtrl:[79,79],bunAngle:135}),
	setu_bandha_sarvangasana: bridge(false),
	dandasana: plate([78,77],[78,93],seated,straight,[[77,116],[77,139],[86,140]]),
	baddha_konasana: plate([100,78],[100,94],[100,133],
		[[130,132],[105,139],[100,136]],[[121,114],[109,133],[103,137]],
		{frontView:true,nearArm:[[110,95],[121,114],[109,133],[103,137]],farArm:[[90,95],[79,114],[91,133],[97,137]],farLeg:[[100,133],[70,132],[95,139],[100,136]],bunAngle:-90}),
	upavistha_konasana: plate([100,76],[100,92],[100,133],
		[[130,136],[158,139],[161,128]],[[126,111],[143,126],[150,132]],
		{frontView:true,nearArm:[[110,94],[126,111],[143,126],[150,132]],farArm:[[90,94],[74,111],[57,126],[50,132]],farLeg:[[100,133],[70,136],[42,139],[39,128]],bunAngle:-90}),
	gomukhasana: plate([100,76],[100,92],[100,133],
		[[95,125],[118,138],[128,140]],[[115,71],[104,90],[101,98]],
		{frontView:true,bunAngle:-90,nearArm:[[110,93],[115,71],[104,90],[101,98]],farArm:[[90,94],[77,114],[95,104],[101,98]],farLeg:[[100,133],[105,134],[79,138],[69,140]]}),
	bharadvajasana_i: plate([102,77],[99,93],[96,135],
		[[122,137],[96,139],[86,140]],[[115,110],[119,130],[125,134]],
		{farLeg:[[96,135],[82,137],[55,139],[45,140]],farArm:[[93,94],[79,113],[74,139],[66,140]],bunAngle:-45}),
	marichyasana_iii: plate([78,76],[78,92],seated,
		[[108,104],[114,137],[125,140]],[[104,98],[119,82],[118,74]],
		{farLeg:[seated,...straight],farArm:[[74,94],[64,116],[54,138],[45,140]],bunAngle:-35}),
	ardha_matsyendrasana: plate([91,76],[91,92],[91,134],
		[[119,103],[108,137],[119,140]],[[116,98],[130,116],[127,124]],
		{farLeg:[[91,134],[132,136],[98,138],[85,140]],farArm:[[87,94],[76,116],[65,138],[56,140]],bunAngle:-40}),
	janu_sirsasana: fold([seated,[58,136],[84,139],[94,138]],6),
	trianga_mukhaikapada_paschimottanasana: fold([seated,[102,138],[74,139],[64,140]],10),
	parivrtta_janu_sirsasana: plate([127,100],[112,109],[82,134],
		[[112,136],[140,139],[143,128]],[[134,114],[141,132],[145,128]],
		{frontView:true,spineCtrl:[92,111],farLeg:[[82,134],[54,137],[79,139],[88,138]],farArm:[[105,101],[126,88],[144,103],[145,115]],bunAngle:-120}),
	paschimottanasana: fold([seated,[105,135],[133,138],[135,127]],0),
	adho_mukha_vrksasana: plate([87,110],[96,97],[101,57],
		[[105,30],[111,9],[115,17]],[[95,119],[94,139],[84,140]],
		{propBack:PROPS.wall(115,4),bunAngle:140}),
	pincha_mayurasana_prep: plate([75,124],[89,116],[111,81],
		[[134,100],[149,125],[143,139]],[[91,138],[70,139],[61,140]],
		{propBack:PROPS.wall(58),bunAngle:205,farLeg:[[111,81],[108,51],[103,24],[100,14]]}),
	salamba_sirsasana: stacked(`<g transform="translate(7 7) scale(.93)">${headstand(false)}</g>`,`<g transform="translate(7 7) scale(.93)">${headstand(true)}</g>`,'1','2'),
	chatushpadasana: bridge(true),
	salamba_sarvangasana: stacked(`<g transform="translate(7 7) scale(.93)">${shoulderStand(false)}</g>`,`<g transform="translate(7 7) scale(.93)">${shoulderStand(true)}</g>`,'1','2'),
	halasana: plate([69,134],[86,134],[100,97],
		[[72,110],[48,128],[45,140]],[[109,137],[130,139],[139,140]],
		{spineCtrl:[109,125],bunAngle:195}),
	viparita_karani: plate([55,134],[71,134],[111,120],
		[[113,90],[114,62],[105,56]],[[93,137],[114,139],[122,140]],
		{propBack:PROPS.wall(118)+PROPS.bolster(80,127,37,15),bunAngle:195}),
	supta_padangusthasana_i: supine([[106,105],[104,77],[95,72]],[[78,115],[88,97],[91,90]],
		{propFront:PROPS.strap(91,90,95,71)+PROPS.strap(95,71,105,77)+PROPS.strap(105,77,94,92)}),
	supta_padangusthasana_ii: supine([[129,114],[149,95],[145,85]],[[89,126],[109,116],[117,112]],
		{propFront:PROPS.strap(117,112,145,84)+PROPS.strap(145,84,151,95)+PROPS.strap(151,95,119,115)}),
	supta_matsyendrasana: supine([[85,119],[111,109],[121,110]],[[75,114],[93,104],[101,103]],
		{farLeg:[[108,135],[88,126],[115,118],[125,119]],farArm:[[66,134],[43,137],[23,139],[16,140]],spineCtrl:[89,130]}),
	apanasana: supine([[84,116],[110,105],[120,104]],[[70,112],[89,105],[96,109]],{farLeg:[[108,135],[80,120],[106,111],[116,110]]}),
	ananda_balasana: supine([[86,116],[92,89],[82,87]],[[69,112],[80,93],[86,87]],
		{farLeg:[[108,135],[118,111],[119,84],[110,82]],farArm:[[70,131],[91,111],[106,91],[112,84]]}),
	balasana: plate([134,134],[122,123],[82,126],
		[[109,137],[81,139],[71,140]],[[144,129],[163,139],[173,140]],
		{spineCtrl:[102,109],bunAngle:240}),
	savasana: supine([[136,137],[164,139],[174,136]],resting,{farLeg:[[108,135],[136,132],[164,132],[170,124]]}),
	savasana_bolster: supine([[133,120],[155,139],[165,136]],resting,
		{farLeg:[[108,135],[129,119],[150,138],[158,132]],propBack:PROPS.bolster(115,124,34,18)}),
	savasana_legs_raised: supine([[121,108],[149,108],[151,98]],resting,
		{farLeg:[[108,135],[117,105],[145,105],[146,95]],propBack:PROPS.bolster(119,112,44,30)})
};
