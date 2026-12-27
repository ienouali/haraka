import type {Method} from './billing.ts';
import {figuresOf, lastMonths, slotsIn, type MonthTotals} from './figures.ts';
import {THERAPISTS, treatmentById, type Text, type TherapistId, type TreatmentId} from './practice.ts';
import {CENTRAL, exerciseById, MEASURES, SAMPLES, type TechniqueId, type Zones} from './rehab.ts';
import {addDays, busyFrom, planSeries, SESSION_MINUTES, startOf, toDate, toIso, type Session} from './rules.ts';
import seed from './seed.json' with {type: 'json'};

export interface Patient {id: string; name: string; phone: string}
export interface Plan {id: string; patientId: string; treatmentId: TreatmentId; therapistId: TherapistId; doctor: string; total: number; createdAt: number}
/** Someone who wants a session as soon as one frees up. */
export interface Waiting {id: string; name: string; phone: string; treatmentId: TreatmentId; part: 'morning' | 'afternoon' | 'any'; createdAt: number}
/** What the therapist wrote about a session. The id is the session's. Pain goes from 0 to 10. */
export interface Note {id: string; planId: string; before: number; after: number; measure: number; techniques: TechniqueId[]; text: string | Text}
/** One per series, with its id: the painful zones on the first day and now. */
export interface Assessment {id: string; goal: string | Text; start: Zones; now: Zones}
export interface HomeExercise {id: string; sets: number; amount: number}
export interface Program {id: string; exercises: HomeExercise[]}
/** Exercises a patient ticked on one day. The id is "series date". */
export interface Log {id: string; planId: string; date: string; done: string[]}
/** number is the receipt's. Cancelled payments are kept, so receipt numbers never have gaps. */
export interface Payment {id: string; planId: string; number: number; amount: number; method: Method; at: number; cancelled?: boolean}
/** Raise it when the sample data changes, so browsers replace what they saved. */
export const SEED_VERSION = 5;
export interface Db {version: number; seededAt: number; me: string; patients: Patient[]; plans: Plan[]; sessions: Session[]; waiting: Waiting[]; notes: Note[]; assessments: Assessment[]; programs: Program[]; logs: Log[]; payments: Payment[]; history: MonthTotals[]}

/** seed.json holds weeks and weekdays, not dates, so the practice always looks busy today. */
export function makeSeed(now: Date): Db {
    const db: Db = {version: SEED_VERSION, seededAt: now.getTime(), me: seed.me, patients: [], plans: [], sessions: [], waiting: [], notes: [], assessments: [], programs: [], logs: [], payments: [], history: []};
    const today = toIso(now), monday = addDays(today, -((toDate(today).getDay() + 6) % 7));
    for (const [index, item] of seed.plans.entries()) {
        const therapistId = item.therapist as TherapistId, planId = `plan-${item.patient.id}`;
        const from = addDays(monday, item.startWeek * 7);
        const slots = planSeries({count: item.total, days: item.days, time: item.time, therapistId, from}, busyFrom(db.sessions), new Date(0));
        db.patients.push(item.patient);
        db.plans.push({id: planId, patientId: item.patient.id, treatmentId: item.treatment as TreatmentId, therapistId, doctor: item.doctor, total: item.total, createdAt: toDate(from).getTime()});
        slots.forEach(({date, time}, i) => db.sessions.push({
            id: `${planId}-${i + 1}`, planId, therapistId, date, time,
            status: startOf({date, time}) > now ? 'confirmed'
                : now.getTime() - startOf({date, time}).getTime() < SESSION_MINUTES * 60_000 ? 'arrived'
                : (item.absent as number[]).includes(i) ? 'absent' : 'done',
        }));
        addCare(db, planId, index, today);
        addPayments(db, planId, index, now.getTime());
    }
    db.payments.sort((a, b) => a.at - b.at).forEach((payment, i) => (payment.number = i + 1));
    addHistory(db, now);
    db.waiting = seed.waiting.map(({id, name, phone, treatment, part, daysAgo}) => ({id, name, phone, treatmentId: treatment as TreatmentId, part: part as Waiting['part'], createdAt: now.getTime() - daysAgo * 86_400_000}));
    return db;
}

