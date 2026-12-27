import {quietest, share, type Cell} from '../../data/figures';
import {ALL_TIMES} from '../../data/rules';
import {fill} from '../../i18n';
import {useFigures} from '../../i18n.figures';

/** Light to dark, one hue. Text turns white where the blue gets dark enough. */
const RAMP = ['#eef4fb', '#d3e4f7', '#a9c9ee', '#6da5e0', '#1f74cc', '#0a4f9c'];
const shade = (value: number) => Math.min(RAMP.length - 1, Math.floor(value * RAMP.length));

export default function WeekFill({cells}: {cells: Cell[]}) {
    const {f, weekday, percent} = useFigures();
    const quiet = quietest(cells), find = (day: number, time: string) => cells.find((cell) => cell.day === day && cell.time === time)!;
    return (
        <>
            <table className="mt-5 w-full table-fixed border-separate border-spacing-0.5 text-center">
                <caption className="sr-only">{f.weekNote}</caption>
                <thead><tr><th scope="col" className="w-12"><span className="sr-only">{f.hour}</span></th>{[1, 2, 3, 4, 5, 6].map((day) => <th key={day} scope="col" className="overflow-hidden pb-1 text-sm font-normal text-muted"><span className="sm:hidden" aria-hidden="true">{weekday(day, 'narrow')}</span><span className="max-sm:sr-only">{weekday(day, 'short').replace('.', '')}</span></th>)}</tr></thead>
                <tbody>
                    {ALL_TIMES.map((time) => (
                        <tr key={time}>
                            <th scope="row" className={`text-start font-mono text-xs font-normal text-muted ${time === '14:30' ? 'pt-2' : ''}`}>{time}</th>
                            {[1, 2, 3, 4, 5, 6].map((day) => {
                                const {booked, slots} = find(day, time), value = share(booked, slots);
                                return (
                                    <td key={day} className={`p-0 ${time === '14:30' ? 'pt-2' : ''}`}>
                                        {value === null ? <span className="hatch grid h-7 place-items-center rounded"><span className="sr-only">{f.closed}</span></span>
                                            : <span className={`grid h-7 place-items-center rounded font-mono text-xs ${shade(value) > 3 ? 'text-card' : ''}`} style={{background: RAMP[shade(value)]}}>{Math.round(value * 100)}</span>}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
            {quiet && <p className="mt-4 text-[.9375rem]">{fill(f.quiet, {d: fill(quiet.morning ? f.morning : f.afternoon, {d: weekday(quiet.day)}), p: percent(quiet.booked / quiet.slots)})}</p>}
        </>
    );
}
