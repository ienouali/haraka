import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EXERCISES, MEASURES, SAMPLES, ZONE_IDS} from '../src/data/rehab.ts';
import {makeSeed} from '../src/data/seed.ts';

const db = makeSeed(new Date('2026-12-26T19:00'));

test('every finished session has a note, and no other', () => {
    const done = db.sessions.filter(({status}) => status === 'done').map(({id}) => id).sort();
    assert.deepEqual(db.notes.map(({id}) => id).sort(), done);
});
test('sample values stay on their scales', () => {
    for (const note of db.notes) {
        const {min, max} = MEASURES[db.plans.find(({id}) => id === note.planId)!.treatmentId];
        assert.ok(note.measure >= min && note.measure <= max && note.before <= 10 && note.after >= 0 && note.after <= note.before);
    }
});
test('patients get better', () => {
    const mine = db.notes.filter(({planId}) => planId === 'plan-p01');
    assert.ok(mine.at(-1)!.after < mine[0].after && mine.at(-1)!.measure > mine[0].measure);
});
test('samples only use known zones and exercises', () => {
    for (const {start} of db.assessments) for (const zone of Object.keys(start)) assert.ok(ZONE_IDS.includes(zone), zone);
    for (const [treatment, {exercises}] of Object.entries(SAMPLES)) for (const id of exercises) assert.ok(EXERCISES.find((item) => item.id === id)?.for.includes(treatment as never), `${treatment} ${id}`);
});
