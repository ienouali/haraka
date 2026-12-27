import {useMemo, useState} from 'react';
import type {TherapistId} from '../data/practice';
import {addDays, freeTimes, openTimes, toIso, type Busy, type Slot} from '../data/rules';
import {useText} from '../i18n';
import {Arrow, Dialog} from './ui';

interface Props {title: string; therapistId: TherapistId; slot: Slot; busy: Busy; error?: string; onPick: (slot: Slot) => void; onClose: () => void}

/** Picks another day and time for one session. */
export default function SlotPicker({title, therapistId, slot, busy, error, onPick, onClose}: Props) {
    const text = useText(), {t} = text;
    const now = useMemo(() => new Date(), []);
    const today = toIso(now);
    const [from, setFrom] = useState(() => (addDays(slot.date, -2) > today ? addDays(slot.date, -2) : today));
    const [date, setDate] = useState(slot.date < today ? today : slot.date);
    const [time, setTime] = useState<string | null>(null);
    const days = Array.from({length: 7}, (_, i) => addDays(from, i));
    const times = freeTimes(therapistId, date, busy, now);
    const shift = (by: number) => setFrom((current) => (addDays(current, by) < today ? today : addDays(current, by)));

    return (
        <Dialog title={title} onClose={onClose}>
            <p className="text-muted">{text.long(slot.date)}{t.comma}<span className="font-mono">{slot.time}</span></p>
            <div className="mb-2 mt-5 flex items-center justify-between">
                <p className="font-medium first-letter:uppercase">{text.month(from)}</p>
                <div className="flex gap-1">
                    <button type="button" aria-label={t.earlier} disabled={from === today} onClick={() => shift(-7)} className="button button-line button-icon"><Arrow back/></button>
                    <button type="button" aria-label={t.later} onClick={() => shift(7)} className="button button-line button-icon"><Arrow/></button>
                </div>
            </div>
            <div role="radiogroup" aria-label={t.pickDay} className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {days.map((day) => (
                    <label key={day} className="tile grid justify-items-center py-2 text-sm">
                        <input type="radio" name="pick-day" aria-label={text.long(day)} checked={day === date} disabled={!freeTimes(therapistId, day, busy, now).length} onChange={() => { setDate(day); setTime(null); }}/>
                        <span>{text.short(day).split(' ')[0].replace(/[.،]/g, '')}</span><span className="font-mono text-lg font-medium">{Number(day.slice(8))}</span>
                    </label>
                ))}
            </div>
            <p className="mb-2 mt-5 font-medium">{t.pickTime}</p>
            {times.length ? (
                <div role="radiogroup" aria-label={t.pickTime} className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                    {openTimes(date).filter((item) => times.includes(item)).map((item) => <label key={item} className="tile grid h-11 place-items-center font-mono"><input type="radio" name="pick-time" aria-label={item} checked={item === time} onChange={() => setTime(item)}/>{item}</label>)}
                </div>
            ) : <p className="text-muted">{t.noTimes}</p>}
            {error && <p role="alert" className="mt-4 font-medium text-red">{error}</p>}
            <button type="button" className="button mt-6 w-full" disabled={!time} onClick={() => time && onPick({date, time})}>{t.save}</button>
        </Dialog>
    );
}
