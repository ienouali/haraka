import {useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent} from 'react';
import Grid, {type Column} from '../components/agenda/Grid';
import {indexDb, useMedia, useNow, type Entry, type Placing, type Target} from '../components/agenda/model';
import NewSession from '../components/agenda/NewSession';
import PatientSearch from '../components/agenda/PatientSearch';
import SessionPanel from '../components/agenda/SessionPanel';
import PaymentDialog from '../components/money/PaymentDialog';
import {Toast, ToastArea, useToast} from '../components/Toast';
import {Arrow, Dialog, Segmented} from '../components/ui';
import {mondayOf, placer, workday} from '../data/agenda';
import {accountOf} from '../data/billing';
import {addSession, markSession, placeSession, useDb} from '../data/db';
import {therapistById, THERAPISTS, treatmentById, type TherapistId} from '../data/practice';
import {addDays, freeTimes, openTimes, toDate, toIso, type Session, type Status} from '../data/rules';
import type {Db} from '../data/seed';
import {fill} from '../i18n';
import {useDesk} from '../i18n.agenda';

export default function AgendaPage() {
    const db = useDb();
    const {t} = useDesk();
    return db ? <Agenda db={db}/> : <main className="min-h-dvh"><p role="status" className="sr-only">{t.loading}</p></main>;
}

/** Until the first pointer move places it. */
const OFFSCREEN = {transform: 'translate(-100vw, 0)'};
const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

