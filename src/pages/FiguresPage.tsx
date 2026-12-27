import {useMemo, useState} from 'react';
import {useNow} from '../components/agenda/model';
import IncomeChart from '../components/figures/IncomeChart';
import WeekFill from '../components/figures/WeekFill';
import {Arrow} from '../components/ui';
import {accountOf, toCsv} from '../data/billing';
import {useDb} from '../data/db';
import {figuresOf, lastMonths, painChange, share, weekFill} from '../data/figures';
import {THERAPISTS} from '../data/practice';
import type {Db} from '../data/seed';
import {download} from '../download';
import {fill} from '../i18n';
import {useFigures} from '../i18n.figures';
import {linkTo} from '../router';

export default function FiguresPage() {
    const db = useDb(), {t} = useFigures();
    return db ? <Figures db={db}/> : <main className="min-h-dvh"><p role="status" className="sr-only">{t.loading}</p></main>;
}

function Figures({db}: {db: Db}) {
    const {t, f, pick, price, percent, monthName, monthYear, lang} = useFigures();
    const now = useNow();
    const [picked, setPicked] = useState<string | null>(null);
    const data = useMemo(() => {
        const months = lastMonths(now).map((month) => ({month, ...figuresOf(db, month, now)}));
        return {months, cells: weekFill(db, now), pain: new Map(THERAPISTS.map(({id}) => [id, painChange(db, id)])), owed: db.plans.reduce((sum, plan) => sum + Math.max(0, -accountOf(db, plan).balance), 0)};
    }, [db, now]);
    const {months, cells, pain, owed} = data, current = months.at(-1)!;
    // The first morning of a month has nothing to show yet, so open on the last one.
    const index = Math.max(0, picked ? months.findIndex(({month}) => month === picked) : months.length - (current.done ? 1 : 2));
    const shown = months[index], previous = months[index - 1];
    const team = useMemo(() => THERAPISTS.map((therapist) => ({therapist, ...figuresOf(db, shown.month, now, therapist.id)})), [db, now, shown.month]);
    const number = (value: number) => value.toLocaleString('fr-FR'), decimal = (value: number) => value.toLocaleString(lang === 'ar' ? 'ar-MA' : 'fr-FR', {maximumFractionDigits: 1});
    const absence = ({absent, done}: {absent: number; done: number}) => percent(share(absent, absent + done));
    const occupancy = ({booked, slots}: {booked: number; slots: number}) => percent(share(booked, slots));

    const stats = [
        [f.income, price(shown.income), '', previous && price(previous.income)],
        [f.done, number(shown.done), '', previous && number(previous.done)],
        [f.absences, number(shown.absent), shown.booked ? fill(f.absencesNote, {p: absence(shown)}) : '', previous && number(previous.absent)],
        [f.fill, occupancy(shown), shown.slots ? fill(f.fillNote, {a: number(shown.booked), b: number(shown.slots)}) : '', previous && occupancy(previous)],
    ] as const;
    const save = () => download('haraka-chiffres.csv', 'text/csv;charset=utf-8', toCsv([
        [f.month, f.therapist, `${f.income} (${t.currency})`, f.done, f.absences, `${f.fill} (%)`],
        ...months.flatMap(({month}) => THERAPISTS.map(({id, name}) => {
            const row = figuresOf(db, month, now, id);
            return [month, pick(name), row.income, row.done, row.absent, Math.round((share(row.booked, row.slots) ?? 0) * 100)];
        })),
    ]));
    const cell = 'py-3 pe-4 text-start', step = (by: 1 | -1) => setPicked(months[index + by].month);

    return (
        <main tabIndex={-1} className="mx-auto max-w-[80rem] px-3 pb-24 pt-5 outline-none sm:px-5">
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="title me-1 text-[1.75rem] first-letter:uppercase" aria-live="polite">{monthYear(shown.month)}</h1>
                <div className="flex items-center gap-2">
                    <button type="button" aria-label={f.prev} disabled={!index} onClick={() => step(-1)} className="button button-line button-icon"><Arrow back/></button>
                    <button type="button" aria-label={f.next} disabled={shown === current} onClick={() => step(1)} className="button button-line button-icon"><Arrow/></button>
                </div>
                <button type="button" onClick={save} className="button button-line sm:ms-auto">{f.export}</button>
            </div>
            {shown === current && <p className="mt-2 text-[.9375rem] text-muted">{f.running}</p>}

            <dl className="card mt-5 grid grid-cols-2 gap-px overflow-hidden bg-line! lg:grid-cols-4">
                {stats.map(([label, value, note, last]) => (
                    <div key={label} className="bg-card p-4 sm:p-5">
                        <dt className="text-muted">{label}</dt>
                        <dd><span className="block whitespace-nowrap font-mono text-[1.375rem] font-medium leading-tight tracking-tight sm:text-[2rem]">{value}</span>{note && <span className="mt-1 block text-sm">{note}</span>}{last && <span className="mt-1 block text-sm text-muted first-letter:uppercase">{fill(f.before, {m: monthName(previous.month), v: last})}</span>}</dd>
                    </div>
                ))}
            </dl>
            <p className="card mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 sm:px-5"><span>{f.owed}</span><span className="font-mono text-lg font-medium">{price(owed)}</span><a {...linkTo('caisse')} className="button button-quiet ms-auto -me-2">{f.see}<Arrow/></a></p>

            <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <section aria-labelledby="by-month" className="card min-w-0 p-4 sm:p-6">
                    <h2 id="by-month" className="text-lg font-semibold">{f.byMonth}</h2>
                    <p className="text-[.9375rem] text-muted">{f.byMonthNote}</p>
                    <IncomeChart months={months} selected={shown.month} current={current.month} onSelect={setPicked}/>
                    <details className="disclosure mt-3 border-t border-line">
                        <summary className="flex min-h-11 items-center justify-between font-medium">{f.table}</summary>
                        <div className="overflow-x-auto"><table className="w-full text-[.9375rem]">
                            <thead><tr className="border-b border-line text-sm text-muted">{[f.month, f.income, f.done, f.absences, f.fill].map((head) => <th key={head} scope="col" className="pb-2 pe-4 text-start font-normal">{head}</th>)}</tr></thead>
                            <tbody>{[...months].reverse().map((row) => <tr key={row.month} className="border-b border-line last:border-0"><th scope="row" className="py-2.5 pe-4 text-start font-medium first-letter:uppercase">{monthName(row.month)}</th><td className="whitespace-nowrap pe-4 font-mono">{price(row.income)}</td><td className="pe-4 font-mono">{number(row.done)}</td><td className="pe-4 font-mono">{number(row.absent)}</td><td className="font-mono">{occupancy(row)}</td></tr>)}</tbody>
                        </table></div>
                    </details>
                </section>
                <section aria-labelledby="week" className="card min-w-0 p-4 sm:p-6">
                    <h2 id="week" className="text-lg font-semibold">{f.week}</h2>
                    <p className="text-[.9375rem] text-muted">{f.weekNote}</p>
                    <WeekFill cells={cells}/>
                </section>
            </div>

            <section aria-labelledby="team" className="card mt-3 p-4 sm:p-6">
                <h2 id="team" className="text-lg font-semibold">{f.team}</h2>
                {/* A table on large screens, one block per person on phones. */}
                <table className="mt-3 w-full max-md:block">
                    <thead className="max-md:sr-only"><tr className="border-b border-line text-sm text-muted">{[f.therapist, f.income, f.done, f.absences, f.fill, f.pain].map((head) => <th key={head} scope="col" className="pb-2 pe-4 text-start font-normal">{head}</th>)}</tr></thead>
                    <tbody className="max-md:block">
                        {team.map(({therapist, ...row}) => {
                            const change = pain.get(therapist.id), used = share(row.booked, row.slots) ?? 0;
                            const small = (label: string) => <span aria-hidden="true" className="block font-sans text-sm text-muted md:hidden">{label}</span>;
                            return (
                                <tr key={therapist.id} className="border-b border-line last:border-0 max-md:grid max-md:grid-cols-2 max-md:py-3">
                                    <th scope="row" className={`${cell} font-medium max-md:col-span-2 max-md:pb-1 max-md:text-lg`}>{pick(therapist.name)}</th>
                                    <td className={`${cell} whitespace-nowrap font-mono max-md:py-1.5`}>{small(f.income)}{price(row.income)}</td>
                                    <td className={`${cell} font-mono max-md:py-1.5`}>{small(f.done)}{number(row.done)}</td>
                                    <td className={`${cell} font-mono max-md:py-1.5`}>{small(f.absences)}{number(row.absent)}{row.booked > 0 && <span className="text-muted"> ({absence(row)})</span>}</td>
                                    <td className={`${cell} max-md:py-1.5`}>{small(f.fill)}<span className="flex items-center gap-3"><span className="w-12 font-mono">{occupancy(row)}</span><span aria-hidden="true" className="h-2 w-24 overflow-hidden rounded-full bg-[#e3edf8] max-md:w-14"><span className="block h-full rounded-e bg-blue" style={{width: `${used * 100}%`}}/></span></span></td>
                                    <td className={`${cell} max-md:col-span-2 max-md:py-1.5`}>{small(f.pain)}{change ? <>{fill(f.painValue, {a: decimal(change.from), b: decimal(change.to)})} <span className="whitespace-nowrap text-sm text-muted">({fill(f.patients, {n: change.patients})})</span></> : f.none}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <p className="mt-4 max-w-[75ch] border-t border-line pt-4 text-sm text-muted">{f.painNote}</p>
            </section>
        </main>
    );
}
