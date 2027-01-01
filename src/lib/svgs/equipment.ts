import type { EquipmentId } from '../types';

function icon(content: string) {
	return `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${content}</g>`;
}

export const EQUIPMENT_SVGS: Record<EquipmentId | 'blocks' | 'belt' | 'wall' | 'bolster', string> = {
	none: icon('<circle cx="24" cy="10" r="4"/><path d="M7 15L24 20L41 15M24 20V28M14 42L24 28L34 42"/>'),
	mat: icon('<circle cx="11" cy="31" r="6"/><path d="M11 31h6l15-15h10L27 37H11M7 26l15-15a6 6 0 0 1 10 5"/>'),
	blocks_belt: icon('<path d="M5 23l8-5h18l-8 5H5v14h18V23m0 14 8-5V18M20 14a10 10 0 1 1 15 12M35 26v12"/>'),
	band: icon('<g transform="rotate(40 24 24)"><rect x="12" y="4" width="24" height="40" rx="12"/><rect x="17" y="9" width="14" height="30" rx="7"/></g>'),
	dumbbells: icon('<rect x="8" y="12" width="7" height="24" rx="2"/><rect x="33" y="12" width="7" height="24" rx="2"/><path d="M15 21h18M15 27h18M4 19v10M44 19v10"/>'),
	pullup_bar: icon('<path d="M8 9v23M40 9v23M3 18h42M8 28l9-10M40 28l-9-10"/>'),
	gym: icon('<path d="M2 24h5m7 0h20m7 0h5M7 16v16m34-16v16"/><rect x="9" y="9" width="5" height="30" rx="1"/><rect x="34" y="9" width="5" height="30" rx="1"/>'),
	blocks: icon('<path d="M5 17l12-7h26v21l-12 7H5ZM5 17h26l12-7M31 17v21"/>'),
	belt: icon('<path d="M20 33C3 22 11 6 24 6s21 16 4 27M20 27C11 20 15 11 24 11s13 9 4 16M22 34v9m5-9v6"/><rect x="19" y="27" width="10" height="7" rx="2"/>'),
	wall: icon('<path d="M8 40V12l12-6v28L8 40h32l4-6H20"/>'),
	bolster: icon('<ellipse cx="13" cy="30" rx="9" ry="11"/><path d="M9 20l21-12c11-5 20 14 10 20L18 39M10 30q3 5 6 0"/>')
};
