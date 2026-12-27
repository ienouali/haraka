import {useEffect, useState} from 'react';
import type {TherapistId} from '../../data/practice';
import {busyFrom, byStart, type Session, type Slot} from '../../data/rules';
import type {Db, Patient, Plan} from '../../data/seed';
import type {Draft} from '../../data/db';

/** A session with everything the desk needs to know about it. */
export interface Entry {session: Session; plan: Plan; patient: Patient; number: number; series: Session[]}
export interface Target {therapistId: TherapistId; slot: Slot}
/** Someone is waiting for the desk to pick a slot, whether by drag, touch or keyboard. */
export type Placing = {kind: 'move'; entry: Entry; dragging: boolean} | {kind: 'add'; draft: Draft};

export const targetKey = ({therapistId, slot}: Target) => `${therapistId} ${slot.date} ${slot.time}`;

export function indexDb(db: Db) {
    const patients = new Map(db.patients.map((patient) => [patient.id, patient]));
    const entries = new Map<string, Entry>();
    for (const plan of db.plans) {
        const series = db.sessions.filter(({planId, status}) => planId === plan.id && status !== 'cancelled').sort(byStart);
        series.forEach((session, i) => entries.set(session.id, {session, plan, patient: patients.get(plan.patientId)!, number: i + 1, series}));
    }
    return {entries, bySlot: new Map([...entries.values()].map((entry) => [targetKey({therapistId: entry.session.therapistId, slot: entry.session}), entry])), busy: busyFrom(db.sessions)};
}

export function useMedia(query: string) {
    const [matches, setMatches] = useState(() => matchMedia(query).matches);
    useEffect(() => {
        const media = matchMedia(query), update = () => setMatches(media.matches);
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, [query]);
    return matches;
}
/** Current time, refreshed twice a minute. */
export function useNow() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(timer);
    }, []);
    return now;
}
/** Matches names whatever the accents or order, and phone numbers. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function findPatients(patients: Patient[], query: string) {
    const words = plain(query).split(/\s+/).filter(Boolean), digits = query.replace(/\D/g, '');
    return patients.filter(({name, phone}) => words.every((word) => plain(name).includes(word)) || (digits.length > 2 && phone.includes(digits)));
}
