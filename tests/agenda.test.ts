import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isUnmarked, leftToPlace, placer, suits, workday} from '../src/data/agenda.ts';
import type {Session} from '../src/data/rules.ts';
import type {Db} from '../src/data/seed.ts';

const NOW = new Date('2027-03-01T09:00'); // a Monday
const session = (id: string, time: string, status: Session['status'] = 'confirmed'): Session => ({id, planId: 'plan', therapistId: 'salma', date: '2027-03-01', time, status});
const db = (...sessions: Session[]): Db => ({
    version: 0, seededAt: 0, me: 'p', patients: [{id: 'p', name: 'P', phone: ''}], waiting: [], notes: [], assessments: [], programs: [], logs: [], payments: [], history: [], sessions,
    plans: [{id: 'plan', patientId: 'p', treatmentId: 'shoulder', therapistId: 'salma', doctor: '', total: 2, createdAt: 0}],
});
const at = (time: string) => ({date: '2027-03-01', time});

test('a patient is never in two places at once', () => {
    const fits = placer(db(session('a', '10:00')), {treatmentId: 'shoulder', patientId: 'p'}, NOW);
    assert.equal(fits('yassine', at('10:00')), false);
    assert.equal(fits('yassine', at('10:45')), true);
});
test('moving a session ignores its own slot', () => assert.equal(placer(db(session('a', '10:00')), {treatmentId: 'shoulder', patientId: 'p', except: 'a'}, NOW)('yassine', at('10:00')), true));
test('only therapists who treat the problem', () => assert.equal(placer(db(), {treatmentId: 'shoulder'}, NOW)('hajar', at('10:00')), false));
test('walk-ins fit in a slot that just began, not in one long gone', () => {
    assert.equal(placer(db(), {}, NOW)('salma', at('08:30')), true);
    assert.equal(placer(db(), {}, new Date('2027-03-01T09:10'))('salma', at('08:30')), false);
});
test('the working day moves on once the practice closes', () => {
    assert.equal(workday(NOW), '2027-03-01');
    assert.equal(workday(new Date('2027-03-01T19:00')), '2027-03-02');
    assert.equal(workday(new Date('2027-03-06T15:00')), '2027-03-08');
});
test('an absence gives a session back to the series', () => {
    assert.equal(leftToPlace(db(session('a', '10:00'), session('b', '10:45')), db().plans[0]), 0);
    assert.equal(leftToPlace(db(session('a', '10:00', 'absent'), session('b', '10:45')), db().plans[0]), 1);
});
test('sessions left unmarked are noticed', () => {
    assert.equal(isUnmarked(session('a', '08:30'), new Date('2027-03-01T09:15')), true);
    assert.equal(isUnmarked(session('a', '08:30', 'done'), new Date('2027-03-01T09:15')), false);
});
test('waiting patients match their half of the day', () => {
    const waiting = {id: 'w', name: '', phone: '', treatmentId: 'back', part: 'morning', createdAt: 0} as const;
    assert.equal(suits(waiting, 'salma', at('10:00')), true);
    assert.equal(suits(waiting, 'salma', at('15:15')), false);
    assert.equal(suits(waiting, 'yassine', at('10:00')), false);
});
