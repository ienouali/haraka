// Booking rules, free of any interface code so they can be tested alone: npm test
import {THERAPISTS, therapistById, type TherapistId, type TreatmentId} from './practice.ts';

export const SESSION_MINUTES = 45;
/** Sessions can be booked, moved or cancelled up to two hours before. */
const NOTICE_HOURS = 2;
const MORNING = ['08:30', '09:15', '10:00', '10:45', '11:30'];
const AFTERNOON = ['14:30', '15:15', '16:00', '16:45', '17:30', '18:15'];
export const TIMES = {morning: MORNING, afternoon: AFTERNOON};
export const ALL_TIMES = [...MORNING, ...AFTERNOON];

/** Fixed public holidays in Morocco. Religious ones follow the moon, so the practice would add them by hand. */
const HOLIDAYS = new Set(['01-01', '01-11', '01-14', '05-01', '07-30', '08-14', '08-20', '08-21', '10-31', '11-06', '11-18']);

/** date is YYYY-MM-DD and time is HH:mm, both on the practice's clock. */
export interface Slot {date: string; time: string}
export type Status = 'confirmed' | 'arrived' | 'done' | 'absent' | 'cancelled';
export interface Session extends Slot {id: string; planId: string; therapistId: TherapistId; status: Status}

const pad = (n: number) => String(n).padStart(2, '0');
export const toDate = (date: string) => new Date(`${date}T12:00`);
export const toIso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const addDays = (date: string, days: number) => {
    const next = toDate(date);
    next.setDate(next.getDate() + days);
    return toIso(next);
};
export const startOf = ({date, time}: Slot) => new Date(`${date}T${time}`);
export const byStart = (a: Slot, b: Slot) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`);
export const canChange = (slot: Slot, now: Date, notice = NOTICE_HOURS) => startOf(slot).getTime() - now.getTime() >= notice * 3_600_000;

/** Closed on Sundays, holidays and Saturday afternoons. */
export function openTimes(date: string): string[] {
    const day = toDate(date).getDay();
    if (day === 0 || HOLIDAYS.has(date.slice(5))) return [];
    return day === 6 ? MORNING : ALL_TIMES;
}

export type Busy = Set<string>;
export const slotKey = (therapistId: TherapistId, {date, time}: Slot) => `${therapistId} ${date} ${time}`;
export const busyFrom = (sessions: Session[], except?: string): Busy =>
    new Set(sessions.filter(({id, status}) => status !== 'cancelled' && id !== except).map((session) => slotKey(session.therapistId, session)));

export function isFree(therapistId: TherapistId, slot: Slot, busy: Busy, now: Date, notice?: number) {
    return therapistById.get(therapistId)!.days.includes(toDate(slot.date).getDay())
        && openTimes(slot.date).includes(slot.time)
        && canChange(slot, now, notice)
        && !busy.has(slotKey(therapistId, slot));
}
export const freeTimes = (therapistId: TherapistId, date: string, busy: Busy, now: Date) =>
    openTimes(date).filter((time) => isFree(therapistId, {date, time}, busy, now));

export function nextFree(therapistId: TherapistId, busy: Busy, now: Date): Slot | undefined {
    for (let i = 0; i < 90; i++) {
        const date = addDays(toIso(now), i), [time] = freeTimes(therapistId, date, busy, now);
        if (time) return {date, time};
    }
}

/** moved: the usual time was taken, so the closest free one that day is offered. */
export interface SeriesItem extends Slot {moved: boolean}
export interface SeriesRequest {count: number; days: number[]; time: string; therapistId: TherapistId; from: string}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** Lays out a whole series on the chosen weekdays, skipping closed and full days. */
export function planSeries({count, days, time, therapistId, from}: SeriesRequest, busy: Busy, now: Date): SeriesItem[] {
    const items: SeriesItem[] = [];
    if (!days.length) return items;
    for (let i = 0; items.length < count && i < 730; i++) {
        const date = addDays(from, i);
        if (!days.includes(toDate(date).getDay())) continue;
        const free = freeTimes(therapistId, date, busy, now);
        if (!free.length) continue;
        const best = free.reduce((a, b) => (Math.abs(minutes(b) - minutes(time)) < Math.abs(minutes(a) - minutes(time)) ? b : a));
        items.push({date, time: best, moved: best !== time});
    }
    return items;
}

/** The therapist who fits the request best: works those days, then moves the fewest sessions, then finishes first. */
export function bestTherapist(treatmentId: TreatmentId, request: Omit<SeriesRequest, 'therapistId'>, busy: Busy, now: Date): TherapistId {
    const scored = THERAPISTS.filter(({treats}) => treats.includes(treatmentId)).map(({id, days}) => {
        const items = planSeries({...request, therapistId: id}, busy, now);
        return {id, missing: request.days.filter((day) => !days.includes(day)).length, moved: items.filter((item) => item.moved).length, end: items.at(-1)?.date ?? '9999'};
    });
    scored.sort((a, b) => a.missing - b.missing || a.moved - b.moved || a.end.localeCompare(b.end));
    return scored[0].id;
}
