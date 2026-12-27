import {createStorage, getStorageBinding} from '@storage-persist/react';
import {useSyncExternalStore} from 'react';
import type {TherapistId, TreatmentId} from './practice.ts';
import {placer} from './agenda.ts';
import {accountOf} from './billing.ts';
import {busyFrom, isFree, slotKey, type Session, type Slot, type Status} from './rules.ts';
import {makeSeed, SEED_VERSION, type Assessment, type Db, type HomeExercise, type Note, type Payment, type Plan} from './seed.ts';

// The only file that knows where data lives. To use a real server, replace what's in here.

const storage = createStorage({engine: 'indexedDB', fallback: ['localStorage', 'memory'], prefix: 'haraka_'});
const binding = getStorageBinding<Db>(storage, 'db');
/** Sample data goes stale after two weeks, so it starts over. */
const MAX_AGE = 14 * 24 * 3_600_000;

/** One writer at a time, even with several tabs open. Locks need HTTPS, which a phone testing over Wi-Fi doesn't have. */
let queue: Promise<unknown> = Promise.resolve();
const alone = <T>(task: () => Promise<T>): Promise<T> => {
    if (navigator.locks) return navigator.locks.request('haraka', task) as Promise<T>;
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
};
/** False for data saved by an earlier version of the demo. */
const usable = (db: Db | null | undefined): db is Db => db?.version === SEED_VERSION;
const read = async () => {
    const db = await storage.get<Db>('db');
    return usable(db) && Date.now() - db.seededAt < MAX_AGE ? db : null;
};

export const openDb = () => alone(async () => {
    if (!(await read())) await binding.set(makeSeed(new Date()));
});
export const resetDb = () => alone(() => binding.set(makeSeed(new Date())));
export const useDb = () => {
    const db = useSyncExternalStore(binding.subscribe, binding.getSnapshot).value;
    return usable(db) ? db : undefined;
};

/** Works on the latest stored version, not on what this tab last displayed. */
const change = <T>(edit: (db: Db) => {db: Db; result: T} | null) => alone(async () => {
    const edited = edit((await read()) ?? makeSeed(new Date()));
    if (!edited) return null;
    await binding.set(edited.db);
    return edited.result;
});

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export interface Booking {treatmentId: TreatmentId; therapistId: TherapistId; doctor: string; name: string; phone: string; slots: Slot[]}
/** Resolves to null when a slot was taken in the meantime; nothing is saved then. */
export const book = ({treatmentId, therapistId, doctor, name, phone, slots}: Booking) => change((db) => {
    const busy = busyFrom(db.sessions), now = new Date();
    if (!slots.every((slot) => isFree(therapistId, slot, busy, now))) return null;
    const known = db.patients.find((patient) => patient.phone === phone);
    const patient = {id: known?.id ?? newId(), name, phone};
    const plan: Plan = {id: newId(), patientId: patient.id, treatmentId, therapistId, doctor, total: slots.length, createdAt: now.getTime()};
    const sessions = slots.map(({date, time}, i): Session => ({id: `${plan.id}-${i + 1}`, planId: plan.id, therapistId, date, time, status: 'confirmed'}));
    return {
        result: plan.id,
        db: {...db, me: patient.id, patients: [...db.patients.filter(({id}) => id !== patient.id), patient], plans: [...db.plans, plan], sessions: [...db.sessions, ...sessions]},
    };
});

const edit = (id: string, patch: Partial<Session>) => (db: Db) => ({result: true, db: {...db, sessions: db.sessions.map((session) => (session.id === id ? {...session, ...patch} : session))}});
export const cancelSession = (id: string) => change(edit(id, {status: 'cancelled'}));
/** Also puts a cancelled session back in the calendar. */
export const moveSession = (id: string, slot: Slot) => change((db) => {
    const session = db.sessions.find((item) => item.id === id);
    if (!session || !isFree(session.therapistId, slot, busyFrom(db.sessions, id), new Date())) return null;
    return edit(id, {...slot, status: 'confirmed'})(db);
});

// Front desk. Every action resolves to a function that undoes it, or to null when the slot was taken meanwhile.

const LISTS = ['patients', 'plans', 'sessions', 'waiting', 'notes', 'assessments', 'programs', 'logs', 'payments'] as const;
export type Undo = () => Promise<true | null>;

