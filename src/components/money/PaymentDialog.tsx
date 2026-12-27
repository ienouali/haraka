import {useState, type FormEvent} from 'react';
import {accountOf, METHODS, type Method} from '../../data/billing';
import {addPayment, cancelPayment, newId} from '../../data/db';
import {treatmentById} from '../../data/practice';
import type {Db, Payment} from '../../data/seed';
import {fill} from '../../i18n';
import {useMoney} from '../../i18n.money';
import {Dialog} from '../ui';
import PaymentList from './PaymentList';
import ReceiptDialog from './Receipt';

export default function PaymentDialog({db, planId, onClose, onPaid}: {db: Db; planId: string; onClose: () => void; onPaid?: () => void}) {
    const {t, m, lang, pick, price, state} = useMoney();
    const plan = db.plans.find(({id}) => id === planId)!, patient = db.patients.find(({id}) => id === plan.patientId)!;
    const account = accountOf(db, plan), owed = Math.max(0, -account.balance);
    // Same id for the whole visit, so a double click can't record the payment twice.
    const [id] = useState(newId);
    // Follows what is owed until someone types an amount.
    const [typed, setAmount] = useState<string | null>(null), amount = typed ?? String(Math.min(owed || account.price, account.left));
    const [method, setMethod] = useState<Method>('cash');
    const [error, setError] = useState('');
    const [open, setOpen] = useState<{id: string; saved: boolean} | null>(null);
    const [cancelling, setCancelling] = useState<Payment | null>(null);
    const payments = db.payments.filter((payment) => payment.planId === planId);
    const shown = open && payments.find((payment) => payment.id === open.id);

    if (shown) return <ReceiptDialog db={db} payment={shown} saved={open.saved} onClose={() => (open.saved ? onClose() : setOpen(null))}/>;
    if (cancelling) return (
        <Dialog key="cancel" title={m.sure} onClose={() => setCancelling(null)}>
            <p className="font-medium">{patient.name}{t.comma}{price(cancelling.amount)}{t.comma}{m[cancelling.method]}</p>
            <p className="mt-2 text-muted">{m.sureText}</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
                <button type="button" className="button button-line" onClick={() => setCancelling(null)}>{m.keep}</button>
                <button type="button" className="button button-danger" onClick={async () => { await cancelPayment(cancelling.id); setCancelling(null); setAmount(null); }}>{m.yes}</button>
            </div>
        </Dialog>
    );

    const digits = amount.replace(/\s/g, ''), value = /^\d{1,6}$/.test(digits) ? Number(digits) : 0;
    const quick = ([[m.due, owed], [m.one, account.price], [m.all, account.left]] as const).filter(([, sum], i, all) => sum > 0 && sum <= account.left && all.findIndex(([, other]) => other === sum) === i);
    const change = (next: string) => { setAmount(next); setError(''); };
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!value) return setError(m.badAmount);
        if (value > account.left || !(await addPayment({id, planId, amount: value, method}))) return setError(fill(m.tooMuch, {a: price(account.left)}));
        setOpen({id, saved: true});
        onPaid?.();
    };
    return (
        <Dialog key="account" title={patient.name} onClose={onClose}>
            <p className="-mt-2 text-muted">{pick(treatmentById.get(plan.treatmentId)!.label)}{t.comma}<span className={`font-medium ${owed ? 'text-amber' : 'text-green'}`}>{state(account)}</span></p>
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1.5 rounded-lg bg-soft p-4 text-[.9375rem]">
                <dt className="text-muted">{m.sessionsDone}</dt><dd className="text-end font-mono"><span dir="ltr">{account.done} × {account.price}</span></dd>
                <dt className="text-muted">{m.paid}</dt><dd className="text-end font-mono">{price(account.paid)}</dd>
                <dt className="text-muted">{m.leftSeries}</dt><dd className="text-end font-mono">{price(account.left)}</dd>
            </dl>
            {account.left ? (
                <form noValidate onSubmit={submit} className="mt-5">
                    <label htmlFor="amount" className="font-medium">{m.amount}</label>
                    <div className="relative mt-1.5">
                        <input id="amount" inputMode="numeric" autoComplete="off" dir="ltr" value={amount} onChange={(event) => change(event.target.value)} aria-invalid={!!error} aria-describedby={error ? 'amount-error' : undefined} className={`input h-14! font-mono text-2xl font-medium ${lang === 'ar' ? 'pl-16!' : 'pr-16!'}`}/>
                        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-4 grid place-items-center text-muted">{t.currency}</span>
                    </div>
                    {error && <p id="amount-error" role="alert" className="mt-1.5 text-[.9375rem] text-red">{error}</p>}
                    <div className="mt-2.5 flex flex-wrap gap-2">{quick.map(([label, sum]) => <button key={label} type="button" aria-pressed={value === sum} onClick={() => change(String(sum))} className="button button-line">{label}<span className="font-mono text-muted">{sum.toLocaleString('fr-FR')}</span></button>)}</div>
                    <fieldset className="mt-5">
                        <legend className="font-medium">{m.method}</legend>
                        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">{METHODS.map((item) => <label key={item} className="tile grid min-h-12 place-items-center font-medium"><input type="radio" name="method" checked={item === method} onChange={() => setMethod(item)}/>{m[item]}</label>)}</div>
                    </fieldset>
                    <button className="button mt-5 w-full">{value ? fill(m.confirm, {a: price(value)}) : m.take}</button>
                </form>
            ) : <p className="mt-5 flex items-center gap-2 font-medium"><span className="size-2 rounded-full bg-green"/>{m.full}</p>}
            {payments.length > 0 && <section aria-labelledby="received" className="mt-7"><h3 id="received" className="border-b border-line pb-2 font-semibold">{m.history}</h3><PaymentList payments={payments} onReceipt={(payment) => setOpen({id: payment.id, saved: false})} onCancel={setCancelling}/></section>}
        </Dialog>
    );
}
