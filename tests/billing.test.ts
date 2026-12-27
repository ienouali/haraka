import assert from 'node:assert/strict';
import {test} from 'node:test';
import {accountOf, inWords, receiptNumber, sum, toCsv} from '../src/data/billing.ts';
import {makeSeed} from '../src/data/seed.ts';

const NOW = new Date('2026-12-26T19:00'), db = makeSeed(NOW), plan = db.plans[0];

test('finished sessions are owed, absences are not', () => {
    const base = {...db, payments: []}, before = accountOf(base, plan);
    assert.equal(before.balance, -before.done * before.price);
    const missed = {...base, sessions: db.sessions.map((session) => (session.id === `${plan.id}-1` ? {...session, status: 'absent' as const} : session))};
    assert.equal(accountOf(missed, plan).balance, before.balance + before.price);
});
test('a cancelled payment no longer counts', () => {
    const payments = db.payments.filter(({planId}) => planId === plan.id), cancelled = payments.map((payment, i) => (i ? payment : {...payment, cancelled: true}));
    assert.equal(sum(cancelled), sum(payments) - payments[0].amount);
});
test('nobody in the sample paid more than the series, and nobody paid in the future', () => {
    for (const item of db.plans) assert.ok(accountOf(db, item).paid <= item.total * accountOf(db, item).price);
    assert.ok(db.payments.every(({at}) => at <= NOW.getTime()));
});
test('receipt numbers follow each other', () => {
    assert.deepEqual(db.payments.map(({number}) => number), db.payments.map((_, i) => i + 1));
    assert.match(receiptNumber(db.payments[6]), /^2026-0007$/);
});
test('the sample has debts, advances and settled accounts', () => {
    const balances = db.plans.map((item) => Math.sign(accountOf(db, item).balance));
    assert.deepEqual([-1, 0, 1].map((sign) => balances.includes(sign)), [true, true, true]);
});
test('amounts in French words', () => {
    const cases: Record<number, string> = {21: 'vingt et un', 71: 'soixante et onze', 80: 'quatre-vingts', 81: 'quatre-vingt-un', 91: 'quatre-vingt-onze', 99: 'quatre-vingt-dix-neuf', 100: 'cent', 200: 'deux cents', 250: 'deux cent cinquante', 1000: 'mille', 1750: 'mille sept cent cinquante', 2000: 'deux mille', 5080: 'cinq mille quatre-vingts', 80000: 'quatre-vingt mille', 200000: 'deux cent mille'};
    for (const [n, words] of Object.entries(cases)) assert.equal(inWords(Number(n)), words);
});
test('CSV cells are safe for Excel', () => {
    assert.equal(toCsv([['=1+1', 'a;b', 'dit "oui"', 200]]), '\uFEFF\'=1+1;"a;b";"dit ""oui""";200\r\n');
});
