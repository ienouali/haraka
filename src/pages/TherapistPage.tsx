import {useStorage} from '@storage-persist/react';
import {useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent} from 'react';
import AssessmentTab from '../components/care/AssessmentTab';
import Charts from '../components/care/Charts';
import {measureOf, openFile, type File} from '../components/care/file';
import ProgramTab from '../components/care/ProgramTab';
import SessionForm from '../components/care/SessionForm';
import {useMedia, useNow} from '../components/agenda/model';
import {Toast, ToastArea, useToast} from '../components/Toast';
import {Arrow, Segmented, StatusLabel} from '../components/ui';
import {workday} from '../data/agenda';
import {useDb} from '../data/db';
import {THERAPISTS, treatmentById, type TherapistId} from '../data/practice';
import {TECHNIQUES} from '../data/rehab';
import {byStart, toIso, type Session} from '../data/rules';
import type {Db} from '../data/seed';
import {fill} from '../i18n';
import {useCare} from '../i18n.care';
import {linkTo, navigate, useQuery} from '../router';

const TABS = ['session', 'assessment', 'progress', 'exercises'] as const;
type Tab = (typeof TABS)[number];

export default function TherapistPage() {
    const db = useDb(), {t} = useCare();
    return db ? <Practice db={db}/> : <main className="min-h-dvh"><p role="status" className="sr-only">{t.loading}</p></main>;
}

function Practice({db}: {db: Db}) {
    const {t, c, pick, long} = useCare();
    const now = useNow(), day = workday(now), wide = useMedia('(min-width: 64rem)');
    const {say, message} = useToast();
    const [therapistId, setTherapistId] = useStorage<TherapistId>('haraka_kine', 'yassine');
    const [list, setList] = useState<'today' | 'all'>('today');
    const asked = useQuery().get('dossier');

    const today = db.sessions.filter((session) => session.date === day && session.therapistId === therapistId && session.status !== 'cancelled').sort(byStart);
    const waiting = today.find(({status}) => status === 'arrived') ?? today.find(({status}) => status === 'confirmed') ?? today[0];
    // Large screens open the next patient by themselves, then stay there: finishing a session must not switch files.
    const first = useMemo(() => waiting?.planId, [therapistId, day]);
    const file = openFile(db, asked ?? (wide ? first : null));
    const plans = db.plans.filter((plan) => plan.therapistId === therapistId).map((plan) => ({plan, patient: db.patients.find(({id}) => id === plan.patientId)!})).sort((a, b) => a.patient.name.localeCompare(b.patient.name));
    const open = (planId: string) => ({...linkTo(`seances?dossier=${planId}`), 'aria-current': file?.plan.id === planId || undefined});
    const row = 'flex min-h-15 items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-soft aria-[current]:bg-soft';

    return (
        <main tabIndex={-1} className="mx-auto max-w-[100rem] px-3 pb-24 pt-5 outline-none sm:px-5">
            {(wide || !file) && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h1 className="title text-[1.75rem] first-letter:uppercase">{long(day)}</h1>
                    <Segmented label={c.choose} value={therapistId} onChange={(id) => { setTherapistId(id); if (asked) navigate('seances', true); }} options={THERAPISTS.map(({id, name}) => [id, pick(name)])}/>
                </div>
            )}
            <div className="grid items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
                {(wide || !file) && (
                    <aside className="card p-3 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
                        <Segmented label={c.file} value={list} onChange={setList} options={[['today', day === toIso(now) ? c.today : t.sessions], ['all', c.all]]}/>
                        <ul className="mt-3">
                            {list === 'today' ? today.map((session) => {
                                const plan = db.plans.find(({id}) => id === session.planId)!, patient = db.patients.find(({id}) => id === plan.patientId)!;
                                return (
                                    <li key={session.id}><a {...open(plan.id)} className={row}>
                                        <span className="font-mono text-sm">{session.time}</span>
                                        <span className="min-w-0 flex-1 leading-snug"><span className={`block truncate font-medium ${session.status === 'done' ? 'text-muted' : ''}`}>{patient.name}</span><span className="block text-sm text-muted">{pick(treatmentById.get(plan.treatmentId)!.label)}</span></span>
                                        <span className="text-sm">{session.status === 'arrived' ? <span className="rounded-full bg-[#dcf2e2] px-2.5 py-1 font-medium text-[#0f4a25]">{c.waits}</span> : session.status !== 'confirmed' && <StatusLabel status={session.status}/>}</span>
                                    </a></li>
                                );
                            }) : plans.map(({plan, patient}) => {
                                const done = db.sessions.filter(({planId, status}) => planId === plan.id && status === 'done').length;
                                return <li key={plan.id}><a {...open(plan.id)} className={row}><span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium">{patient.name}</span><span className="block text-sm text-muted">{pick(treatmentById.get(plan.treatmentId)!.label)}</span></span><span dir="ltr" className="font-mono text-sm text-muted">{done}/{plan.total}</span></a></li>;
                            })}
                        </ul>
                        {list === 'today' && !today.length && <p className="p-3 text-muted">{c.none}</p>}
                    </aside>
                )}
                {file ? <PatientFile key={file.plan.id} db={db} file={file} day={day} today={today} wide={wide} say={say}/> : wide && <p className="card grid min-h-80 place-content-center p-6 text-muted">{c.pick}</p>}
            </div>
            <ToastArea><Toast message={message} say={say}/></ToastArea>
        </main>
    );
}

