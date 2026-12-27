import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {fill} from '../../i18n';
import {useCare} from '../../i18n.care';

export interface Point {n: number; date: string; value: number}
interface Props {title: string; unit: string; min: number; max: number; goal?: number; points: Point[]}
const HEIGHT = 190, TOP = 14, BOTTOM = 26, START = 34, END = 14;

/** One measure over the series. Time always runs left to right, as on the therapist's paper charts. */
export default function ProgressChart({title, unit, min, max, goal, points}: Props) {
    const {t, c, short} = useCare();
    const box = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const [active, setActive] = useState<number | null>(null);
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(box.current!);
        return () => observer.disconnect();
    }, []);
    const show = (value: number) => `${value}${unit}`;
    const first = points[0], last = points.at(-1)!;
    const from = fill(c.from, {a: show(first.value), b: show(last.value)});

    const x = (i: number) => START + (points.length < 2 ? 0 : (i / (points.length - 1)) * (width - START - END));
    const y = (value: number) => TOP + (1 - (value - min) / (max - min)) * (HEIGHT - TOP - BOTTOM);
    const ticks = [min, (min + max) / 2, max];
    // First, last, and as many in between as fit.
    const every = Math.ceil(points.length / Math.max(2, Math.floor(width / 60)));
    const onMove = (event: PointerEvent) => {
        const at = event.clientX - box.current!.getBoundingClientRect().left;
        setActive(Math.max(0, Math.min(points.length - 1, Math.round(((at - START) / (width - START - END)) * (points.length - 1)))));
    };
    const onKeyDown = (event: KeyboardEvent) => {
        const by = {ArrowLeft: -1, ArrowRight: 1}[event.key];
        if (!by) return;
        event.preventDefault();
        setActive((current) => Math.max(0, Math.min(points.length - 1, (current ?? points.length - 1) + (current === null ? 0 : by))));
    };
    const point = active === null ? null : points[active];

    return (
        <figure className="min-w-0">
            <figcaption><span className="block font-medium">{title}</span><span className="block text-muted">{from}</span></figcaption>
            <div ref={box} dir="ltr" tabIndex={0} role="group" aria-label={fill(c.chartHelp, {title, from})} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setActive(null)} onKeyDown={onKeyDown} onBlur={() => setActive(null)} className="relative mt-2 touch-pan-y rounded-lg" style={{height: HEIGHT}}>
                {width > 0 && (
                    <svg width={width} height={HEIGHT} className="block" aria-hidden="true">
                        {ticks.map((tick) => <g key={tick}><path d={`M${START} ${y(tick)}H${width - END}`} stroke="#e6e5e2"/><text x={START - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle" className="fill-muted font-mono text-[11px]">{tick}</text></g>)}
                        {goal !== undefined && <g><path d={`M${START} ${y(goal)}H${width - END}`} stroke="#5c5c5c" strokeDasharray="3 4"/><text x={START + 4} y={y(goal) + (y(goal) < 30 ? 14 : -7)} className="fill-muted text-[12px]">{c.goalLine} {show(goal)}</text></g>}
                        {points.map(({n}, i) => (i === points.length - 1 || (i % every === 0 && points.length - 1 - i >= every)) && <text key={n} x={x(i)} y={HEIGHT - 6} textAnchor="middle" className="fill-muted font-mono text-[11px]">{n}</text>)}
                        {point && <path d={`M${x(active!)} ${TOP}V${HEIGHT - BOTTOM}`} stroke="#a3a29e"/>}
                        <path d={points.map(({value}, i) => `${i ? 'L' : 'M'}${x(i)} ${y(value)}`).join('')} fill="none" stroke="#0060c7" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
                        {points.map(({n, value}, i) => (i === points.length - 1 || i === active) && <circle key={n} cx={x(i)} cy={y(value)} r="5" fill="#0060c7" stroke="#fefefd" strokeWidth="2"/>)}
                    </svg>
                )}
                {point && (
                    <div role="status" dir="auto" className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg bg-card px-3 py-2 text-sm leading-snug shadow-[0_0_0_1px_rgb(26_26_26/.1),0_4px_14px_rgb(26_26_26/.12)]" style={x(active!) > width / 2 ? {right: width - x(active!) + 12} : {left: x(active!) + 12}}>
                        <span dir="ltr" className="block font-mono text-base font-medium">{show(point.value)}</span><span className="text-muted">{fill(c.nth, {n: point.n})}{t.comma}{short(point.date)}</span>
                    </div>
                )}
            </div>
        </figure>
    );
}