/** Undoing only puts back what the action touched, so it never erases someone else's work. */
const undoOf = (before: Db, after: Db): Undo => {
    const touched = LISTS.map((list) => {
        const old = new Map<string, {id: string}>(before[list].map((item) => [item.id, item]));
        const ids = new Set([...before[list], ...after[list]].map(({id}) => id));
        const now = new Map<string, {id: string}>(after[list].map((item) => [item.id, item]));
        return {list, ids: [...ids].filter((id) => old.get(id) !== now.get(id)), old};
    });
    return () => change((db) => {
        const restored = {...db} as Record<(typeof LISTS)[number], {id: string}[]>;
        for (const {list, ids, old} of touched) restored[list] = [...db[list].filter(({id}) => !ids.includes(id)), ...ids.flatMap((id) => old.get(id) ?? [])];
        const result = restored as unknown as Db;
        const taken = result.sessions.filter(({status}) => status !== 'cancelled').map((session) => slotKey(session.therapistId, session));
        return new Set(taken).size === taken.length ? {db: result, result: true} : null;
    });
};
const act = (edit: (db: Db) => Db | null) => change((db) => {
    const after = edit(db);
    return after && {db: after, result: undoOf(db, after)};
});
const patch = (db: Db, id: string, values: Partial<Session>): Db => ({...db, sessions: db.sessions.map((session) => (session.id === id ? {...session, ...values} : session))});

export const markSession = (id: string, status: Status) => act((db) => patch(db, id, {status}));
export const placeSession = (id: string, therapistId: TherapistId, slot: Slot) => act((db) => {
    const session = db.sessions.find((item) => item.id === id), plan = db.plans.find((item) => item.id === session?.planId);
    if (!session || !plan || !placer(db, {treatmentId: plan.treatmentId, patientId: plan.patientId, except: id}, new Date())(therapistId, slot)) return null;
    return patch(db, id, {...slot, therapistId, status: 'confirmed'});
});

export interface Draft {name: string; phone: string; treatmentId: TreatmentId; patientId?: string; planId?: string; waitingId?: string}
/** planId adds the session to a series that still has one to place; otherwise it stands alone. */
export const addSession = (draft: Draft, therapistId: TherapistId, slot: Slot) => act((db) => {
    const patient = db.patients.find(({id, phone}) => id === draft.patientId || phone === draft.phone) ?? {id: newId(), name: draft.name, phone: draft.phone};
    if (!placer(db, {treatmentId: draft.treatmentId, patientId: patient.id}, new Date())(therapistId, slot)) return null;
    const plan = db.plans.find(({id}) => id === draft.planId)
        ?? {id: newId(), patientId: patient.id, treatmentId: draft.treatmentId, therapistId, doctor: '', total: 1, createdAt: Date.now()};
    return {
        ...db,
        patients: db.patients.includes(patient) ? db.patients : [...db.patients, patient],
        plans: db.plans.includes(plan) ? db.plans : [...db.plans, plan],
        sessions: [...db.sessions, {id: `${plan.id}-${newId()}`, planId: plan.id, therapistId, ...slot, status: 'confirmed'}],
        waiting: db.waiting.filter(({id}) => id !== draft.waitingId),
    };
});

// Therapist.

const upsert = <T extends {id: string}>(list: T[], item: T) => [...list.filter(({id}) => id !== item.id), item];

export const saveNote = (note: Note) => act((db) => ({...patch(db, note.id, {status: 'done'}), notes: upsert(db.notes, note)}));
/** Until the second session is written up, the map also describes the first day. */
export const saveAssessment = (planId: string, values: Partial<Pick<Assessment, 'goal' | 'now'>>) => act((db) => {
    const current = db.assessments.find(({id}) => id === planId) ?? {id: planId, goal: '', start: {}, now: {}};
    const early = db.notes.filter((note) => note.planId === planId).length < 2;
    return {...db, assessments: upsert(db.assessments, {...current, ...values, ...(early && values.now ? {start: values.now} : {})})};
});
export const saveProgram = (planId: string, exercises: HomeExercise[]) => act((db) => ({...db, programs: upsert(db.programs, {id: planId, exercises})}));

// Patient at home.

export const tickExercise = (planId: string, date: string, exercise: string) => act((db) => {
    const id = `${planId} ${date}`, done = db.logs.find((log) => log.id === id)?.done ?? [];
    return {...db, logs: upsert(db.logs, {id, planId, date, done: done.includes(exercise) ? done.filter((item) => item !== exercise) : [...done, exercise]})};
});

// Payments. No money moves: the desk records what it received.

/** Null when it's more than what is left to pay, for example if a colleague just recorded the same payment. */
export const addPayment = (payment: Pick<Payment, 'id' | 'planId' | 'amount' | 'method'>) => act((db) => {
    const plan = db.plans.find(({id}) => id === payment.planId);
    if (!plan || db.payments.some(({id}) => id === payment.id) || !Number.isInteger(payment.amount) || payment.amount <= 0 || payment.amount > accountOf(db, plan).left) return null;
    return {...db, payments: [...db.payments, {...payment, number: Math.max(0, ...db.payments.map(({number}) => number)) + 1, at: Date.now()}]};
});
export const cancelPayment = (id: string) => act((db) => ({...db, payments: db.payments.map((payment) => (payment.id === id ? {...payment, cancelled: true} : payment))}));
