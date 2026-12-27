import assert from 'node:assert/strict';
import {test} from 'node:test';
import {figuresOf, lastMonths, painChange, quietest, share, shiftMonth, slotsIn, weekFill} from '../src/data/figures.ts';
import {THERAPISTS} from '../src/data/practice.ts';
import {makeSeed} from '../src/data/seed.ts';

const NOW = new Date('2026-12-27T19:00'), db = makeSeed(NOW), LATER = new Date('2027-06-01T12:00');

test('months cross the new year', () => {
    assert.equal(shiftMonth('2027-01', -1), '2026-12');
    assert.deepEqual(lastMonths(new Date('2027-02-10T10:00'), 3), ['2026-12', '2027-01', '2027-02']);
    assert.deepEqual(lastMonths(new Date('2026-12-31T10:00'), 2), ['2026-11', '2026-12']);
});
test('open slots leave out Sundays, holidays, days off and what is still to come', () => {
    // November 2026: 21 weekdays minus the 6th and the 18th.
    assert.equal(slotsIn('2026-11', 'salma', LATER), 19 * 11);
    assert.equal(slotsIn('2026-11', 'yassine', LATER), 19 * 11 + 4 * 5);
    assert.equal(slotsIn('2026-12', 'salma', new Date('2026-12-01T10:00')), 3);
});
test('the three therapists add up to the practice', () => {
    for (const month of lastMonths(NOW)) {
        const all = figuresOf(db, month, NOW), parts = THERAPISTS.map(({id}) => figuresOf(db, month, NOW, id));
        for (const key of ['income', 'done', 'absent', 'booked', 'slots'] as const) assert.equal(parts.reduce((sum, part) => sum + part[key], 0), all[key], `${month} ${key}`);
        assert.ok(all.done > 0 && all.booked <= all.slots, month);
    }
});
test('a new payment counts, a cancelled one does not', () => {
    const before = figuresOf(db, '2026-12', NOW).income, extra = {id: 'x', planId: db.plans[0].id, number: 999, amount: 200, method: 'cash' as const, at: NOW.getTime()};
    assert.equal(figuresOf({...db, payments: [...db.payments, extra]}, '2026-12', NOW).income, before + 200);
    assert.equal(figuresOf({...db, payments: [...db.payments, {...extra, cancelled: true}]}, '2026-12', NOW).income, before);
});
test('future and cancelled sessions fill nothing', () => {
    const base = figuresOf(db, '2026-12', NOW).booked, done = db.sessions.find(({date, status}) => date > '2026-12-05' && status === 'done')!;
    assert.equal(figuresOf({...db, sessions: db.sessions.map((session) => (session === done ? {...session, status: 'cancelled' as const} : session))}, '2026-12', NOW).booked, base - 1);
    assert.equal(base, db.sessions.filter(({date, status}) => date.startsWith('2026-12') && date <= '2026-12-27' && status !== 'cancelled').length);
});
test('the week grid stays within what is open', () => {
    const cells = weekFill(db, NOW);
    assert.equal(cells.length, 66);
    assert.ok(cells.every(({booked, slots}) => booked <= slots));
    assert.ok(cells.filter(({day, time}) => day === 6 && time > '13:00').every(({slots}) => slots === 0));
    assert.ok(quietest(cells).slots > 0);
});
test('pain goes down, and nothing to divide by gives no figure', () => {
    for (const {id} of THERAPISTS) assert.ok(painChange(db, id)!.from > painChange(db, id)!.to);
    assert.equal(share(0, 0), null);
    assert.equal(painChange({...db, notes: []}, 'salma'), null);
});
test('sample figures hold together on any day of the year', () => {
    for (const day of ['2027-01-01T09:00', '2027-01-04T08:00', '2027-03-31T20:00', '2027-08-15T12:00']) {
        const now = new Date(day), seed = makeSeed(now);
        for (const month of lastMonths(now)) { const {booked, slots, income} = figuresOf(seed, month, now); assert.ok(booked <= slots && income >= 0, `${day} ${month}`); }
    }
});
