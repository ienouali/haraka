import {useState} from 'react';
import {findPatients, useNow} from '../components/agenda/model';
import PaymentDialog from '../components/money/PaymentDialog';
import ReceiptDialog from '../components/money/Receipt';
import {Arrow} from '../components/ui';
import {accountOf, METHODS, receiptNumber, sum, toCsv} from '../data/billing';
import {useDb} from '../data/db';
import {treatmentById} from '../data/practice';
import {addDays, openTimes, toDate, toIso} from '../data/rules';
import type {Db} from '../data/seed';
import {download} from '../download';
import {fill} from '../i18n';
import {useMoney} from '../i18n.money';

export default function PaymentsPage() {
    const db = useDb(), {t} = useMoney();
    return db ? <Till db={db}/> : <main className="min-h-dvh"><p role="status" className="sr-only">{t.loading}</p></main>;
}

const clock = (at: number) => new Date(at).toTimeString().slice(0, 5);

function Till({db}: {db: Db}) {
    const {t, m, pick, price, long, state, unpaid} = useMoney();
    const today = toIso(useNow());
    const [picked, setPicked] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [paying, setPaying] = useState<string | null>(null);
    const [receiptId, setReceipt] = useState<string | null>(null);

    // On a closed day, show the last one with payments.
    const last = toIso(new Date(Math.max(0, ...db.payments.map(({at}) => at)))), date = picked ?? (openTimes(today).length ? today : last);
    const step = (by: 1 | -1) => {
        let next = addDays(date, by);
        if (toDate(next).getDay() === 0 && next !== today) next = addDays(next, by);
        setPicked(next);
    };
    const patients = new Map(db.patients.map((patient) => [patient.id, patient])), plans = new Map(db.plans.map((plan) => [plan.id, plan]));
    const nameOf = (planId: string) => patients.get(plans.get(planId)!.patientId)!.name;
    const payments = db.payments.filter(({at}) => toIso(new Date(at)) === date).sort((a, b) => b.number - a.number);
    const accounts = db.plans.map((plan) => ({plan, patient: patients.get(plan.patientId)!, account: accountOf(db, plan)}));
    const debts = accounts.filter(({account}) => account.balance < 0).sort((a, b) => a.account.balance - b.account.balance);
    const matches = new Set(findPatients(db.patients, query).map(({id}) => id));
    const found = query.trim() ? accounts.filter(({patient}) => matches.has(patient.id)).slice(0, 8) : debts;
    const receipt = db.payments.find(({id}) => id === receiptId);

    const save = () => download(`haraka-${date}.csv`, 'text/csv;charset=utf-8', toCsv([m.csv, ...[...payments].reverse().map((payment) => [date, clock(payment.at), receiptNumber(payment), nameOf(payment.planId), pick(treatmentById.get(plans.get(payment.planId)!.treatmentId)!.label), m[payment.method], payment.amount, payment.cancelled ? m.cancelled : m.valid])]));

    return (
        <main tabIndex={-1} className="mx-auto max-w-[80rem] px-3 pb-24 pt-5 outline-none sm:px-5">
            <h1 className="sr-only">{m.payments}</h1>
            <div className="flex flex-wrap items-center gap-3">
                <h2 className="title me-1 text-[1.75rem] first-letter:uppercase" aria-live="polite">{long(date)}</h2>
                <div className="flex items-center gap-2">
                    <button type="button" aria-label={m.prev} onClick={() => step(-1)} className="button button-line button-icon"><Arrow back/></button>
                    <button type="button" aria-label={m.next} disabled={date >= today} onClick={() => step(1)} className="button button-line button-icon"><Arrow/></button>
                    {date !== today && <button type="button" onClick={() => setPicked(today)} className="button button-line">{m.today}</button>}
                </div>
            </div>

            <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
                <section aria-labelledby="received-day" className="card">
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 p-5 sm:p-6">
                        <div><h3 id="received-day" className="text-muted">{m.received}</h3><p className="font-mono text-[2.75rem] font-medium leading-tight tracking-tight">{price(sum(payments))}</p></div>
                        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">{METHODS.map((method) => <div key={method}><dt className="text-sm text-muted">{m[method]}</dt><dd className="font-mono font-medium">{price(sum(payments.filter((payment) => payment.method === method)))}</dd></div>)}</dl>
                    </div>
                    {payments.length ? <>
                        <ul className="border-t border-line">
                            {payments.map((payment) => (
                                <li key={payment.id} className="border-b border-line">
                                    <button type="button" onClick={() => setReceipt(payment.id)} aria-label={`${fill(m.receiptOf, {n: receiptNumber(payment)})}${t.comma}${nameOf(payment.planId)}${t.comma}${price(payment.amount)}${payment.cancelled ? `${t.comma}${m.cancelled}` : ''}`} className="grid min-h-15 w-full grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2 text-start transition-colors hover:bg-soft sm:grid-cols-[3.25rem_minmax(0,1fr)_7rem_7rem] sm:px-6">
                                        <span className="font-mono text-sm text-muted">{clock(payment.at)}</span>
                                        <span className="min-w-0 leading-snug"><span className="block truncate font-medium">{nameOf(payment.planId)}</span><span className="block text-sm text-muted"><span className="font-mono">{receiptNumber(payment)}</span><span className="sm:hidden"> · {m[payment.method]}</span>{payment.cancelled && <span className="text-red"> · {m.cancelled}</span>}</span></span>
                                        <span className="text-[.9375rem] text-muted max-sm:hidden">{m[payment.method]}</span>
                                        <span className={`whitespace-nowrap text-end font-mono ${payment.cancelled ? 'text-muted line-through' : 'font-medium'}`}>{price(payment.amount)}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6"><p className="text-sm text-muted">{fill(m.count, {n: payments.length})}</p><button type="button" className="button button-line" onClick={save}>{m.exportDay}</button></div>
                    </> : <p className="border-t border-line p-6 text-muted">{m.none}</p>}
                </section>

                <aside className="card p-5">
                    <div className="flex items-baseline justify-between gap-3"><h3 className="font-semibold">{m.owed}</h3><p className="font-mono text-lg font-medium">{price(debts.reduce((total, {account}) => total - account.balance, 0))}</p></div>
                    <p className="text-sm text-muted">{debts.length ? m.owedText : m.nobody}</p>
                    <label className="mt-4 block text-sm font-medium">{m.find}<input type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={m.findHint} className="input mt-1.5 text-base font-normal"/></label>
                    <ul className="-mx-2 mt-3">
                        {found.map(({plan, patient, account}) => (
                            <li key={plan.id}>
                                <button type="button" onClick={() => setPaying(plan.id)} className="flex min-h-15 w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-start transition-colors hover:bg-soft">
                                    <span className="min-w-0 leading-snug"><span className="block truncate font-medium">{patient.name}</span><span className="block text-sm text-muted">{pick(treatmentById.get(plan.treatmentId)!.label)}{account.balance < 0 && `${t.comma}${unpaid(account)}`}</span></span>
                                    <span className={`whitespace-nowrap text-end ${account.balance < 0 ? 'font-mono font-medium' : 'text-sm text-muted'}`}>{account.balance < 0 ? price(-account.balance) : state(account)}</span>
                                </button>
                            </li>
                        ))}
                        {query.trim() && !found.length && <li role="status" className="px-2 py-3 text-muted">{m.noResult}</li>}
                    </ul>
                </aside>
            </div>
            {paying && <PaymentDialog db={db} planId={paying} onClose={() => setPaying(null)} onPaid={() => { setPicked(today); setQuery(''); }}/>}
            {receipt && <ReceiptDialog db={db} payment={receipt} onClose={() => setReceipt(null)}/>}
        </main>
    );
}
