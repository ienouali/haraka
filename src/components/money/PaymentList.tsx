import {receiptNumber} from '../../data/billing';
import type {Payment} from '../../data/seed';
import {toIso} from '../../data/rules';
import {fill} from '../../i18n';
import {useMoney} from '../../i18n.money';

/** Payments of one patient, newest first. */
export default function PaymentList({payments, onReceipt, onCancel}: {payments: Payment[]; onReceipt: (payment: Payment) => void; onCancel?: (payment: Payment) => void}) {
    const {m, short, price} = useMoney();
    return (
        <ul>
            {[...payments].sort((a, b) => b.number - a.number).map((payment) => {
                const number = `\u2066${receiptNumber(payment)}\u2069`;
                return (
                    <li key={payment.id} className="flex min-h-14 flex-wrap items-center gap-x-4 border-b border-line py-1.5 last:border-0">
                        <span className="min-w-0 flex-1 leading-snug"><span className="block first-letter:uppercase">{short(toIso(new Date(payment.at)))}</span><span className="block text-sm text-muted">{m[payment.method]}{payment.cancelled && <span className="text-red"> · {m.cancelled}</span>}</span></span>
                        <span className={`whitespace-nowrap font-mono ${payment.cancelled ? 'text-muted line-through' : 'font-medium'}`}>{price(payment.amount)}</span>
                        <span className="-me-3 flex">
                            <button type="button" className="button button-quiet" aria-label={fill(m.receiptOf, {n: number})} onClick={() => onReceipt(payment)}>{m.receipt}</button>
                            {onCancel && !payment.cancelled && <button type="button" className="button button-quiet text-red" aria-label={`${m.cancel} ${number}`} onClick={() => onCancel(payment)}>{m.cancel}</button>}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}
