import {isUnmarked} from '../../data/agenda';
import type {Account} from '../../data/billing';
import {therapistById, treatmentById} from '../../data/practice';
import {startOf, type Status} from '../../data/rules';
import {fill} from '../../i18n';
import {useDesk} from '../../i18n.agenda';
import {useMoney} from '../../i18n.money';
import {STATUS_COLOR, StatusLabel} from '../ui';
import type {Entry} from './model';

interface Props {entry: Entry; account: Account; onPay: () => void; now: Date; working: string; onMark: (status: Status) => void; onMove: () => void; onCancel: () => void; onJump: (entry: Entry['session']) => void}

export default function SessionPanel({entry: {session, plan, patient, number, series}, account, onPay, now, working, onMark, onMove, onCancel, onJump}: Props) {
    const {t, d, pick, long, slot} = useDesk(), {m, state} = useMoney();
    const therapist = therapistById.get(session.therapistId)!, canMark = session.date <= working;
    const others = series.filter((item) => item.id !== session.id && startOf(item) > now).slice(0, 4);
    return (
        <div>
            <p className="flex items-center gap-2 font-medium">{isUnmarked(session, now) ? <><span className="size-2 rounded-full bg-amber"/>{d.toMark}</> : <StatusLabel status={session.status}/>}</p>
            <p className="mt-3 text-lg font-medium first-letter:uppercase">{long(session.date)}{t.comma}<span className="font-mono">{session.time}</span></p>
            <p className="text-muted">{pick(therapist.name)}{t.comma}{fill(d.room, {n: therapist.room})}</p>

            <div className="mt-5 flex flex-wrap gap-2">
                {session.status === 'confirmed' && <>
                    {canMark && <button type="button" className="button" onClick={() => onMark('arrived')}>{d.markArrived}</button>}
                    <button type="button" className={`button ${canMark ? 'button-line' : ''}`} onClick={onMove}>{d.move}</button>
                    {canMark && <button type="button" className="button button-line" onClick={() => onMark('absent')}>{d.markAbsent}</button>}
                </>}
                {session.status === 'arrived' && <button type="button" className="button" onClick={() => onMark('done')}>{d.markDone}</button>}
                {session.status !== 'confirmed' && <button type="button" className="button button-line" onClick={() => onMark('confirmed')}>{d.fix}</button>}
            </div>
            {!canMark && <p className="mt-3 text-sm text-muted">{d.earlyMark}</p>}

            <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 border-t border-line pt-5 text-[.9375rem]">
                <dt className="text-muted">{t.care}</dt><dd className="font-medium">{pick(treatmentById.get(plan.treatmentId)!.label)}</dd>
                <dt className="text-muted">{d.phone}</dt><dd><span dir="ltr" className="font-mono">{patient.phone.replace(/(\d\d)(?=\d)/g, '$1 ')}</span></dd>
                {plan.doctor && <><dt className="text-muted">{d.doctor}</dt><dd>{plan.doctor}</dd></>}
            </dl>
            <div className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-soft py-2.5 pe-2.5 ps-4">
                <p className="leading-snug"><span className="block text-sm text-muted">{m.payments}</span><span className={`font-medium ${account.balance < 0 ? 'text-amber' : 'text-green'}`}>{state(account)}</span></p>
                <button type="button" className="button button-line" aria-label={account.left ? undefined : m.open} onClick={onPay}>{account.left ? m.take : m.receipt}</button>
            </div>
            <p className="mt-6 font-medium">{fill(d.nOfLong, {a: number, b: plan.total})}</p>
            <div aria-hidden="true" className="mt-2 flex gap-[3px]">{series.map((item) => <span key={item.id} className={`h-5 flex-1 rounded-[3px] ${item.status === 'confirmed' ? 'bg-line' : STATUS_COLOR[item.status]} ${item.id === session.id ? 'outline-2 outline-offset-1 outline-ink' : ''}`}/>)}</div>
            {others.length > 0 && <>
                <p className="mb-1 mt-6 text-sm text-muted">{d.others}</p>
                <ul className="-mx-3">{others.map((item) => <li key={item.id}><button type="button" onClick={() => onJump(item)} className="button button-quiet w-full justify-start font-normal"><span className="first-letter:uppercase">{slot(item)}</span></button></li>)}</ul>
            </>}
            {session.status === 'confirmed' && <button type="button" className="button button-quiet -ms-3 mt-4 text-red" onClick={onCancel}>{d.cancel}</button>}
        </div>
    );
}
