import {useMemo, useState} from 'react';
import Goniometer from '../components/Goniometer';
import MonthGrid, {monthsOf, type Mark} from '../components/MonthGrid';
import {Arrow, Glyph} from '../components/ui';
import {useDb} from '../data/db';
import {therapistById, THERAPISTS, TREATMENTS} from '../data/practice';
import {addDays, busyFrom, nextFree, planSeries, SESSION_MINUTES, toIso} from '../data/rules';
import {FAQ, fill, useText} from '../i18n';
import {linkTo} from '../router';

export default function HomePage() {
    const {t, pick, price} = useText();
    return (
        <main tabIndex={-1} className="overflow-x-clip outline-none">
            <div className="frame">
                <section>
                    <div className="grid justify-items-center px-5 pb-10 pt-14 text-center md:pb-12 md:pt-20">
                        <h1 className="title text-[clamp(2.5rem,6vw,4.5rem)]">{t.heroTitle.split(/(?<=[,،]) /).map((line) => <span key={line} className="block text-balance">{line} </span>)}</h1>
                        <p className="mt-5 max-w-[52ch] text-lg text-muted md:text-xl md:leading-relaxed">{t.heroText}</p>
                        <div className="mt-7 flex flex-wrap justify-center gap-3">
                            <a {...linkTo('rendez-vous')} className="button min-h-12 px-6">{t.book}<Arrow/></a>
                            <a {...linkTo('#care')} className="button button-line min-h-12 px-6">{t.seeCare}</a>
                        </div>
                    </div>
                    <div className="row panel"><Goniometer/></div>
                </section>

                <section id="care" tabIndex={-1} aria-labelledby="care-title" className="row outline-none">
                    <Intro id="care-title" title={t.careTitle} text={t.careText}/>
                    <ul className="cells border-t border-line sm:grid-cols-2 lg:grid-cols-3">
                        {TREATMENTS.map(({id, label, detail, glyph}) => (
                            <li key={id} className="group relative flex flex-col p-6 transition-colors hover:bg-card md:p-8">
                                <Glyph glyph={glyph}/>
                                <h3 className="mt-8 text-xl font-semibold tracking-tight rtl:tracking-normal">{pick(label)}</h3>
                                <p className="mt-1 flex-1 text-muted">{pick(detail)}</p>
                                <a {...linkTo(`rendez-vous?soin=${id}`)} aria-label={`${t.bookThis}, ${pick(label)}`} className="mt-5 inline-flex items-center gap-1 font-medium after:absolute after:inset-0">{t.bookThis}<Arrow/></a>
                            </li>
                        ))}
                    </ul>
                </section>

                <Series/>
                <Team/>

                <section id="prices" tabIndex={-1} aria-labelledby="prices-title" className="row outline-none">
                    <Intro id="prices-title" title={t.pricesTitle} text={t.pricesText}/>
                    <div className="grid border-t border-line md:grid-cols-2">
                        <div className="p-6 md:p-8">
                            <h3 className="font-semibold">{fill(t.oneSession, {m: SESSION_MINUTES})}</h3>
                            <dl className="mt-3">{TREATMENTS.map(({id, label, price: amount}) => <div key={id} className="flex justify-between border-b border-line py-3 last:border-0"><dt>{pick(label)}</dt><dd className="font-mono">{price(amount)}</dd></div>)}</dl>
                        </div>
                        <div className="border-line p-6 max-md:border-t md:border-s md:p-8">
                            <h3 className="font-semibold">{t.hours}</h3>
                            <dl className="mt-3">
                                {([[t.week, '08:30 – 12:15\n14:30 – 19:00'], [t.saturday, '08:30 – 12:15'], [t.sunday, t.closed]]).map(([label, value]) => <div key={label} className="flex justify-between border-b border-line py-3 last:border-0"><dt>{label}</dt><dd dir="auto" className="whitespace-pre-line text-end font-mono">{value}</dd></div>)}
                            </dl>
                            <h3 className="mt-6 font-semibold">{t.address}</h3>
                            <p className="mt-1 text-muted">{t.addressValue}</p>
                        </div>
                    </div>
                </section>

                <section id="questions" tabIndex={-1} aria-labelledby="faq-title" className="row grid outline-none lg:grid-cols-[1fr_1.7fr]">
                    <h2 id="faq-title" className="title p-6 text-[clamp(2rem,4vw,3rem)] md:p-8 md:pt-12">{t.questions}</h2>
                    <div className="border-line max-lg:border-t lg:border-s">
                        {FAQ.map((item) => (
                            <details key={item.q.fr} className="disclosure border-b border-line last:border-0">
                                <summary className="flex min-h-16 items-center justify-between gap-6 px-6 py-4 text-lg font-medium hover:bg-card md:px-8">{pick(item.q)}</summary>
                                <p className="max-w-[62ch] px-6 pb-6 text-muted md:px-8">{pick(item.a)}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className="row flex flex-wrap items-center justify-between gap-6 panel p-6 py-14 md:p-8 md:py-20">
                    <h2 className="title max-w-[18ch] text-[clamp(2rem,4vw,3rem)]">{t.ctaTitle}</h2>
                    <a {...linkTo('rendez-vous')} className="button min-h-12 px-6">{t.book}<Arrow/></a>
                </section>
            </div>
        </main>
    );
}

const Intro = ({id, title, text}: {id: string; title: string; text: string}) => (
    <div className="grid gap-4 p-6 py-12 md:grid-cols-2 md:gap-10 md:p-8 md:py-16">
        <h2 id={id} className="title text-[clamp(2rem,4vw,3rem)]">{title}</h2>
        <p className="max-w-[52ch] text-lg text-muted">{text}</p>
    </div>
);

/** A real series, laid out on the demo's own calendar. */
function Series() {
    const {t, pick, slot} = useText();
    const db = useDb();
    const [days, setDays] = useState([1, 4]);
    const therapist = therapistById.get('yassine')!;
    const items = useMemo(() => {
        const now = new Date();
        return planSeries({count: 10, days, time: '10:45', therapistId: 'yassine', from: addDays(toIso(now), 1)}, busyFrom(db?.sessions ?? []), now);
    }, [db, days]);
    const marks = new Map(items.map((item, i): [string, Mark] => [item.date, {tone: item.moved ? 'moved' : 'plan', label: `${fill(t.sessionN, {n: i + 1})}, ${item.time}`}]));
    return (
        <section id="series" tabIndex={-1} aria-labelledby="series-title" className="row grid outline-none lg:grid-cols-2">
            <div className="flex flex-col justify-center p-6 py-12 md:p-8 lg:py-20">
                <h2 id="series-title" className="title text-[clamp(2rem,4vw,3rem)]">{t.seriesTitle}</h2>
                <p className="mt-4 max-w-[50ch] text-lg text-muted">{t.seriesText}</p>
                <div role="radiogroup" aria-label={t.days} className="mt-7 flex flex-wrap gap-2">
                    {[[1, 4], [1, 3, 5]].map((option) => <label key={option.length} className="tile px-4 py-2.5 font-medium"><input type="radio" name="rhythm" checked={days.length === option.length} onChange={() => setDays(option)}/>{fill(t.perWeek, {n: option.length})}</label>)}
                </div>
            </div>
            <div className="border-line panel p-6 max-lg:border-t md:p-8 lg:border-s">
                <div className="grid gap-8 sm:grid-cols-2">{monthsOf(items.map(({date}) => date)).slice(0, 2).map((month) => <MonthGrid key={month} month={month} marks={marks}/>)}</div>
                <ol className="mt-7 grid grid-cols-2 gap-x-8 border-t border-line pt-4 font-mono text-sm">
                    {items.map((item, i) => <li key={item.date} className="flex gap-3 py-1"><span className="w-5 text-muted">{i + 1}</span>{slot(item)}</li>)}
                </ol>
                <p className="mt-4 text-sm text-muted">{fill(t.seriesFoot, {name: pick(therapist.name)})}</p>
            </div>
        </section>
    );
}

function Team() {
    const {t, pick, slot, weekday} = useText();
    const db = useDb();
    const busy = useMemo(() => busyFrom(db?.sessions ?? []), [db]);
    return (
        <section id="team" tabIndex={-1} aria-labelledby="team-title" className="row outline-none">
            <Intro id="team-title" title={t.teamTitle} text={t.teamText}/>
            <ul className="cells border-t border-line md:grid-cols-3">
                {THERAPISTS.map((therapist) => {
                    const next = db && nextFree(therapist.id, busy, new Date());
                    return (
                        <li key={therapist.id} className="flex flex-col p-6 md:p-8">
                            <span aria-hidden="true" className="grid size-14 place-items-center rounded-full border border-line bg-card font-mono text-lg">{therapist.initials}</span>
                            <h3 className="mt-5 text-xl font-semibold tracking-tight rtl:tracking-normal">{pick(therapist.name)}</h3>
                            <p className="mt-1 flex-1 text-muted">{pick(therapist.focus)}</p>
                            <p className="mt-5 flex gap-1" aria-label={therapist.days.map((day) => weekday(day)).join(', ')}>
                                {[1, 2, 3, 4, 5, 6].map((day) => <span key={day} aria-hidden="true" className={`grid size-7 place-items-center rounded-md font-mono text-xs ${therapist.days.includes(day) ? 'bg-ink text-card' : 'border border-line text-muted'}`}>{weekday(day, 'narrow')}</span>)}
                            </p>
                            <p className="mt-5 text-sm text-muted">{t.next}</p>
                            <p className="min-h-6 font-mono">{next && slot(next)}</p>
                            <a {...linkTo(`rendez-vous?kine=${therapist.id}`)} className="button button-line mt-4 self-start">{fill(t.bookWith, {name: pick(therapist.name).split(' ')[0]})}</a>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
