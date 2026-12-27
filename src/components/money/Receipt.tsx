import {createPortal} from 'react-dom';
import {inWords, receiptNumber, sum} from '../../data/billing';
import {treatmentById} from '../../data/practice';
import type {Db, Payment} from '../../data/seed';
import {fill} from '../../i18n';
import {useMoney} from '../../i18n.money';
import {Dialog, Mark} from '../ui';

const METHOD_FR = {cash: 'espèces', card: 'carte bancaire', cheque: 'chèque', transfer: 'virement'};
const dirhams = (amount: number) => `${amount.toLocaleString('fr-FR')} DH`;

/** Always in French, like most receipts handed to insurers. Totals are those of the day it was issued. */
function Paper({db, payment}: {db: Db; payment: Payment}) {
    const plan = db.plans.find(({id}) => id === payment.planId)!, patient = db.patients.find(({id}) => id === plan.patientId)!;
    const treatment = treatmentById.get(plan.treatmentId)!, paid = sum(db.payments.filter((item) => item.planId === plan.id && item.number <= payment.number));
    const rows = [
        ['Reçu de', patient.name],
        ['Pour', `${treatment.label.fr}, ${plan.total > 1 ? `série de ${plan.total} séances` : 'une séance'} à ${dirhams(treatment.price)}`],
        ['Payé par', METHOD_FR[payment.method]],
        ['Total payé', `${dirhams(paid)} sur ${dirhams(plan.total * treatment.price)}`],
    ];
    return (
        <article lang="fr" dir="ltr" className="text-left text-[.9375rem]">
            <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
                <div><p className="flex items-center gap-2 text-lg font-semibold tracking-tight"><Mark/>Haraka</p><p className="mt-1.5 text-sm text-muted">Cabinet de kinésithérapie<br/>Quartier Gauthier, Casablanca</p></div>
                <p className="text-right"><span className="block font-semibold">Reçu</span><span className="block font-mono">{receiptNumber(payment)}</span><span className="block text-sm text-muted">{new Date(payment.at).toLocaleDateString('fr-FR')}</span></p>
            </header>
            <p className={`mt-5 font-mono text-4xl font-medium tracking-tight ${payment.cancelled ? 'line-through' : ''}`}>{dirhams(payment.amount)}</p>
            <p className="text-muted first-letter:uppercase">{inWords(payment.amount)} dirham{payment.amount > 1 ? 's' : ''}</p>
            {payment.cancelled && <p className="mt-2 font-semibold text-red">Reçu annulé</p>}
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">{rows.map(([label, value]) => <div key={label} className="contents"><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>
            <p className="mt-6 border-t border-line pt-3 text-sm text-muted">Démonstration : cabinet et patient fictifs, reçu sans valeur.</p>
        </article>
    );
}

export default function ReceiptDialog({db, payment, saved, onClose}: {db: Db; payment: Payment; saved?: boolean; onClose: () => void}) {
    const {t, m} = useMoney();
    return (
        <Dialog title={fill(m.receiptNo, {n: `\u2066${receiptNumber(payment)}\u2069`})} onClose={onClose}>
            {saved && <p role="status" className="mb-4 flex items-center gap-2 font-medium"><span className="size-2 rounded-full bg-green"/>{m.saved}</p>}
            <div className="rounded-lg border border-line p-5"><Paper db={db} payment={payment}/></div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
                <button type="button" className="button button-line" onClick={onClose}>{t.close}</button>
                <button type="button" className="button" onClick={() => print()}>{m.print}</button>
            </div>
            {createPortal(<div className="print-only"><Paper db={db} payment={payment}/></div>, document.body)}
        </Dialog>
    );
}