function PatientFile({db, file, day, today, wide, say}: {db: Db; file: File; day: string; today: Session[]; wide: boolean; say: ReturnType<typeof useToast>['say']}) {
    const {t, c, pick, slot, short, free} = useCare();
    const {plan, patient, sessions, written} = file;
    const session = sessions.find(({date}) => date === day), index = session ? sessions.indexOf(session) + 1 : written.at(-1)?.number ?? 0;
    const [tab, setTab] = useState<Tab>(session && session.status !== 'absent' ? 'session' : 'progress');
    const upcoming = sessions.find(({date, status}) => status === 'confirmed' && date > day);
    const following = session && today.find((item) => item.time > session.time && (item.status === 'confirmed' || item.status === 'arrived'));
    const followingName = following && openFile(db, following.planId)!.patient.name;
    const measure = measureOf(file), assessment = db.assessments.find(({id}) => id === plan.id);
    const labels = {session: c.session, assessment: c.assessment, progress: c.progress, exercises: c.exercises};
    const nextLink = following && <a {...linkTo(`seances?dossier=${following.planId}`)} className="button button-line">{fill(c.next, {name: followingName!, time: following.time})}<Arrow/></a>;

    return (
        <article className="card min-w-0">
            <div className="p-5 pb-0 md:p-7 md:pb-0">
                {!wide && <a {...linkTo('seances')} className="button button-quiet -ms-3 mb-2"><Arrow back/>{c.back}</a>}
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                    <div>
                        <h2 className="title text-[2rem]">{patient.name}</h2>
                        <p className="mt-1 text-muted">{pick(treatmentById.get(plan.treatmentId)!.label)}{plan.doctor && <>{t.comma}{fill(c.doctor, {name: plan.doctor})}</>}</p>
                        {assessment && free(assessment.goal) && <p className="mt-2 max-w-[56ch]" dir="auto">{free(assessment.goal)}</p>}
                    </div>
                    <p className="flex items-center gap-4 sm:block sm:text-end"><span dir="ltr" className="font-mono text-2xl font-medium">{index}<span className="text-muted">/{plan.total}</span></span>{session && <span className="block text-[.9375rem]"><StatusLabel status={session.status}/></span>}</p>
                </div>
                <Tabs tab={tab} onChange={setTab} labels={labels}/>
            </div>
            <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`} className="border-t border-line p-5 md:p-7">
                {tab === 'session' && (session && session.status !== 'absent'
                    ? <SessionForm file={file} session={session} stamp={db.seededAt} say={say} onSaved={() => { setTab('progress'); scrollTo({top: 0}); }} onAssess={() => setTab('assessment')}/>
                    : <div><p className="text-lg font-medium">{session ? c.missed : c.noSession}</p>{upcoming && <p className="mt-1 text-muted">{fill(c.nextIs, {d: slot(upcoming)})}</p>}</div>)}
                {tab === 'assessment' && <AssessmentTab planId={plan.id} assessment={assessment} say={say}/>}
                {tab === 'exercises' && <ProgramTab db={db} plan={plan} say={say}/>}
                {tab === 'progress' && <>
                    <Charts file={file}/>
                    {written.length > 0 && <>
                        <h3 className="mb-2 mt-10 text-lg font-semibold">{c.history}</h3>
                        <ol className="border-t border-line">
                            {[...written].reverse().map(({session: item, note, number}) => (
                                <li key={item.id} className="grid gap-x-6 gap-y-1 border-b border-line py-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
                                    <p><span className="font-medium">{fill(c.nth, {n: number})}</span><span className="block text-sm text-muted">{short(item.date)}</span></p>
                                    <div className="text-[.9375rem]">
                                        <p>{c.painShort} <span dir="ltr" className="whitespace-nowrap font-mono">{note.before} → {note.after}</span>{' · '}{pick(measure.label)} <span dir="ltr" className="whitespace-nowrap font-mono">{note.measure}{measure.unit}</span></p>
                                        <p className="text-muted">{note.techniques.map((id) => pick(TECHNIQUES[id])).join(t.comma)}</p>
                                        {note.text && <p className="mt-1" dir="auto">{free(note.text)}</p>}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </>}
                </>}
                {nextLink && tab !== 'session' && <div className="mt-8 flex justify-end">{nextLink}</div>}
            </div>
        </article>
    );
}

/** Tabs with an underline that slides, moved with the arrow keys. */
function Tabs({tab, labels, onChange}: {tab: Tab; labels: Record<Tab, string>; onChange: (tab: Tab) => void}) {
    const {lang, c} = useCare();
    const bar = useRef<HTMLDivElement>(null);
    const [line, setLine] = useState({left: 0, width: 0});
    const measure = () => {
        const active = bar.current?.querySelector<HTMLElement>('[aria-selected=true]');
        if (active) setLine({left: active.offsetLeft, width: active.offsetWidth});
    };
    useLayoutEffect(measure, [tab, lang]);
    useEffect(() => {
        const observer = new ResizeObserver(measure);
        observer.observe(bar.current!);
        document.fonts.ready.then(measure);
        return () => observer.disconnect();
    }, []);
    const onKeyDown = (event: KeyboardEvent) => {
        const by = {ArrowRight: 1, ArrowLeft: -1}[event.key];
        if (!by) return;
        event.preventDefault();
        const next = TABS[(TABS.indexOf(tab) + by * (lang === 'ar' ? -1 : 1) + TABS.length) % TABS.length];
        onChange(next);
        bar.current!.querySelector<HTMLElement>(`#tab-${next}`)!.focus();
    };
    return (
        <div ref={bar} role="tablist" aria-label={c.file} onKeyDown={onKeyDown} className="relative -mx-3 mt-5 flex overflow-x-auto [scrollbar-width:none]">
            {TABS.map((id) => <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="panel" tabIndex={tab === id ? 0 : -1} onClick={() => onChange(id)} className="min-h-12 px-3 font-medium text-muted transition-colors -outline-offset-4 hover:text-ink aria-selected:text-ink">{labels[id]}</button>)}
            <span aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 bg-ink transition-[translate,width] duration-200" style={{width: line.width - 24, translate: `${line.left + 12}px`}}/>
        </div>
    );
}
