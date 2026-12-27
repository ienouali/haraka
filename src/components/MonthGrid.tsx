import {addDays, openTimes, toDate} from '../data/rules';
import {useText} from '../i18n';

export interface Mark {tone: 'plan' | 'moved' | 'done' | 'missed'; label: string}
const TONES: Record<Mark['tone'], string> = {
    plan: 'bg-brand text-card font-semibold',
    moved: 'bg-card text-amber font-semibold shadow-[inset_0_0_0_2px_var(--color-amber)]',
    done: 'bg-[#e2f1e6] text-green font-semibold',
    missed: 'text-red line-through shadow-[inset_0_0_0_1px_var(--color-red)]',
};

/** One month, Monday first. month is YYYY-MM. */
export default function MonthGrid({month, marks}: {month: string; marks: Map<string, Mark>}) {
    const text = useText();
    const first = `${month}-01`, offset = (toDate(first).getDay() + 6) % 7;
    const count = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
    const days = Array.from({length: count}, (_, i) => addDays(first, i));
    return (
        <div>
            <p className="mb-3 font-medium first-letter:uppercase">{text.month(first)}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => <span key={day} aria-hidden="true" className="pb-1 text-muted">{text.weekday(day, 'narrow')}</span>)}
                {days.map((date, i) => {
                    const mark = marks.get(date);
                    return (
                        <span key={date} style={i ? undefined : {gridColumnStart: offset + 1}} title={mark?.label} className={`grid aspect-square max-h-11 w-full place-items-center rounded-md font-mono text-[.875rem] ${mark ? TONES[mark.tone] : openTimes(date).length ? '' : 'text-[#8c8b87]'}`}>
                            {i + 1}{mark && <span className="sr-only">, {mark.label}</span>}
                        </span>
                    );
                })}
            </div>
        </div>
    );
}
export const monthsOf = (dates: string[]) => [...new Set(dates.map((date) => date.slice(0, 7)))];
