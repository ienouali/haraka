import {useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode} from 'react';
import MonthGrid, {monthsOf, type Mark} from '../components/MonthGrid';
import SlotPicker from '../components/SlotPicker';
import {Arrow, Glyph} from '../components/ui';
import {book, useDb} from '../data/db';
import {therapistById, THERAPISTS, treatmentById, TREATMENTS, type TherapistId, type TreatmentId} from '../data/practice';
import {addDays, bestTherapist, busyFrom, planSeries, TIMES, toIso, type SeriesItem, type Slot} from '../data/rules';
import {fill, phoneDigits, useText} from '../i18n';
import {navigate} from '../router';

const COUNTS = [5, 10, 15, 20];

export default function BookingPage() {
    const text = useText(), {t, pick, price} = text;
    const db = useDb();
    const query = useMemo(() => new URLSearchParams(location.search), []);
    const wanted = therapistById.get(query.get('kine') as TherapistId);
    const [wantedStep, setStep] = useState(treatmentById.has(query.get('soin') as TreatmentId) ? 2 : 1);
    const [treatmentId, setTreatmentId] = useState<TreatmentId | null>(treatmentById.get(query.get('soin') as TreatmentId)?.id ?? null);
    const [prescribed, setPrescribed] = useState(true);
    const [wantedCount, setCount] = useState(10);
    const [doctor, setDoctor] = useState('');
    const [choice, setChoice] = useState<TherapistId | 'any'>(wanted?.id ?? 'any');
    const [days, setDays] = useState<number[]>(wanted ? wanted.days.slice(0, 1) : [1, 4]);
    const [time, setTime] = useState('10:00');
    /** Sessions the patient placed by hand, by position in the series. */
    const [edits, setEdits] = useState<Record<number, Slot>>({});
    const [editing, setEditing] = useState<number | null>(null);
    const [errors, setErrors] = useState<{name?: string; phone?: string}>({});
    const [taken, setTaken] = useState(false);
    const [sending, setSending] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const count = prescribed ? wantedCount : 1;
    // After a reload, the browser's history can point at a step whose answers are gone.
    const step = treatmentId ? wantedStep : 1;

    const now = useMemo(() => new Date(), [db]);
    const busy = useMemo(() => busyFrom(db?.sessions ?? []), [db]);
    const from = addDays(toIso(now), 1);
    const able = THERAPISTS.filter(({treats}) => treatmentId && treats.includes(treatmentId));
    const chosen = choice !== 'any' && able.some(({id}) => id === choice) ? choice : 'any';
    const therapistId = useMemo(
        () => (chosen !== 'any' ? chosen : treatmentId && days.length ? bestTherapist(treatmentId, {count, days, time, from}, busy, now) : null),
        [chosen, treatmentId, count, days, time, from, busy, now],
    );
    const items: SeriesItem[] = useMemo(() => {
        if (!therapistId) return [];
        const blocked = new Set(busy);
        // Slots placed by hand are no longer available to the rest of the series.
        for (const slot of Object.values(edits)) blocked.add(`${therapistId} ${slot.date} ${slot.time}`);
        return planSeries({count, days, time, therapistId, from}, blocked, now).map((item, i) => (edits[i] && !busy.has(`${therapistId} ${edits[i].date} ${edits[i].time}`) ? {...edits[i], moved: false} : item));
    }, [therapistId, count, days, time, from, busy, now, edits]);
    const sorted = [...items].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    const moved = items.filter((item) => item.moved).length;
    // Another tab can take a slot while this one is being reviewed: never confirm times the patient hasn't seen.
    const series = sorted.map(({date, time}) => `${date} ${time}`).join();
    const reviewed = useRef('');
    useEffect(() => { reviewed.current = series; }, [step, edits, taken, taken && series]);
    const change = <T,>(set: (value: T) => void) => (value: T) => {
        set(value);
        setEdits({});
        setTaken(false);
    };

    // The browser's back button goes back one step.
    useEffect(() => {
        const onPop = (event: PopStateEvent) => setStep(event.state?.step ?? 1);
        history.replaceState({...history.state, step, depth: 0}, '');
        addEventListener('popstate', onPop);
        return () => removeEventListener('popstate', onPop);
    }, []);
    const go = (next: number) => {
        history.pushState({step: next, depth: (history.state?.depth ?? 0) + 1}, '');
        setStep(next);
        scrollTo(0, 0);
        requestAnimationFrame(() => heading.current?.focus({preventScroll: true}));
    };
    const back = () => {
        if (history.state?.depth) return history.back();
        history.replaceState({step: step - 1, depth: 0}, '');
        setStep(step - 1);
    };

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = event.currentTarget, data = new FormData(form);
        const name = String(data.get('name')).trim(), phone = phoneDigits(String(data.get('phone')));
        const found = {name: name ? undefined : t.nameError, phone: /^0[5-7]\d{8}$/.test(phone) ? undefined : t.phoneError};
        setErrors(found);
        if (found.name || found.phone) return form.querySelector<HTMLElement>(`[name="${found.name ? 'name' : 'phone'}"]`)?.focus();
        if (series !== reviewed.current) return setTaken(true);
        setSending(true);
        const plan = await book({treatmentId: treatmentId!, therapistId: therapistId!, doctor, name, phone, slots: sorted.map(({date, time}) => ({date, time}))});
        setSending(false);
        if (plan) navigate(`suivi?serie=${plan}&nouveau=1`, true);
        else {
            setEdits({});
            setTaken(true);
        }
    };

    const treatment = treatmentId && treatmentById.get(treatmentId);
    const therapist = therapistId && therapistById.get(therapistId);
    const titles = [t.step1, t.step2, t.step3, t.step4];
    const nav = (enabled: boolean) => (
        <div className="mt-10 flex justify-between gap-3">
            {step > 1 ? <button type="button" className="button button-line" onClick={back}><Arrow back/>{t.back}</button> : <span/>}
            {step < 4 && <button type="button" className="button sm:px-6" disabled={!enabled} onClick={() => go(step + 1)}>{t.continue}<Arrow/></button>}
        </div>
    );

    return (
        <main tabIndex={-1} className="outline-none">
            <div className="frame grid min-h-[80dvh] grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_21rem]">
                <div className="p-4 pb-16 pt-8 sm:p-5 md:p-10">
                    <div className="flex items-center gap-4">
                        <p className="whitespace-nowrap font-mono text-sm text-muted">{fill(t.stepOf, {n: step})}</p>
                        <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1.5">{titles.map((title, i) => <span key={title} className={`h-1 rounded-full transition-colors duration-300 ${i < step ? 'bg-ink' : 'bg-line'}`}/>)}</div>
                    </div>
                    <h1 ref={heading} tabIndex={-1} className="title mb-7 mt-7 text-[clamp(2rem,4.5vw,2.75rem)] outline-none">{titles[step - 1]}</h1>

                    {step === 1 && <>
                        <div role="radiogroup" aria-label={t.step1} className="grid gap-3 sm:grid-cols-2">
                            {TREATMENTS.map(({id, label, detail, glyph}) => (
                                <label key={id} className="tile tile-rich flex items-center gap-4 p-4">
                                    <input type="radio" name="treatment" checked={treatmentId === id} onChange={() => change(setTreatmentId)(id)}/>
                                    <Glyph glyph={glyph} className="size-11 shrink-0"/><span><span className="block font-semibold">{pick(label)}</span><span className="block text-[.9375rem] leading-snug text-muted">{pick(detail)}</span></span>
                                </label>
                            ))}
                        </div>
                        {nav(!!treatmentId)}
                    </>}

                    {step === 2 && <>
                        <div role="radiogroup" aria-label={t.step2} className="grid gap-3 sm:grid-cols-2">
                            {([[true, t.hasRx, t.hasRxText], [false, t.noRx, t.noRxText]] as const).map(([value, label, detail]) => (
                                <label key={label} className="tile tile-rich p-4"><input type="radio" name="prescribed" checked={prescribed === value} onChange={() => change(setPrescribed)(value)}/><span className="block font-semibold">{label}</span><span className="block text-[.9375rem] leading-snug text-muted">{detail}</span></label>
                            ))}
                        </div>
                        {prescribed && <>
                            <p id="count" className="mb-2 mt-8 font-medium">{t.count}</p>
                            <div role="group" aria-labelledby="count" className="flex flex-wrap items-center gap-2">
                                <div className="flex items-center gap-1">
                                    <button type="button" aria-label={t.less} disabled={count <= 2} onClick={() => change(setCount)(count - 1)} className="button button-line button-icon text-xl">−</button>
                                    <output className="w-12 text-center font-mono text-xl font-medium">{count}</output>
                                    <button type="button" aria-label={t.more} disabled={count >= 30} onClick={() => change(setCount)(count + 1)} className="button button-line button-icon text-xl">+</button>
                                </div>
                                {COUNTS.map((value) => <button key={value} type="button" aria-pressed={count === value} onClick={() => change(setCount)(value)} className="button button-line min-w-12 px-3 font-mono">{value}</button>)}
                            </div>
                            <Field name="doctor" label={t.doctor} hint={t.bringRx}><input id="doctor" className="input" value={doctor} onChange={(event) => setDoctor(event.target.value)} placeholder="Dr" aria-describedby="doctor-help"/></Field>
                        </>}
                        {nav(true)}
                    </>}

                    {step === 3 && <>
                        <p className="mb-2 font-medium">{t.therapist}</p>
                        {wanted && !able.includes(wanted) && <p className="mb-3 text-amber">{fill(t.otherCare, {name: pick(wanted.name)})}</p>}
                        <div role="radiogroup" aria-label={t.therapist} className="grid gap-2 sm:grid-cols-2">
                            {[null, ...able].map((item) => (
                                <label key={item?.id ?? 'any'} className="tile tile-rich flex items-center gap-3 p-3">
                                    <input type="radio" name="therapist" checked={chosen === (item?.id ?? 'any')} onChange={() => { change(setChoice)(item?.id ?? 'any'); if (item) setDays((current) => current.filter((day) => item.days.includes(day))); }}/>
                                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-line font-mono text-sm">{item?.initials ?? '✓'}</span>
                                    <span><span className="block font-medium">{item ? pick(item.name) : t.any}</span>{!item && <span className="block text-sm leading-snug text-muted">{t.anyText}</span>}</span>
                                </label>
                            ))}
                        </div>
                        <p className="mt-8 font-medium">{t.days}</p>
                        <p className="mb-2 text-[.9375rem] text-muted">{t.daysHint}</p>
                        <div role="group" aria-label={t.days} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                            {[1, 2, 3, 4, 5, 6].map((day) => {
                                const off = chosen !== 'any' && !therapistById.get(chosen)!.days.includes(day), on = days.includes(day);
                                return <label key={day} className="tile grid h-12 place-items-center font-medium max-sm:text-[.9375rem]"><input type="checkbox" checked={on} disabled={off || (!on && days.length >= 3)} onChange={() => change(setDays)(on ? days.filter((item) => item !== day) : [...days, day].sort())}/><span className="inline-block first-letter:uppercase">{text.weekday(day)}</span></label>;
                            })}
                        </div>
                        {days.length ? <>
                            <p className="mb-2 mt-8 font-medium">{t.time}</p>
                            {(['morning', 'afternoon'] as const).map((part) => (
                                <div key={part} role="radiogroup" aria-label={`${t.time}, ${t[part]}`} className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                                    {TIMES[part].map((value) => <TimeTile key={value} value={value} checked={time === value} onChange={() => change(setTime)(value)} moves={movesAt(value)}/>)}
                                </div>
                            ))}
                            {items.length > 0 && preview()}
                        </> : <p role="status" className="mt-6 font-medium text-amber">{t.dayFirst}</p>}
                        {nav(items.length === count)}
                    </>}

                    {step === 4 && (
                        <form noValidate onSubmit={submit} onInput={(event) => setErrors({...errors, [(event.target as HTMLInputElement).name]: undefined})}>
                            {taken && <p role="alert" className="mb-6 rounded-lg border border-amber p-4 font-medium text-amber">{t.taken}</p>}
                            <p className="mb-6 rounded-lg bg-soft p-4 text-[.9375rem]">{t.fake}</p>
                            <Field name="name" label={t.name} error={errors.name}><input id="name" name="name" autoComplete="off" className="input" aria-invalid={!!errors.name} aria-describedby={errors.name && 'name-help'}/></Field>
                            <Field name="phone" label={t.phone} error={errors.phone} hint={t.phoneHint}><input id="phone" name="phone" type="tel" dir="ltr" autoComplete="off" className="input" aria-invalid={!!errors.phone} aria-describedby="phone-help"/></Field>
                            {preview()}
                            <div className="mt-10 flex flex-wrap justify-between gap-3">
                                <button type="button" className="button button-line" onClick={back}><Arrow back/>{t.back}</button>
                                <button type="submit" className="button px-6 max-sm:flex-1" disabled={sending || !items.length}>{sending ? t.confirming : t.confirm}</button>
                            </div>
                        </form>
                    )}
                </div>

                <aside aria-label={t.summary} className="border-line panel max-lg:border-t lg:border-s">
                    <div className="p-6 lg:sticky lg:top-16 lg:p-8">
                        <h2 className="text-lg font-semibold">{t.summary}</h2>
                        <dl className="mt-4 grid gap-4">
                            {treatment && <Row label={t.care} value={pick(treatment.label)}/>}
                            {step > 1 && <Row label={t.sessions} value={prescribed ? String(count) : t.assessment}/>}
                            {step > 2 && therapist && <Row label={t.therapist} value={pick(therapist.name)}/>}
                            {step > 2 && days.length > 0 && <Row label={t.days} value={`${days.map((day) => text.weekday(day)).join(t.comma)}${t.comma}${time}`}/>}
                            {treatment && step > 1 && <div className="border-t border-line pt-4"><dt className="text-sm text-muted">{t.total}</dt><dd className="font-mono text-2xl font-medium tracking-tight">{price(treatment.price * count)}</dd><dd className="text-sm text-muted">{t.payThere}</dd></div>}
                        </dl>
                    </div>
                </aside>
            </div>
            {editing !== null && therapistId && (
                <SlotPicker
                    title={t.change} therapistId={therapistId} slot={items[editing]}
                    busy={new Set([...busy, ...items.map((item) => `${therapistId} ${item.date} ${item.time}`)])}
                    onClose={() => setEditing(null)}
                    onPick={(slot) => { setEdits({...edits, [editing]: slot}); setEditing(null); }}
                />
            )}
        </main>
    );

    /** How many sessions couldn't keep this time, or null when it never fits. */
    function movesAt(value: string) {
        if (!treatmentId || !therapistId) return null;
        const id = chosen === 'any' ? bestTherapist(treatmentId, {count, days, time: value, from}, busy, now) : therapistId;
        const list = planSeries({count, days, time: value, therapistId: id, from}, busy, now);
        const off = list.filter((item) => item.moved).length;
        return off === list.length ? null : off;
    }

    function preview() {
        const marks = new Map(items.map((item): [string, Mark] => [item.date, {tone: item.moved ? 'moved' : 'plan', label: item.time}]));
        return (
            <section aria-labelledby="preview" className="card panel mt-8 p-5">
                <h2 id="preview" className="text-lg font-semibold">{t.yourSeries}</h2>
                {sorted.length > 1 && <p className="text-muted">{fill(t.seriesDates, {a: text.day(sorted[0].date), b: text.day(sorted.at(-1)!.date), name: pick(therapist!.name)})}</p>}
                {moved > 0 && <p className="mt-2 text-[.9375rem] font-medium text-amber">{fill(moved === 1 ? t.movedOne : t.movedNote, {n: moved, t: time})}</p>}
                {step === 3 && sorted.length > 1 && <div className="mt-5 grid gap-6 sm:grid-cols-2">{monthsOf(sorted.map(({date}) => date)).map((month) => <MonthGrid key={month} month={month} marks={marks}/>)}</div>}
                <ol className="mt-5 border-t border-line">
                    {sorted.map((item, i) => (
                        <li key={`${item.date}${item.time}`} className="flex min-h-12 items-center gap-3 border-b border-line last:border-0">
                            <span className="w-6 font-mono text-sm text-muted">{i + 1}</span>
                            <span className="flex-1 first-letter:uppercase max-sm:hidden">{text.long(item.date)}</span>
                            <span className="flex-1 first-letter:uppercase sm:hidden">{text.short(item.date)}</span>
                            {item.moved && <span className="text-sm font-medium text-amber max-sm:hidden">{t.moved}</span>}
                            <span className={`font-mono ${item.moved ? 'text-amber' : ''}`}>{item.time}</span>
                            <button type="button" aria-label={`${t.changeIt}, ${text.long(item.date)}`} onClick={() => setEditing(items.indexOf(item))} className="button button-quiet -me-3">{t.changeIt}</button>
                        </li>
                    ))}
                </ol>
            </section>
        );
    }
}

function TimeTile({value, checked, moves, onChange}: {value: string; checked: boolean; moves: number | null; onChange: () => void}) {
    const {t} = useText();
    return (
        <label className="tile grid h-16 content-center justify-items-center">
            <input type="radio" name="time" checked={checked} disabled={moves === null && !checked} onChange={onChange}/>
            <span className="font-mono text-lg font-medium leading-tight">{value}</span>
            <span className={`text-xs ${moves === 0 ? 'text-green' : moves ? 'text-amber' : ''}`}>{moves === null ? t.noSlot : moves ? fill(t.toMove, {n: moves}) : t.allFree}</span>
        </label>
    );
}
const Row = ({label, value}: {label: string; value: string}) => <div><dt className="text-sm text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>;
const Field = ({name, label, error, hint, children}: {name: string; label: string; error?: string; hint?: string; children: ReactNode}) => (
    <div className="mt-5 max-w-md">
        <label htmlFor={name} className="mb-1.5 block font-medium">{label}</label>
        {children}
        {(error || hint) && <p id={`${name}-help`} className={`mt-1.5 text-sm ${error ? 'font-medium text-red' : 'text-muted'}`}>{error ?? hint}</p>}
    </div>
);
