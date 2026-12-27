import {useState} from 'react';
import {byStart, startOf, type Session} from '../../data/rules';
import type {Db} from '../../data/seed';
import {fill} from '../../i18n';
import {useDesk} from '../../i18n.agenda';
import {Dialog} from '../ui';
import {findPatients} from './model';

/** Finds a patient and opens the calendar on their next session, or their last one. */
export default function PatientSearch({db, now, onPick, onClose}: {db: Db; now: Date; onPick: (session: Session) => void; onClose: () => void}) {
    const {d, slot} = useDesk();
    const [query, setQuery] = useState('');
    const found = findPatients(db.patients, query).slice(0, 7).map((patient) => {
        const plans = new Set(db.plans.filter(({patientId}) => patientId === patient.id).map(({id}) => id));
        const sessions = db.sessions.filter(({planId, status}) => plans.has(planId) && status !== 'cancelled').sort(byStart);
        const next = sessions.find((session) => session.status === 'confirmed' && startOf(session) > now);
        return {patient, next, session: next ?? sessions.at(-1)};
    });
    return (
        <Dialog title={d.search} onClose={onClose}>
            <form onSubmit={(event) => { event.preventDefault(); const first = found.find(({session}) => session); if (first) onPick(first.session!); }}>
                <input autoFocus type="search" className="input" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={d.whoHint} placeholder={d.whoHint} autoComplete="off"/>
            </form>
            <ul className="-mx-2 mt-3 h-[25rem] max-h-[50dvh] overflow-y-auto">
                {found.map(({patient, next, session}) => (
                    <li key={patient.id}><button type="button" disabled={!session} onClick={() => session && onPick(session)} className="flex min-h-14 w-full items-center justify-between gap-4 rounded-lg px-3 text-start hover:bg-soft"><span className="font-medium">{patient.name}</span><span className="text-end text-sm text-muted">{next ? fill(d.nextIs, {d: slot(next)}) : d.noNext}</span></button></li>
                ))}
                {!found.length && <li role="status" className="p-3 text-muted">{d.noResult}</li>}
            </ul>
        </Dialog>
    );
}