/** Notes that improve along the series, quickly at first, with the odd bad day. */
function addCare(db: Db, planId: string, index: number, today: string) {
    const plan = db.plans.find(({id}) => id === planId)!, sample = SAMPLES[plan.treatmentId], {start, goal, step} = MEASURES[plan.treatmentId];
    const side = index % 2 ? '-l' : '-r', sided = (scale: number): Zones => Object.fromEntries(
        Object.entries(sample.zones).map(([zone, pain]) => [CENTRAL.includes(zone) ? zone : zone + side, Math.round(pain * scale)] as const).filter(([, pain]) => pain > 0),
    );
    const done = db.sessions.filter((session) => session.planId === planId && session.status === 'done');
    let scale = 1;
    done.forEach((session, i) => {
        const progress = 1 - Math.exp((-2.6 * i) / plan.total), wobble = ((i * 7 + index * 5) % 4) - 1.5;
        const after = Math.max(0, Math.round((sample.pain - 1) * (1 - progress) + (i ? wobble * 0.4 : 0)));
        scale = (after + 1) / sample.pain;
        db.notes.push({
            id: session.id, planId, after, before: Math.min(10, after + 1 + ((i + index) % 2)),
            measure: Math.round((start + (goal - start) * Math.max(0, progress + (i ? wobble * 0.02 : 0))) / step) * step,
            techniques: sample.techniques, text: i === done.length - 1 ? sample.note : '',
        });
    });
    db.assessments.push({id: planId, goal: sample.goal, start: sided(1), now: sided(Math.min(1, scale))});
    if (done.length) db.programs.push({id: planId, exercises: sample.exercises.map((id) => ({id, sets: exerciseById.get(id)!.sets, amount: exerciseById.get(id)!.amount}))});
    for (let day = 1; done.length && day <= 7; day++) if ((day + index) % 3) db.logs.push({id: `${planId} ${addDays(today, -day)}`, planId, date: addDays(today, -day), done: sample.exercises});
}

/** Four habits: pays each time, every other time, everything at the start, or forgets the last ones. */
function addPayments(db: Db, planId: string, index: number, now: number) {
    const plan = db.plans.find(({id}) => id === planId)!, {price} = treatmentById.get(plan.treatmentId)!;
    const done = db.sessions.filter((session) => session.planId === planId && session.status === 'done');
    const habit = index % 4, method = (['cash', 'card', 'cash', 'cheque', 'transfer'] as const)[index % 5];
    const pay = (i: number, amount: number) => db.payments.push({id: `pay-${planId}-${i + 1}`, planId, number: 0, amount, method, at: Math.min(now, startOf(done[i]).getTime() + (SESSION_MINUTES + (index % 5)) * 60_000)});
    done.forEach((_, i) => {
        if (habit === 0) pay(i, price);
        else if (habit === 1 && i % 2) pay(i, price * 2);
        else if (habit === 2 && !i) pay(i, price * plan.total);
        else if (habit === 3 && i < done.length - 2) pay(i, price);
    });
}

/** Share of slots used in a normal month, and the average price of a session. */
const USUAL = {salma: [0.36, 200], yassine: [0.27, 230], hajar: [0.42, 235]} as const;
/** January to December: quieter in August, busier when everyone is back. */
const SEASON = [0.95, 1, 0.92, 0.96, 1, 0.98, 0.85, 0.62, 0.9, 1.04, 1, 0.97];
/** Detailed records only cover the last weeks. Totals complete the months before this one. */
function addHistory(db: Db, now: Date) {
    for (const month of lastMonths(now).slice(0, -1)) for (const {id} of THERAPISTS) {
        const [usual, price] = USUAL[id], known = figuresOf(db, month, now, id);
        const booked = Math.max(0, Math.round(slotsIn(month, id, now) * usual * SEASON[Number(month.slice(5)) - 1]) - known.booked);
        const absent = Math.round(booked * (0.04 + (Number(month.slice(5)) % 3) * 0.015)), done = booked - absent;
        if (booked) db.history.push({month, therapistId: id, done, absent, income: Math.round((done * price * 0.97) / 50) * 50});
    }
}
