import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bestTherapist, busyFrom, canChange, freeTimes, nextFree, openTimes, planSeries, toDate, type Session} from '../src/data/rules.ts';
import {makeSeed} from '../src/data/seed.ts';

const NOW = new Date('2027-03-01T09:00'); // a Monday
const session = (date: string, time: string, therapistId: Session['therapistId'] = 'yassine', status: Session['status'] = 'confirmed'): Session => ({id: date + time, planId: 'x', therapistId, date, time, status});
const request = {count: 4, days: [1, 4], time: '18:15', therapistId: 'yassine' as const, from: '2027-03-02'};

test('closed on Sundays, holidays and Saturday afternoons', () => {
    assert.deepEqual(openTimes('2027-03-07'), []);
    assert.deepEqual(openTimes('2027-07-30'), []);
    assert.equal(openTimes('2027-03-06').at(-1), '11:30');
});
test('a series falls on the chosen days at the chosen time', () => {
    assert.deepEqual(planSeries(request, new Set(), NOW).map(({date}) => date), ['2027-03-04', '2027-03-08', '2027-03-11', '2027-03-15']);
});
test('a taken time moves to the closest free one', () => {
    const [first, second] = planSeries(request, busyFrom([session('2027-03-04', '18:15')]), NOW);
    assert.deepEqual([first.time, first.moved, second.moved], ['17:30', true, false]);
});
test('a cancelled session frees its time', () => {
    assert.equal(planSeries(request, busyFrom([session('2027-03-04', '18:15', 'yassine', 'cancelled')]), NOW)[0].moved, false);
});
test('a full day is skipped', () => {
    const full = openTimes('2027-03-04').map((time) => session('2027-03-04', time));
    assert.equal(planSeries(request, busyFrom(full), NOW)[0].date, '2027-03-08');
});
test('holidays are skipped', () => {
    const dates = planSeries({...request, days: [5], from: '2027-07-28', count: 1}, new Set(), NOW).map(({date}) => date);
    assert.deepEqual(dates, ['2027-08-06']);
});
test('two hours of notice', () => {
    assert.equal(canChange({date: '2027-03-01', time: '10:45'}, NOW), false);
    assert.equal(canChange({date: '2027-03-01', time: '11:30'}, NOW), true);
    assert.deepEqual(nextFree('yassine', new Set(), NOW), {date: '2027-03-01', time: '11:30'});
});
test('nobody works on their day off', () => assert.deepEqual(freeTimes('hajar', '2027-03-02', new Set(), NOW), []));
test('the best therapist works every chosen day', () => assert.equal(bestTherapist('knee', {...request, days: [2, 4]}, new Set(), NOW), 'yassine'));
test('sample data never books anyone twice', () => {
    for (const day of ['2026-12-26', '2027-01-01', '2027-03-07', '2027-07-30']) {
        const {sessions, plans} = makeSeed(new Date(`${day}T10:00`));
        assert.equal(new Set(sessions.map((s) => `${s.therapistId}${s.date}${s.time}`)).size, sessions.length);
        for (const plan of plans) assert.equal(sessions.filter((s) => s.planId === plan.id).length, plan.total);
        assert.ok(sessions.every((s) => toDate(s.date).getDay() !== 0));
        const mine = sessions.filter((s) => s.planId === 'plan-p01');
        assert.ok(mine.some((s) => s.status === 'done') && mine.some((s) => s.status === 'confirmed'));
    }
});
