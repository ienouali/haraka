import {therapistById, type TherapistId, type TreatmentId} from './practice.ts';
import {addDays, busyFrom, isFree, openTimes, SESSION_MINUTES, startOf, toDate, toIso, type Session, type Slot} from './rules.ts';
import type {Db, Plan, Waiting} from './seed.ts';

/** The front desk can still fill a slot that began less than half an hour ago. */
const WALK_IN = -0.5;

/** Tells which slots suit a patient: free, with someone who treats this, and not at the same time as another of their sessions. */
export function placer(db: Db, {treatmentId, patientId, except}: {treatmentId?: TreatmentId; patientId?: string; except?: string}, now: Date) {
    const busy = busyFrom(db.sessions, except);
    const plans = new Set(db.plans.filter((plan) => plan.patientId === patientId).map(({id}) => id));
    const own = new Set(db.sessions.filter(({id, planId, status}) => plans.has(planId) && id !== except && status !== 'cancelled').map(({date, time}) => `${date} ${time}`));
    return (therapistId: TherapistId, slot: Slot) =>
        isFree(therapistId, slot, busy, now, WALK_IN)
        && (!treatmentId || therapistById.get(therapistId)!.treats.includes(treatmentId))
        && !own.has(`${slot.date} ${slot.time}`);
}

const endOf = (slot: Slot) => startOf(slot).getTime() + SESSION_MINUTES * 60_000;
/** Today, or the next open day once the practice has closed. */
export function workday(now: Date) {
    let date = toIso(now);
    const last = openTimes(date).at(-1);
    if (last && endOf({date, time: last}) > now.getTime()) return date;
    do date = addDays(date, 1); while (!openTimes(date).length);
    return date;
}
export const mondayOf = (date: string) => addDays(date, -((toDate(date).getDay() + 6) % 7));
/** The session is over and nobody said whether the patient came. */
export const isUnmarked = (session: Session, now: Date) => session.status === 'confirmed' && endOf(session) <= now.getTime();

export const suits = ({part, treatmentId}: Waiting, therapistId: TherapistId, {time}: Slot) =>
    therapistById.get(therapistId)!.treats.includes(treatmentId) && (part === 'any' || (part === 'morning') === time < '13:00');

/** Sessions of the series still to be placed, for example after an absence. */
export const leftToPlace = (db: Db, plan: Plan) =>
    plan.total - db.sessions.filter(({planId, status}) => planId === plan.id && status !== 'cancelled' && status !== 'absent').length;
