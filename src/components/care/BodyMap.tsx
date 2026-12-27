import type {Zones} from '../../data/rehab';
import {useCare} from '../../i18n.care';

/** One red, light to dark. 0 is the untouched body. */
export const PAIN = ['#e9e8e5', '#fbdedb', '#f8cbc7', '#f4b5b0', '#ee9c96', '#e6827c', '#db6761', '#cc4b48', '#b73234', '#9c1f25', '#7d1119'];

const HEAD = 'M100 6C112 6 119 15 119 29C119 44 111 56 100 56C89 56 81 44 81 29C81 15 88 6 100 6Z';
const NECK = 'M91 57Q100 61 109 57L110 63Q112 69 119 73L81 73Q88 69 90 63Z';
const TORSO = 'M80 76L120 76Q130 78 135 85L133 110Q132 124 129 134L71 134Q68 124 67 110L65 85Q70 78 80 76Z';
const WAIST = 'M71.500 137L128.500 137Q126.500 152 128 164Q130 175 133 184L67 184Q70 175 72 164Q73.500 152 71.500 137Z';
/** The patient's left, on the viewer's right from the front. The other side is its mirror image. */
const HALF = {
    shoulder: 'M138 85Q152 86 156.500 101L158 113Q148 118 136 112Z',
    arm: 'M136 115.500Q148 121 158.500 116.500Q162 134 161 151Q152 155 144.500 152Q141 133 136 115.500Z',
    elbow: 'M145 155.500Q153 158 161.500 154.500Q164 164 164 173Q156 177 148 174.500Q145.500 165 145 155.500Z',
    forearm: 'M148.500 178Q156 180.500 164.500 176.500Q169 196 169 216Q164 219 159 218Q152 198 148.500 178Z',
    hand: 'M159.500 221.500Q164 222.500 169.500 219.500Q176 229 175.500 241Q174.500 254 168.500 257Q162 256 160 244Q158.500 232 159.500 221.500Z',
    hip: 'M101.500 187L134 187Q138.500 200 139.500 214Q121 218 103.500 226Q101.500 208 101.500 187Z',
    thigh: 'M104 229.500Q121 221 140 217.500Q141 252 132.500 291Q121 295 109.500 291Q103 260 104 229.500Z',
    knee: 'M109.500 294.500Q121 298.500 132 294.500Q133.500 306 131.500 318Q121 322 110.500 318Q108.500 306 109.500 294.500Z',
    shin: 'M110.500 321.500Q121 325.500 131.500 321.500Q136.500 347 127 387Q120 390 113.500 387Q106 347 110.500 321.500Z',
    foot: 'M113.500 390.500Q120 393 127 390.500Q129 402 134.500 411Q137 420 126 420.500L115.500 420.500Q110 419.500 111 409Q113 400 113.500 390.500Z',
};
const FRONT = {center: {head: HEAD, neck: NECK, chest: TORSO, belly: WAIST}, half: HALF};
const {hip, thigh, shin, ...common} = HALF;
const REAR = {center: {head: HEAD, neck: NECK, upperBack: TORSO, lowerBack: WAIST}, half: {...common, glute: hip, hamstring: thigh, calf: shin}};

interface Props {side: 'front' | 'rear'; zones: Zones; selected?: string | null; onPick?: (zone: string) => void}

/** Pointer only: the list beside it offers the same zones to the keyboard and screen readers. */
export default function BodyMap({side, zones, selected, onPick}: Props) {
    const {c, zoneName} = useCare();
    const {center, half} = side === 'front' ? FRONT : REAR;
    const zone = (id: string, d: string, mirrored = false) => (
        <path
            key={id + mirrored} d={d} data-zone={id} transform={mirrored ? 'translate(200 0) scale(-1 1)' : undefined} fill={PAIN[zones[id] ?? 0]} onClick={() => onPick?.(id)}
            stroke={selected === id ? '#1a1a1a' : 'transparent'} strokeWidth={selected === id ? 2 : 5} strokeLinejoin="round" className={onPick ? 'cursor-pointer transition-[fill] hover:brightness-90' : ''}
        ><title>{zoneName(id)}</title></path>
    );
    const [near, far] = side === 'front' ? ['-l', '-r'] : ['-r', '-l'];
    return (
        <figure className="grid justify-items-center" dir="ltr">
            <svg viewBox="16 0 168 426" className="h-auto w-full max-w-[13.5rem]" aria-hidden="true">
                {Object.entries(center).map(([id, d]) => zone(id, d))}
                {Object.entries(half).flatMap(([id, d]) => [zone(id + near, d), zone(id + far, d, true)])}
                <g className="fill-muted text-[11px]" textAnchor="middle"><text x="30" y="60">{far === '-r' ? c.R : c.L}</text><text x="170" y="60">{near === '-r' ? c.R : c.L}</text></g>
            </svg>
            <figcaption className="mt-1 text-sm text-muted" dir="auto">{side === 'front' ? c.front : c.rear}</figcaption>
        </figure>
    );
}