function Agenda({db}: {db: Db}) {
    const text = useDesk(), {t, d, pick} = text;
    const now = useNow(), today = toIso(now), working = workday(now);
    const wide = useMedia('(min-width: 64rem)'), roomy = useMedia('(min-width: 48rem)');
    const [date, setDate] = useState(working);
    const [wantedView, setView] = useState<'day' | 'week'>('day');
    const [therapistId, setTherapistId] = useState<TherapistId>('salma');
    const [selectedId, setSelected] = useState<string | null>(null);
    const [placing, setPlacing] = useState<Placing | null>(null);
    const [over, setOver] = useState<string | null>(null);
    const [adding, setAdding] = useState<{target: Target | null} | null>(null);
    const [searching, setSearching] = useState(false);
    const [paying, setPaying] = useState<string | null>(null);
    const {say, message} = useToast();
    const ghost = useRef<HTMLDivElement>(null);

    // Week needs room for six columns; phones show one therapist's day.
    const view = roomy ? wantedView : 'day', week = view === 'week', monday = mondayOf(date);
    const {entries, bySlot, busy} = useMemo(() => indexDb(db), [db]);
    const selected = selectedId ? entries.get(selectedId) ?? null : null;
    const columns: Column[] = week ? Array.from({length: 6}, (_, i) => ({therapist: therapistById.get(therapistId)!, date: addDays(monday, i)}))
        : (roomy ? THERAPISTS : [therapistById.get(therapistId)!]).map((therapist) => ({therapist, date}));
    const canPlace = useMemo(() => placer(db, !placing ? {}
        : placing.kind === 'add' ? placing.draft
        : {treatmentId: placing.entry.plan.treatmentId, patientId: placing.entry.patient.id, except: placing.entry.session.id}, now), [db, placing, now]);
    const latest = useRef({canPlace, columns});
    latest.current = {canPlace, columns};

    const mark = async (entry: Entry, status: Status) => {
        const message = {arrived: d.didArrived, done: d.didDone, absent: d.didAbsent, confirmed: d.didFix, cancelled: d.didCancel}[status];
        const undo = await markSession(entry.session.id, status);
        if (status === 'cancelled') setSelected(null);
        if (undo) say(fill(message, {name: entry.patient.name}), undo);
    };
    const put = async (job: Placing, {therapistId: id, slot}: Target) => {
        setPlacing(null);
        const name = job.kind === 'move' ? job.entry.patient.name : job.draft.name;
        const undo = await (job.kind === 'move' ? placeSession(job.entry.session.id, id, slot) : addSession(job.draft, id, slot));
        say(undo ? fill(job.kind === 'move' ? d.didMove : d.didAdd, {name, d: text.slot(slot)}) : d.taken, undo ?? undefined);
    };
    const show = (session: Session) => {
        setDate(session.date);
        setTherapistId(session.therapistId);
        setSelected(session.id);
        setSearching(false);
    };
    const startPlacing = (job: Placing) => {
        setSelected(null);
        setAdding(null);
        setPlacing(job);
    };

    const step = (by: 1 | -1) => setDate((current) => {
        if (week) return addDays(current, by * 7);
        let next = addDays(current, by);
        if (toDate(next).getDay() === 0) next = addDays(next, by);
        return next;
    });

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const typing = (event.target as HTMLElement).closest?.('input, dialog');
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                if (!typing) setSearching(true);
            } else if (event.key === 'Escape' && !typing) {
                setPlacing(null);
                setSelected(null);
            }
        };
        addEventListener('keydown', onKey);
        return () => removeEventListener('keydown', onKey);
    }, []);

    /** Mouse only. Touch scrolls, and uses the move button instead. */
    const grab = (entry: Entry, down: ReactPointerEvent) => {
        if (down.button !== 0 || down.pointerType !== 'mouse' || placing) return;
        let moving = false, target: Target | null = null, turn = 0, turning: Element | null = null;
        const place = (event: PointerEvent) => ghost.current && (ghost.current.style.transform = `translate(${event.clientX + 12}px, ${event.clientY + 12}px)`);
        const onMove = (event: PointerEvent) => {
            if (!moving) {
                if (Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < 6) return;
                moving = true;
                document.body.style.cssText = 'cursor: grabbing; user-select: none';
                startPlacing({kind: 'move', entry, dragging: true});
            }
            requestAnimationFrame(() => place(event));
            const under = document.elementFromPoint(event.clientX, event.clientY), key = under?.closest<HTMLElement>('[data-slot]')?.dataset.slot ?? null;
            setOver(key);
            const [id, day, time] = key?.split(' ') ?? [];
            target = key ? {therapistId: id as TherapistId, slot: {date: day, time}} : null;
            // Holding a card over an arrow or a day turns the page.
            const page = under?.closest('[data-turn]') ?? null;
            if (page !== turning) {
                clearInterval(turn);
                turning = page;
                if (page) turn = window.setInterval(() => (page as HTMLElement).click(), 650);
            }
        };
        const end = (drop: boolean) => {
            clearInterval(turn);
            removeEventListener('pointermove', onMove);
            removeEventListener('pointerup', onUp);
            removeEventListener('pointercancel', onCancel);
            removeEventListener('keydown', onEscape, true);
            if (!moving) return;
            document.body.style.cssText = '';
            setOver(null);
            // The click that ends a drag must not open or book anything.
            const swallow = (event: MouseEvent) => { event.stopPropagation(); event.preventDefault(); };
            addEventListener('click', swallow, {capture: true, once: true});
            setTimeout(() => removeEventListener('click', swallow, true), 50);
            if (drop && target && latest.current.canPlace(target.therapistId, target.slot)) put({kind: 'move', entry, dragging: true}, target);
            else setPlacing(null);
        };
        const onUp = () => end(true), onCancel = () => end(false), onEscape = (event: KeyboardEvent) => event.key === 'Escape' && end(false);
        addEventListener('pointermove', onMove);
        addEventListener('pointerup', onUp);
        addEventListener('pointercancel', onCancel);
        addEventListener('keydown', onEscape, true);
    };

    const dayEntries = [...entries.values()].filter(({session}) => session.date === date);
    const count = (...statuses: Status[]) => dayEntries.filter(({session}) => statuses.includes(session.status)).length;
    const free = THERAPISTS.reduce((sum, {id}) => sum + freeTimes(id, date, busy, now).length, 0);
    const waiting = [...db.waiting].sort((a, b) => a.createdAt - b.createdAt);
    const nextOpen = () => {
        let next = date;
        do next = addDays(next, 1); while (!openTimes(next).length);
        return next;
    };
    const placingName = placing && (placing.kind === 'move' ? placing.entry.patient.name : placing.draft.name);
    const panel = selected && (
        <SessionPanel
            entry={selected} account={accountOf(db, selected.plan)} onPay={() => setPaying(selected.plan.id)} now={now} working={working} onMark={(status) => mark(selected, status)} onCancel={() => mark(selected, 'cancelled')} onJump={show}
            onMove={() => startPlacing({kind: 'move', entry: selected, dragging: false})}
        />
    );

    return (
        <main tabIndex={-1} className="mx-auto max-w-[100rem] px-3 pb-24 pt-5 outline-none sm:px-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
                <h1 className="title me-1 text-[1.75rem] first-letter:uppercase" aria-live="polite">{week ? `${text.day(monday)} – ${text.day(addDays(monday, 5))}` : text.long(date)}</h1>
                <div className="flex items-center gap-2">
                    <button type="button" data-turn aria-label={week ? d.prevWeek : d.prevDay} onClick={() => step(-1)} className="button button-line button-icon"><Arrow back/></button>
                    <button type="button" data-turn aria-label={week ? d.nextWeek : d.nextDay} onClick={() => step(1)} className="button button-line button-icon"><Arrow/></button>
                    {(week ? mondayOf(working) !== monday : date !== working) && <button type="button" onClick={() => setDate(working)} className="button button-line">{working === today ? d.today : <span className="first-letter:uppercase">{text.short(working)}</span>}</button>}
                </div>
                <div className="ms-auto flex flex-wrap items-center gap-2 max-sm:w-full">
                    {roomy && <Segmented label={d.view} value={view} onChange={setView} options={[['day', d.day], ['week', d.week]]}/>}
                    <button type="button" onClick={() => setSearching(true)} className="button button-line"><svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.500"/><path d="m10.500 10.500 3 3"/></svg><span className="max-sm:sr-only lg:max-xl:sr-only">{d.search}</span><kbd dir="ltr" className="ms-1 rounded border border-line px-1 font-mono text-xs text-muted max-xl:hidden">{SHORTCUT}</kbd></button>
                    <button type="button" onClick={() => setAdding({target: null})} className="button max-sm:flex-1">{d.add}</button>
                </div>
            </div>
            {working !== today && date === working && <p className="mt-2 text-[.9375rem] text-muted">{d.closedNow}</p>}

            {!week && (
                <nav aria-label={d.week} className="mt-4 grid grid-cols-6 gap-1 sm:max-w-xl">
                    {Array.from({length: 6}, (_, i) => addDays(monday, i)).map((day) => {
                        const total = [...bySlot.values()].filter(({session}) => session.date === day).length, open = openTimes(day).length > 0;
                        return (
                            <button key={day} type="button" data-turn aria-current={day === date ? 'date' : undefined} aria-label={`${text.long(day)}${t.comma}${open ? fill(d.sessionsCount, {n: total}) : t.closed}`} onClick={() => setDate(day)} className="rounded-[5px] py-1.5 text-center leading-tight text-muted transition-colors hover:bg-soft aria-[current]:bg-brand aria-[current]:text-card">
                                <span className="block text-[.8125rem]">{text.weekday(toDate(day).getDay(), 'short').replace('.', '')}</span><span className="block font-mono text-lg font-medium">{Number(day.slice(8))}</span><span className="block font-mono text-xs">{open ? total : '–'}</span>
                            </button>
                        );
                    })}
                </nav>
            )}
            {(week || !roomy) && <div className="mt-4"><Segmented label={t.therapist} value={therapistId} onChange={setTherapistId} options={THERAPISTS.map(({id, name}) => [id, roomy ? pick(name) : pick(name).split(' ')[0]])}/></div>}

            <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <section aria-label={d.agenda} className="min-w-0 overflow-clip rounded-xl border border-line [&>div]:-mb-px">
                    {!week && !openTimes(date).length ? (
                        <div className="grid min-h-80 place-content-center justify-items-center gap-4 bg-card p-6 text-center"><p className="text-lg font-medium">{d.closedDay}</p><button type="button" className="button" onClick={() => setDate(nextOpen())}>{fill(d.goTo, {d: text.long(nextOpen())})}</button></div>
                    ) : (
                        <Grid
                            columns={columns} week={week} now={now} working={working} bySlot={bySlot} selected={selectedId} placing={placing} over={over} canPlace={canPlace} onGrab={grab}
                            onSelect={(entry) => (placing ? setPlacing(null) : setSelected(entry.session.id === selectedId ? null : entry.session.id))} onArrived={(entry) => mark(entry, 'arrived')}
                            onSlot={(target) => (placing ? put(placing, target) : setAdding({target}))} onDay={(day) => { setDate(day); setView('day'); }}
                        />
                    )}
                </section>

                <aside className="card p-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
                    {wide && selected ? <>
                        <div className="mb-3 flex items-start justify-between gap-3"><h2 className="title text-2xl">{selected.patient.name}</h2><button type="button" aria-label={d.close} onClick={() => setSelected(null)} className="button button-quiet button-icon -me-2 -mt-1.5"><svg viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button></div>
                        {panel}
                    </> : <>
                        {!week && <>
                            <h2 className="font-semibold">{d.summary}</h2>
                            <dl className="mt-3 grid grid-cols-4 border-b border-line pb-5 lg:grid-cols-2 lg:gap-y-4">
                                {([[d.planned, dayEntries.length, ''], [d.here, count('arrived', 'done'), 'text-green'], [d.missing, count('absent'), 'text-red'], [d.free, free, '']] as const).map(([label, value, tone]) => <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-muted">{label}</dt><dd className={`font-mono text-3xl font-medium leading-tight tracking-tight ${value ? tone : ''}`}>{value}</dd></div>)}
                            </dl>
                        </>}
                        <h2 className={`font-semibold ${week ? '' : 'mt-5'}`}>{d.waiting}</h2>
                        <p className="mt-0.5 text-sm text-muted">{waiting.length ? d.waitingText : d.nobody}</p>
                        <ul className="mt-2">
                            {waiting.map((person) => (
                                <li key={person.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0 last:pb-0">
                                    <div className="min-w-0 leading-snug"><p className="truncate font-medium">{person.name}</p><p className="text-sm text-muted">{pick(treatmentById.get(person.treatmentId)!.label)}{t.comma}{d[`part_${person.part}`]}</p></div>
                                    <button type="button" aria-label={`${d.place}${t.comma}${person.name}`} className="button button-line" onClick={() => { startPlacing({kind: 'add', draft: {name: person.name, phone: person.phone, treatmentId: person.treatmentId, waitingId: person.id}}); scrollTo({top: 0, behavior: 'smooth'}); }}>{d.place}</button>
                                </li>
                            ))}
                        </ul>
                    </>}
                </aside>
            </div>

            {!wide && selected && <Dialog title={selected.patient.name} onClose={() => setSelected(null)}>{panel}</Dialog>}
            {searching && <PatientSearch db={db} now={now} onPick={show} onClose={() => setSearching(false)}/>}
            {adding && <NewSession db={db} now={now} target={adding.target} onClose={() => setAdding(null)} onDone={(draft) => { const {target} = adding; setAdding(null); if (target) put({kind: 'add', draft}, target); else startPlacing({kind: 'add', draft}); }}/>}
            {placing?.kind === 'move' && placing.dragging && <div ref={ghost} aria-hidden="true" style={OFFSCREEN} className="pointer-events-none fixed left-0 top-0 z-50 rounded-lg bg-ink px-3 py-2 text-[.9375rem] font-medium text-card shadow-lg">{placingName}</div>}

            <ToastArea>
                {placing && !(placing.kind === 'move' && placing.dragging) ? (
                    <div className="toast pointer-events-auto flex max-w-full items-center gap-4 rounded-3xl bg-ink py-2 pe-2 ps-5 text-card shadow-xl"><p className="leading-snug"><span className="font-medium">{fill(d.placing, {name: placingName!})}</span><span className="block text-sm text-[#c9c8c4]">{d.placingHint}</span></p><button type="button" className="button button-line" onClick={() => setPlacing(null)}>{d.stop}</button></div>
                ) : <Toast message={message} say={say}/>}
            </ToastArea>
            {paying && <PaymentDialog db={db} planId={paying} onClose={() => setPaying(null)}/>}
        </main>
    );
}
