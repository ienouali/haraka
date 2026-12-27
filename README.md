# Haraka

Demo of a physiotherapy practice, in French and Arabic. A patient books a whole series of sessions at once, then follows, moves or cancels them. The front desk runs the calendar, and therapists write up sessions, pain, progress and home exercises. Payments are recorded by hand, with printable receipts and a daily export; no money moves. The owner sees income, absences, how full the calendar is and results per therapist.

Exercises and measures are examples, not medical advice.

The practice, its team, its patients and its prices are fictional. Data stays in the browser (IndexedDB), and starts from `src/data/seed.json`.

```
npm install
npm run dev      # http://localhost:4105
npm test         # booking rules
npm run phone    # build, then open it from a phone on the same Wi-Fi (port 4106)
```

- `src/data/rules.ts`: opening hours, conflicts, series planning
- `src/data/rehab.ts`: measures, exercises, body zones
- `src/data/billing.ts`: balances, receipt numbers, amounts in words, export
- `src/data/figures.ts`: monthly figures; older months come from `history`, sample totals without detailed records
- `src/data/agenda.ts`: front desk rules
- `src/data/db.ts`: the only file that reads and writes data
