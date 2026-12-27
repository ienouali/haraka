import {useState} from 'react';
import {useFigures} from '../../i18n.figures';

const HEIGHT = 290;
/** A round number just above the highest month, easy to cut in two. */
const ceiling = (max: number) => {
    const unit = 10 ** Math.floor(Math.log10(Math.max(max, 1000)));
    return [1, 2, 3, 4, 5, 6, 8, 10].map((n) => n * unit).find((top) => top >= max)!;
};

/** One bar a month. Bars are buttons: they change the month shown on the page. */
export default function IncomeChart({months, selected, current, onSelect}: {months: {month: string; income: number}[]; selected: string; current: string; onSelect: (month: string) => void}) {
    const {f, t, price, monthYear, monthShort} = useFigures();
    const [hover, setHover] = useState<string | null>(null);
    const top = ceiling(Math.max(...months.map(({income}) => income)));
    return (
        <div dir="ltr" className="relative mt-8 ps-14" style={{height: HEIGHT + 48}}>
            {[1, 0.5, 0].map((part) => <div key={part} aria-hidden="true" className="absolute inset-x-0 h-0" style={{top: (1 - part) * HEIGHT}}><span className="absolute w-11 -translate-y-1/2 text-right font-mono text-xs text-muted">{(top * part).toLocaleString('fr-FR')}</span><span className="absolute inset-x-0 left-14 h-px bg-line"/></div>)}
            <div role="group" aria-label={f.byMonth} className="relative flex h-full">
                {months.map(({month, income}) => {
                    const on = month === selected, label = `${monthYear(month)}${month === current ? ` (${f.current})` : ''}`;
                    return (
                        <button key={month} type="button" aria-pressed={on} aria-label={`${label}${t.comma}${price(income)}`} onClick={() => onSelect(month)} onPointerEnter={() => setHover(month)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(month)} onBlur={() => setHover(null)} className="group relative min-w-0 flex-1 rounded-lg">
                            <span className={`absolute left-1/2 w-6 -translate-x-1/2 rounded-t transition-colors sm:w-9 ${on ? 'bg-blue' : 'bg-[#a9c9ee] group-hover:bg-[#7fb0e6]'}`} style={{top: HEIGHT * (1 - income / top), height: (HEIGHT * income) / top}}/>
                            {on && hover !== month && <span className="absolute left-1/2 -translate-x-1/2 -translate-y-6 whitespace-nowrap font-mono text-sm font-medium max-sm:text-xs" style={{top: HEIGHT * (1 - income / top)}}>{income.toLocaleString('fr-FR')}</span>}
                            <span dir="auto" className={`absolute inset-x-0 text-sm leading-tight ${on ? 'font-medium' : 'text-muted'}`} style={{top: HEIGHT + 8}}>{monthShort(month)}{month === current && <span className="block text-xs font-normal text-muted">{f.current}</span>}</span>
                        </button>
                    );
                })}
            </div>
            {months.map(({month, income}, i) => month === hover && (
                <div key={month} aria-hidden="true" dir="auto" className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-card px-3 py-2 text-sm leading-snug shadow-[0_0_0_1px_rgb(26_26_26/.1),0_4px_14px_rgb(26_26_26/.12)]" style={{top: Math.max(-30, HEIGHT * (1 - income / top) - 62), ...(i < months.length / 2 ? {left: `calc(3.5rem + (100% - 3.5rem) * ${i / months.length})`} : {right: `calc((100% - 3.5rem) * ${1 - (i + 1) / months.length})`})}}>
                    <span className="block font-mono text-base font-medium">{price(income)}</span><span className="text-muted">{monthYear(month)}</span>
                </div>
            ))}
        </div>
    );
}
