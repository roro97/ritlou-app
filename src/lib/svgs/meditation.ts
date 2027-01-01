const dusk = '#c9c2eb';
const sun = '#f6d6a8';
const sage = '#b8dccd';
const blush = '#f2c6bc';
const skin = '#f2d2bc';
const hair = '#2a211f';

// The registry supplies the 200 × 200 viewport.
function drawing(sky: string, ground: string, content: string) {
	return `<g stroke="none">
		<path fill="${sky}" opacity=".55" d="M29 111C20 68 57 23 102 24S183 69 169 119S44 179 29 111Z"/>
		<path fill="${ground}" opacity=".7" d="M19 129C22 98 70 120 107 102S188 88 181 132S98 184 53 165Q15 151 19 129Z"/>
	</g><g fill="none" stroke="#222026" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${content}</g>`;
}

function star(x: number, y: number) {
	return `<path transform="translate(${x} ${y})" fill="#fffaf0" d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8Z"/>`;
}

export const MEDITATION_SVGS: Record<string, string> = {
	med_arrival: drawing(sun, sage, `
		<ellipse cx="100" cy="126" rx="69" ry="23"/>
		<ellipse cx="100" cy="126" rx="45" ry="14" fill="${sage}"/>
		<ellipse cx="100" cy="126" rx="19" ry="5" fill="#fffaf0"/>
		<path fill="${dusk}" d="M100 46C95 61 80 75 80 88a20 20 0 0 0 40 0C120 75 105 61 100 46Z"/>
		<path stroke="#fffaf0" stroke-width="4" d="M89 83q-4 10 5 15"/>
		${star(136, 63)}`),

	med_posture: drawing(sun, dusk, `
		<ellipse cx="100" cy="153" rx="64" ry="9" fill="${sage}"/>
		<circle cx="100" cy="41" r="9" fill="${hair}"/>
		<path fill="${skin}" d="M92 68v11L73 87l6 14 12-8h18l12 8 6-14-19-8V68Z"/>
		<ellipse cx="100" cy="60" rx="17" ry="19" fill="${skin}"/>
		<path fill="${hair}" d="M83 61C78 33 122 33 117 61Q105 57 101 49Q95 59 83 61Z"/>
		<path d="M90 63q3 3 6 0m8 0q3 3 6 0m-13 8q3 2 6 0"/>
		<path fill="${sage}" d="M87 81Q100 95 113 81L127 88L119 105L116 100L121 132H79L84 100L81 105L73 88Z"/>
		<path fill="#57769b" d="M100 135C69 117 39 120 43 139S83 154 100 151C136 157 162 151 157 134S124 123 100 135Z"/>
		<path d="M67 137Q89 140 111 153M130 136L99 146"/>
		<path fill="${skin}" d="M74 95Q66 121 49 123Q39 129 53 132Q76 130 83 103ZM126 95Q134 121 151 123Q161 129 147 132Q124 130 117 103Z"/>`),

	med_breath: drawing(sage, blush, `
		<circle cx="100" cy="99" r="48" fill="${sun}" fill-opacity=".75"/>
		<path d="M23 95H62C94 95 97 63 79 63Q67 63 68 75M31 106H125C159 106 161 73 141 73Q128 73 129 85M58 117H107C133 117 131 139 117 139Q108 139 108 131"/>
		<path fill="${sage}" d="M148 122Q163 111 180 118Q171 141 148 122Z"/>
		<path d="M141 122h21"/>`),

	med_body_scan: drawing(dusk, sage, `
		<rect x="17" y="132" width="166" height="7" rx="3.5" fill="${sun}"/>
		<path fill="${skin}" d="M42 117H69V131H42Z"/>
		<circle cx="37" cy="118" r="14" fill="${skin}"/>
		<path fill="${hair}" d="M37 104Q28 116 40 132C19 135 15 105 37 104Z"/>
		<path d="M41 111q4 1 3 5"/>
		<path fill="${skin}" d="M116 117L159 121L164 109Q170 103 173 112V132H116Z"/>
		<path fill="#57769b" d="M99 114L132 117V132H99Z"/>
		<path fill="${blush}" d="M55 118Q60 101 79 108L104 114V132H55Z"/>
		<path fill="${skin}" d="M69 116L111 124Q120 131 109 132L68 127Q59 120 69 116Z"/>
		<path d="M44 92Q77 66 110 88T161 96M59 73Q79 56 111 72T149 81M78 54Q94 49 115 59"/>
		${star(132, 48)}`),

	med_open: drawing(sage, dusk, `
		<circle cx="119" cy="74" r="24" fill="${sun}"/>
		<path fill="${sage}" d="M24 132Q62 66 103 108L131 132Z"/>
		<path fill="${blush}" d="M72 132Q139 71 176 132Z"/>
		<path d="M21 132H179M57 143H92M112 143H143M87 153H119M47 65Q55 65 60 73Q63 65 73 63M71 51Q77 51 80 56Q83 51 89 50"/>`),

	med_metta: drawing(blush, sun, `
		<path fill="#ed9989" d="M100 119C87 108 60 91 60 72C60 51 87 44 100 65C113 44 140 51 140 72C140 91 113 108 100 119Z"/>
		<path fill="${sage}" d="M100 150Q56 156 34 97Q87 101 100 150Q113 101 166 97Q144 156 100 150Z"/>
		<path d="M58 116L100 150L142 116M100 150V161"/>
		${star(48, 74)}${star(151, 57)}`),

	med_deep: drawing(dusk, sage, `
		<path fill="${sun}" d="M111 43A47 47 0 1 0 151 108A42 42 0 0 1 111 43Z"/>
		${star(128, 71)}${star(151, 88)}${star(51, 60)}
		<path d="M33 139Q55 130 78 139T123 139T168 139M58 151Q75 145 96 151T141 151"/>`),

	med_closing: drawing(blush, sage, `
		<path fill="${sun}" d="M52 123A48 48 0 0 1 148 123Z"/>
		<path d="M100 42V60M60 53L69 68M140 53L131 68M31 83L45 91M169 83L155 91M20 123H180M66 135H134M83 146H117M95 156H105"/>
		<path d="M80 102q5 6 11 0m18 0q5 6 11 0m-26 10q6 5 12 0"/>`)
};
