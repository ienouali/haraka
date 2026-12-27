import {MEASURES} from '../../data/rehab';
import {byStart, type Session} from '../../data/rules';
import type {Db, Note, Patient, Plan} from '../../data/seed';

export interface Written {session: Session; note: Note; number: number}
export interface File {plan: Plan; patient: Patient; sessions: Session[]; written: Written[]}

export function openFile(db: Db, planId: string | null | undefined): File | null {
    const plan = db.plans.find(({id}) => id === planId);
    if (!plan) return null;
    const sessions = db.sessions.filter((session) => session.planId === plan.id && session.status !== 'cancelled').sort(byStart);
    const notes = new Map(db.notes.filter((note) => note.planId === plan.id).map((note) => [note.id, note]));
    return {
        plan, sessions, patient: db.patients.find(({id}) => id === plan.patientId)!,
        written: sessions.flatMap((session, i) => (notes.has(session.id) ? [{session, note: notes.get(session.id)!, number: i + 1}] : [])),
    };
}
export const measureOf = ({plan}: File) => MEASURES[plan.treatmentId];
export const series = (file: File, value: (note: Note) => number) => file.written.map(({session, note, number}) => ({n: number, date: session.date, value: value(note)}));
