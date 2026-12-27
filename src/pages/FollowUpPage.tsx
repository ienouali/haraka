import {useMemo, useState} from 'react';
import Charts from '../components/care/Charts';
import {openFile} from '../components/care/file';
import HomeProgram from '../components/care/HomeProgram';
import YourPayments from '../components/money/YourPayments';
import SlotPicker from '../components/SlotPicker';
import {Dialog, STATUS_COLOR, StatusLabel} from '../components/ui';
import {cancelSession, moveSession, useDb} from '../data/db';
import {therapistById, treatmentById} from '../data/practice';
import {busyFrom, byStart, canChange, SESSION_MINUTES, startOf, toDate, toIso, type Session, type Slot} from '../data/rules';
import {download} from '../download';
import {fill} from '../i18n';
import {useCare} from '../i18n.care';
import {linkTo} from '../router';

export default function FollowUpPage() {
    const text = useCare(), {t, c, pick} = text;
    const db = useDb();
    const query = useMemo(() => new URLSearchParams(location.search), []);
    const [planId, setPlanId] = useState(query.get('serie'));
    const [moving, setMoving] = useState<Session | null>(null);
    const [cancelling, setCancelling] = useState<Session | null>(null);
    const [error, setError] = useState('');

    if (!db) return <main className="min-h-dvh p-8"><p role="status" className="sr-only">{t.loading}</p></main>;
    const now = new Date();
    // A link to a series shows its own patient, even if someone else booked since in another tab.
    const owner = db.plans.find(({id}) => id === query.get('serie'))?.patientId ?? db.me;
    const patient = db.patients.find(({id}) => id === owner)!;
    const plans = db.plans.filter(({patientId}) => patientId === patient.id).sort((a, b) => b.createdAt - a.createdAt);
    const plan = plans.find(({id}) => id === planId) ?? plans[0];
    const sessions = db.sessions.filter((session) => session.planId === plan.id).sort(byStart);
    const treatment = treatmentById.get(plan.treatmentId)!, therapist = therapistById.get(plan.therapistId)!;
    const file = openFile(db, plan.id);
    const done = sessions.filter(({status}) => status === 'done').length;
    const upcoming = sessions.filter((session) => session.status === 'confirmed' && startOf(session) > now);
    const [next] = upcoming;
    const fresh = query.has('nouveau') && query.get('serie') === plan.id;
    const daysLeft = next && Math.round((toDate(next.date).getTime() - toDate(toIso(now)).getTime()) / 86_400_000);

    const addToCalendar = () => {
        const stamp = ({date, time}: Slot, plus = 0) => {
            const at = new Date(startOf({date, time}).getTime() + plus * 60_000);
            return `${toIso(at).replaceAll('-', '')}T${String(at.getHours()).padStart(2, '0')}${String(at.getMinutes()).padStart(2, '0')}00`;
        };
        const events = upcoming.flatMap((session) => ['BEGIN:VEVENT', `UID:${session.id}@haraka.demo`, `DTSTAMP:${stamp({date: toIso(now), time: '08:00'})}`, `DTSTART:${stamp(session)}`, `DTEND:${stamp(session, SESSION_MINUTES)}`, `SUMMARY:Haraka\\, ${pick(treatment.label)}\\, ${pick(therapistById.get(session.therapistId)!.name)}`, 'END:VEVENT']);
        download('haraka.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Haraka//Demo//FR', ...events, 'END:VCALENDAR', ''].join('\r\n'));
    };

    return (
        <main tabIndex={-1} className="outline-none">
            <div className="frame min-h-[80dvh]">
                <div className="p-5 pt-10 md:p-8 md:pt-14">
                    <h1 className="title text-[clamp(2.25rem,5vw,3.25rem)]">{fresh ? t.booked : fill(t.hello, {name: patient.name.split(' ')[0]})}</h1>
                    <p className="mt-2 text-lg text-muted">{fresh ? t.bookedText : `${pick(treatment.label)}${t.comma}${pick(therapist.name)}`}</p>
                    {plans.length > 1 && (
                        <div role="group" aria-label={t.yourCare} className="mt-6 flex flex-wrap gap-2">
                            {plans.map((item) => <button key={item.id} type="button" aria-pressed={item === plan} onClick={() => setPlanId(item.id)} className="button button-line">{pick(treatmentById.get(item.treatmentId)!.label)}<span className="font-mono text-muted">{item.total}</span></button>)}
                        </div>
                    )}
                </div>

                <div className="row grid lg:grid-cols-2">
                    <section aria-label={fill(t.doneOf, {n: plan.total})} className="p-5 py-8 md:p-8">
                        <p className="flex items-baseline gap-3"><span className="font-mono text-[5rem] font-medium leading-none tracking-[-.06em]">{done}</span><span className="text-lg text-muted">{fill(t.doneOf, {n: plan.total})}</span></p>
                        <div aria-hidden="true" className="mt-6 flex gap-1">{sessions.map((session) => <span key={session.id} className={`h-9 flex-1 rounded-sm ${session.status === 'confirmed' ? (session === next ? 'bg-blue' : 'bg-line') : STATUS_COLOR[session.status]}`}/>)}</div>
                    </section>
                    <section aria-labelledby="next" className="border-line panel p-5 py-8 max-lg:border-t md:p-8 lg:border-s">
                        <h2 id="next" className="font-medium text-muted">{t.nextOne}</h2>
                        {next ? <>
                            <p className="title mt-1 text-3xl first-letter:uppercase">{text.long(next.date)}</p>
                            <p className="mt-1 text-lg"><span className="font-mono">{next.time}</span>{t.comma}{pick(therapistById.get(next.therapistId)!.name)}</p>
                            <p className="mt-1 text-muted first-letter:uppercase">{text.inDays(daysLeft)}</p>
                            <div className="mt-6 flex flex-wrap gap-2">
                                {canChange(next, now) ? <><button type="button" className="button" onClick={() => setMoving(next)}>{t.move}</button><button type="button" className="button button-line" onClick={() => setCancelling(next)}>{t.cancel}</button></> : <p className="w-full font-medium text-amber">{t.tooLate}</p>}
                                <button type="button" className="button button-line" onClick={addToCalendar}>{t.addCalendar}</button>
                            </div>
                        </> : <><p className="mt-1 text-xl">{t.noNext}</p><a {...linkTo('rendez-vous')} className="button mt-5">{t.book}</a></>}
                    </section>
                </div>

                {file && file.written.length > 0 && (
                    <section aria-labelledby="progress" className="row p-5 py-10 md:px-8">
                        <h2 id="progress" className="title text-2xl">{c.yourProgress}</h2>
                        <p className="mb-6 mt-1 text-muted">{c.measureNote}</p>
                        <Charts file={file}/>
                    </section>
                )}
                <HomeProgram db={db} planId={plan.id}/>
                <YourPayments db={db} plan={plan}/>

                <section aria-labelledby="all" className="row">
                    <h2 id="all" className="title p-5 pb-4 pt-10 text-2xl md:px-8">{t.all}</h2>
                    <ol className="border-t border-line">
                        {sessions.map((session, i) => {
                            const open = session.status === 'cancelled' || (session.status === 'confirmed' && canChange(session, now));
                            return (
                                <li key={session.id} className="grid min-h-14 grid-cols-[1.75rem_1fr_auto] items-center gap-x-3 border-b border-line px-5 py-2 last:border-0 sm:grid-cols-[2rem_1fr_5rem_8rem_12rem] md:px-8">
                                    <span className="font-mono text-sm text-muted">{i + 1}</span>
                                    <span className={`first-letter:uppercase ${session.status === 'cancelled' ? 'text-muted line-through' : ''}`}>{text.long(session.date)}</span>
                                    <span className="font-mono">{session.time}</span>
                                    <span className="text-[.9375rem] max-sm:col-start-2"><StatusLabel status={session.status}/></span>
                                    <span className="-me-3 flex justify-end max-sm:col-span-2 max-sm:col-start-2 max-sm:-ms-3 max-sm:justify-start">
                                        {open && <button type="button" aria-label={`${session.status === 'cancelled' ? t.rebook : t.move}, ${text.long(session.date)}`} onClick={() => setMoving(session)} className="button button-quiet">{session.status === 'cancelled' ? t.rebook : t.move}</button>}
                                        {open && session.status === 'confirmed' && <button type="button" aria-label={`${t.cancel}, ${text.long(session.date)}`} onClick={() => setCancelling(session)} className="button button-quiet">{t.cancel}</button>}
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            </div>

            {moving && <SlotPicker title={t.change} therapistId={moving.therapistId} slot={moving} busy={busyFrom(db.sessions)} error={error} onClose={() => { setMoving(null); setError(''); }} onPick={async (slot) => { if (await moveSession(moving.id, slot)) { setMoving(null); setError(''); } else setError(t.failed); }}/>}
            {cancelling && (
                <Dialog title={t.cancelTitle} onClose={() => setCancelling(null)}>
                    <p className="font-medium">{text.long(cancelling.date)}{t.comma}<span className="font-mono">{cancelling.time}</span></p>
                    <p className="mt-2 text-muted">{t.cancelText}</p>
                    <div className="mt-6 flex flex-wrap justify-end gap-2">
                        <button type="button" className="button button-line" onClick={() => setCancelling(null)}>{t.keep}</button>
                        <button type="button" className="button button-danger" onClick={async () => { await cancelSession(cancelling.id); setCancelling(null); }}>{t.cancel}</button>
                    </div>
                </Dialog>
            )}
        </main>
    );
}
