import {therapistById, THERAPISTS, type TherapistId} from './practice.ts';
import {addDays, ALL_TIMES, openTimes, startOf, toDate, toIso, type Session} from './rules.ts';
import type {Db} from './seed.ts';

/** One therapist's month from before the detailed records. */
export interface MonthTotals {month: string; therapistId: TherapistId; done: number; absent: number; income: number}
/** booked counts absences too: the slot was taken. slots only counts those already gone by. */
export interface Figures {income: number; done: number; absent: number; booked: number; slots: number}

export const monthOf = (date: string) => date.slice(0, 7);
export const shiftMonth = (month: string, by: number) => {
    const [year, number] = month.split('-').map(Number);
    return monthOf(toIso(new Date(year, number - 1 + by, 1, 12)));
};
/** The last months, oldest first, ending with the current one. */
export const lastMonths = (now: Date, count = 6) => Array.from({length: count}, (_, i) => shiftMonth(monthOf(toIso(now)), i - count + 1));

const worksOn = (therapistId: TherapistId, date: string) => therapistById.get(therapistId)!.days.includes(toDate(date).getDay());
export function slotsIn(month: string, therapistId: TherapistId, now: Date) {
    let count = 0;
    for (let date = `${month}-01`; monthOf(date) === month; date = addDays(date, 1))
        if (worksOn(therapistId, date)) count += openTimes(date).filter((time) => startOf({date, time}) <= now).length;
    return count;
}
/** The slot was used, or lost to an absence. */
const isPast = (session: Session, now: Date) => session.status !== 'cancelled' && (startOf(session) <= now || session.status === 'done' || session.status === 'absent');

/** Income is what was received that month, whenever the sessions took place. */
export function figuresOf(db: Db, month: string, now: Date, only?: TherapistId): Figures {
    const ids = only ? [only] : THERAPISTS.map(({id}) => id), plans = new Map(db.plans.map((plan) => [plan.id, plan.therapistId]));
    const total: Figures = {income: 0, done: 0, absent: 0, booked: 0, slots: ids.reduce((sum, id) => sum + slotsIn(month, id, now), 0)};
    for (const past of db.history) if (past.month === month && ids.includes(past.therapistId)) {
        total.income += past.income;
        total.done += past.done;
        total.absent += past.absent;
        total.booked += past.done + past.absent;
    }
    for (const session of db.sessions) if (monthOf(session.date) === month && ids.includes(session.therapistId) && isPast(session, now)) {
        total.booked++;
        if (session.status === 'done') total.done++;
        if (session.status === 'absent') total.absent++;
    }
    for (const {planId, amount, at, cancelled} of db.payments)
        if (!cancelled && monthOf(toIso(new Date(at))) === month && ids.includes(plans.get(planId)!)) total.income += amount;
    return total;
}
/** Between 0 and 1, or null when there is nothing to divide by. */
export const share = (part: number, whole: number) => (whole ? Math.min(1, part / whole) : null);

export interface Cell {day: number; time: string; booked: number; slots: number}
/** How full each hour of the week was over the last four weeks. No slots means closed. */
export function weekFill(db: Db, now: Date): Cell[] {
    const today = toIso(now), from = addDays(today, -28), cells = new Map<string, Cell>();
    for (let day = 1; day <= 6; day++) for (const time of ALL_TIMES) cells.set(`${day} ${time}`, {day, time, booked: 0, slots: 0});
    for (let date = from; date <= today; date = addDays(date, 1)) for (const time of openTimes(date))
        if (startOf({date, time}) <= now) cells.get(`${toDate(date).getDay()} ${time}`)!.slots += THERAPISTS.filter(({id}) => worksOn(id, date)).length;
    for (const session of db.sessions)
        if (session.date >= from && startOf(session) <= now && session.status !== 'cancelled') cells.get(`${toDate(session.date).getDay()} ${session.time}`)!.booked++;
    return [...cells.values()];
}
/** The emptiest half day of the week. */
export function quietest(cells: Cell[]) {
    const halves = new Map<string, {day: number; morning: boolean; booked: number; slots: number}>();
    for (const {day, time, booked, slots} of cells) if (slots) {
        const morning = time < '13:00', key = `${day} ${morning}`, half = halves.get(key) ?? {day, morning, booked: 0, slots: 0};
        halves.set(key, {...half, booked: half.booked + booked, slots: half.slots + slots});
    }
    return [...halves.values()].sort((a, b) => a.booked / a.slots - b.booked / b.slots)[0];
}

/** Average pain on arrival at the first session and when leaving the latest, for patients with two written sessions or more. */
export function painChange(db: Db, therapistId: TherapistId) {
    const dates = new Map(db.sessions.map((session) => [session.id, `${session.date}${session.time}`]));
    const pairs = db.plans.filter((plan) => plan.therapistId === therapistId).map(({id}) => db.notes.filter(({planId}) => planId === id).sort((a, b) => (dates.get(a.id) ?? '').localeCompare(dates.get(b.id) ?? ''))).filter(({length}) => length > 1);
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    return pairs.length ? {patients: pairs.length, from: mean(pairs.map(([first]) => first.before)), to: mean(pairs.map((notes) => notes.at(-1)!.after))} : null;
}
