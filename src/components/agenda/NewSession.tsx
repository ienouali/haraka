import {useState, type FormEvent} from 'react';
import {leftToPlace, placer, suits} from '../../data/agenda';
import type {Draft} from '../../data/db';
import {therapistById, treatmentById, TREATMENTS, type TreatmentId} from '../../data/practice';
import type {Db, Patient} from '../../data/seed';
import {fill, phoneDigits} from '../../i18n';
import {useDesk} from '../../i18n.agenda';
import {Dialog} from '../ui';
import {findPatients, type Target} from './model';

/** With a target the session goes there; without one the desk picks the slot afterwards. */
export default function NewSession({db, now, target, onDone, onClose}: {db: Db; now: Date; target: Target | null; onDone: (draft: Draft) => void; onClose: () => void}) {
    const {t, d, pick, long} = useDesk();
    const [query, setQuery] = useState('');
    const [known, setKnown] = useState<Patient | null>(null);
    const [phone, setPhone] = useState('');
    const [care, setCare] = useState<TreatmentId | null>(null);
    const [tried, setTried] = useState(false);

    const therapist = target && therapistById.get(target.therapistId)!;
    const matches = query.trim() && !known ? findPatients(db.patients, query).slice(0, 4) : [];
    const suggested = target && !query && !known ? db.waiting.filter((person) => suits(person, target.therapistId, target.slot)) : [];
    const plan = known && care ? db.plans.find((item) => item.patientId === known.id && item.treatmentId === care && leftToPlace(db, item) > 0) : undefined;
    const blocked = target && care && (!therapist!.treats.includes(care) ? fill(d.cantTreat, {name: pick(therapist!.name)}) : !placer(db, {treatmentId: care, patientId: known?.id}, now)(target.therapistId, target.slot) ? d.notHere : null);
    const errors = {name: !known && !query.trim() ? d.nameError : null, phone: !known && !/^0[5-7]\d{8}$/.test(phoneDigits(phone)) ? d.phoneError : null, care: care ? blocked : d.careError};

    const choose = (patient: Patient) => {
        setKnown(patient);
        setCare(db.plans.filter(({patientId}) => patientId === patient.id).at(-1)?.treatmentId ?? null);
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        setTried(true);
        if (errors.name || errors.phone || errors.care) return;
        onDone({name: known?.name ?? query.trim(), phone: known?.phone ?? phoneDigits(phone), treatmentId: care!, patientId: known?.id, planId: plan?.id});
    };
    return (
        <Dialog title={d.add} onClose={onClose}>
            {target && <p className="-mt-2 mb-5 text-muted"><span className="inline-block first-letter:uppercase">{long(target.slot.date)}</span>{t.comma}<span className="font-mono">{target.slot.time}</span>{t.comma}{pick(therapist!.name)}</p>}
            <form noValidate onSubmit={submit}>
                <label htmlFor="who" className="mb-1.5 block font-medium">{d.who}</label>
                {known ? (
                    <div className="flex min-h-[2.875rem] items-center justify-between rounded-lg bg-soft ps-3.5 pe-1.5"><span className="font-medium">{known.name}</span><button type="button" className="button button-quiet" onClick={() => { setKnown(null); setQuery(''); setCare(null); }}>{d.known}</button></div>
                ) : <>
                    <input id="who" autoFocus autoComplete="off" className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={d.whoHint} aria-invalid={tried && !!errors.name} aria-describedby="who-help"/>
                    {tried && errors.name && <p id="who-help" className="mt-1.5 text-sm font-medium text-red">{errors.name}</p>}
                    {matches.length > 0 && <ul className="card mt-1.5 overflow-hidden p-1">{matches.map((patient) => <li key={patient.id}><button type="button" onClick={() => choose(patient)} className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-start hover:bg-soft"><span>{patient.name}</span><span dir="ltr" className="font-mono text-sm text-muted">{patient.phone}</span></button></li>)}</ul>}
                </>}
                {suggested.length > 0 && <>
                    <p className="mb-1 mt-4 text-sm text-muted">{d.suggested}</p>
                    <ul className="flex flex-wrap gap-2">{suggested.map((person) => <li key={person.id}><button type="button" className="button button-line" onClick={() => onDone({...person, waitingId: person.id})}>{person.name}<span className="font-normal text-muted">{pick(treatmentById.get(person.treatmentId)!.label)}</span></button></li>)}</ul>
                </>}
                {!known && query.trim() && !matches.length && (
                    <div className="mt-4">
                        <p className="mb-3 font-medium text-blue">{d.isNew}</p>
                        <label htmlFor="new-phone" className="mb-1.5 block font-medium">{d.phone}</label>
                        <input id="new-phone" type="tel" dir="ltr" autoComplete="off" className="input" value={phone} onChange={(event) => setPhone(event.target.value)} aria-invalid={tried && !!errors.phone} aria-describedby="phone-help"/>
                        {tried && errors.phone && <p id="phone-help" className="mt-1.5 text-sm font-medium text-red">{errors.phone}</p>}
                    </div>
                )}
                <fieldset className="mt-5">
                    <legend className="mb-1.5 font-medium">{d.care}</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{TREATMENTS.map(({id, label}) => <label key={id} className="tile grid min-h-11 place-items-center px-2 text-center text-[.9375rem] leading-tight"><input type="radio" name="care" checked={care === id} disabled={!!therapist && !therapist.treats.includes(id)} onChange={() => setCare(id)}/>{pick(label)}</label>)}</div>
                </fieldset>
                {((tried && errors.care) || blocked) && <p role="alert" className="mt-3 text-sm font-medium text-red">{errors.care}</p>}
                {known && care && !blocked && <p className="mt-3 text-sm text-muted">{plan ? fill(d.joins, {n: leftToPlace(db, plan)}) : d.alone}</p>}
                <button type="submit" className="button mt-6 w-full">{target ? d.confirmAdd : d.chooseSlot}</button>
            </form>
        </Dialog>
    );
}
