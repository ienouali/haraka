import {useState} from 'react';
import {accountOf} from '../../data/billing';
import type {Db, Plan} from '../../data/seed';
import {useMoney} from '../../i18n.money';
import PaymentList from './PaymentList';
import ReceiptDialog from './Receipt';

/** What the patient sees: their balance and their receipts. */
export default function YourPayments({db, plan}: {db: Db; plan: Plan}) {
    const {m, price} = useMoney();
    const [open, setOpen] = useState<string | null>(null);
    const {balance, paid, left} = accountOf(db, plan), payments = db.payments.filter(({planId}) => planId === plan.id), receipt = payments.find(({id}) => id === open);
    return (
        <section aria-labelledby="payments" className="row grid lg:grid-cols-2">
            <div className="p-5 py-10 md:px-8">
                <h2 id="payments" className="title text-2xl">{m.yours}</h2>
                <p className="mt-1 text-muted">{m.yoursText}</p>
                {balance ? <><p className="mt-6 font-medium text-muted">{balance < 0 ? m.toPay : m.ahead}</p><p className="font-mono text-[2.75rem] font-medium leading-tight tracking-tight">{price(Math.abs(balance))}</p></> : <p className="mt-6 flex items-center gap-2 text-lg font-medium"><span className="size-2 rounded-full bg-green"/>{m.nothing}</p>}
                <dl className="mt-5 grid max-w-sm grid-cols-[1fr_auto] gap-y-1.5"><dt className="text-muted">{m.paid}</dt><dd className="text-end font-mono">{price(paid)}</dd><dt className="text-muted">{m.leftSeries}</dt><dd className="text-end font-mono">{price(left)}</dd></dl>
            </div>
            <div className="border-line panel p-5 max-lg:border-t md:px-8 lg:border-s lg:py-8">{payments.length ? <PaymentList payments={payments} onReceipt={({id}) => setOpen(id)}/> : <p className="text-muted">{m.noPayment}</p>}</div>
            {receipt && <ReceiptDialog db={db} payment={receipt} onClose={() => setOpen(null)}/>}
        </section>
    );
}
