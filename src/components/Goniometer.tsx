import {useEffect, useRef, useState} from 'react';
import {fill, useText} from '../i18n';

/** Knee bend after each of ten sessions, in degrees. Made-up but plausible. */
const BEND = [42, 55, 66, 76, 85, 94, 102, 110, 117, 124];
const KNEE = {x: 400, y: 330}, RADIUS = 232;
const at = (angle: number, radius: number) => {
    const a = (angle * Math.PI) / 180;
    return [KNEE.x + Math.cos(a) * radius, KNEE.y - Math.sin(a) * radius] as const;
};
const arc = (to: number, radius: number) => {
    const [x, y] = at(to, radius);
    return `M${KNEE.x + radius} ${KNEE.y}A${radius} ${radius} 0 0 0 ${x} ${y}`;
};

/** The tool a physio measures joints with, drawn around a leg you can bend. */
export default function Goniometer() {
    const {t} = useText();
    const [session, setSession] = useState(1);
    const [angle, setAngle] = useState(BEND[0]);
    const shown = useRef(BEND[0]);
    const touched = useRef(false);

    // Ease towards the chosen session.
    useEffect(() => {
        const target = BEND[session - 1];
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setAngle((shown.current = target));
        let frame = requestAnimationFrame(function step() {
            shown.current += (target - shown.current) * 0.12;
            if (Math.abs(target - shown.current) < 0.2) shown.current = target;
            setAngle(shown.current);
            if (shown.current !== target) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [session]);
    // Plays once, until someone takes over.
    useEffect(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setSession(7);
        const timer = setInterval(() => setSession((current) => (touched.current || current >= 7 ? (clearInterval(timer), current) : current + 1)), 420);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="grid items-end gap-x-8 px-5 pb-5 pt-2 md:grid-cols-[1fr_17rem] md:px-8 md:pb-8" dir="ltr">
            <KneeFigure angle={angle} past={BEND.slice(0, session - 1)}/>
            <div className="rtl:text-right">
                <p className="font-medium" dir="auto">{t.rom}</p>
                <p className="font-mono text-[4rem] font-medium leading-none tracking-[-.06em] md:text-[5.500rem]">{Math.round(angle)}°</p>
                <label className="mt-3 block">
                    <span className="block font-mono text-sm" dir="auto">{fill(t.sessionN, {n: session})}</span>
                    <input type="range" min="1" max="10" value={session} aria-label={t.slider} aria-valuetext={`${fill(t.sessionN, {n: session})}, ${BEND[session - 1]}°`} onChange={(event) => { touched.current = true; setSession(Number(event.target.value)); }} className="slider"/>
                </label>
                <p className="text-sm text-muted" dir="auto">{t.romNote}</p>
            </div>
        </div>
    );
}

/** A leg bent at this angle, with a faint line for each earlier measure. */
export function KneeFigure({angle, past}: {angle: number; past: number[]}) {
    return (
    <svg viewBox="70 48 620 330" className="w-full" fill="none" aria-hidden="true">
            <defs><linearGradient id="arc" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0060c7"/><stop offset="1" stopColor="#1b9a6b"/></linearGradient></defs>
            <path d={arc(150, RADIUS)} stroke="#d6d5d1"/>
            {Array.from({length: 31}, (_, i) => i * 5).map((degree) => {
                const major = degree % 30 === 0, [x1, y1] = at(degree, RADIUS), [x2, y2] = at(degree, RADIUS + (major ? 14 : 7)), [tx, ty] = at(degree, RADIUS + 32);
                return (
                    <g key={degree}>
                        <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={major ? '#1a1a1a' : '#a3a29e'}/>
                        {major && <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" className="fill-muted font-mono text-[15px] max-md:text-[22px]">{degree}</text>}
                    </g>
                );
            })}
            <path d={arc(angle, RADIUS)} stroke="url(#arc)" strokeWidth="5" strokeLinecap="round"/>
            {past.map((earlier, i) => <g key={i} opacity={0.12 + i * 0.035}><path d={`M${KNEE.x} ${KNEE.y}L${at(earlier, 196).join(' ')}`} stroke="#1a1a1a" strokeWidth="1.500"/></g>)}
            {/* thigh, then shin and foot */}
            <path d={`M112 ${KNEE.y - 25}L${KNEE.x} ${KNEE.y - 19}M112 ${KNEE.y + 31}L${KNEE.x} ${KNEE.y + 19}`} stroke="#1a1a1a" strokeWidth="2"/>
            <g transform={`rotate(${-angle} ${KNEE.x} ${KNEE.y})`}>
                <path d={`M${KNEE.x} ${KNEE.y - 19}C${KNEE.x + 60} ${KNEE.y - 32} ${KNEE.x + 110} ${KNEE.y - 14} ${KNEE.x + 172} ${KNEE.y - 11}L${KNEE.x + 196} ${KNEE.y - 15}Q${KNEE.x + 208} ${KNEE.y - 12} ${KNEE.x + 206} ${KNEE.y + 4}L${KNEE.x + 201} ${KNEE.y + 52}Q${KNEE.x + 197} ${KNEE.y + 62} ${KNEE.x + 189} ${KNEE.y + 54}L${KNEE.x + 178} ${KNEE.y + 13}L${KNEE.x} ${KNEE.y + 19}Z`} className="fill-card" stroke="#1a1a1a" strokeWidth="2" strokeLinejoin="round"/>
            </g>
            <circle cx={KNEE.x} cy={KNEE.y} r="24" className="fill-card" stroke="#1a1a1a" strokeWidth="2"/><circle cx={KNEE.x} cy={KNEE.y} r="4" fill="#1a1a1a"/>
        </svg>
    );
}
