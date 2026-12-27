import {Fragment, useRef, type KeyboardEvent, type PointerEvent} from 'react';
import {treatmentById, type Therapist, type TherapistId} from '../../data/practice';
import {ALL_TIMES, openTimes, SESSION_MINUTES, TIMES, toIso} from '../../data/rules';
import {isUnmarked} from '../../data/agenda';
import {fill} from '../../i18n';
import {useDesk} from '../../i18n.agenda';
import {targetKey, type Entry, type Placing, type Target} from './model';

export interface Column {therapist: Therapist; date: string}
interface Props {
    columns: Column[]; week: boolean; now: Date; working: string; bySlot: Map<string, Entry>; selected: string | null; placing: Placing | null; over: string | null;
    canPlace: (therapistId: TherapistId, slot: Target['slot']) => boolean;
    onSelect: (entry: Entry) => void; onArrived: (entry: Entry) => void; onSlot: (target: Target) => void; onDay: (date: string) => void;
    onGrab: (entry: Entry, event: PointerEvent) => void;
}
const ROW = 62, LUNCH = 30;

export default function Grid({columns, week, now, working, bySlot, selected, placing, over, canPlace, onSelect, onArrived, onSlot, onDay, onGrab}: Props) {
    const {t, d, pick, short, long} = useDesk();
    const grid = useRef<HTMLDivElement>(null);
    const today = toIso(now);

    // Arrow keys walk through the grid, like in a spreadsheet.
    const onKeyDown = (event: KeyboardEvent) => {
        const cell = (event.target as HTMLElement).dataset.cell;
        const rtl = document.documentElement.dir === 'rtl' ? -1 : 1;
        const move = {ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, rtl], ArrowLeft: [0, -rtl]}[event.key];
        if (!cell || !move) return;
        event.preventDefault();
        let [row, column] = cell.split('-').map(Number);
        while ((row += move[0]) >= 0 && row < ALL_TIMES.length && (column += move[1]) >= 0 && column < columns.length) {
            const next = grid.current!.querySelector<HTMLElement>(`[data-cell="${row}-${column}"]`);
            if (next) return next.focus();
        }
    };

    const position = () => {
        const minutes = now.getHours() * 60 + now.getMinutes();
        for (let i = ALL_TIMES.length - 1; i >= 0; i--) {
            const since = minutes - Number(ALL_TIMES[i].slice(0, 2)) * 60 - Number(ALL_TIMES[i].slice(3));
            if (since >= 0) return since > SESSION_MINUTES ? null : (i + since / SESSION_MINUTES) * ROW + (i >= TIMES.morning.length ? LUNCH : 0);
        }
        return null;
    };
    const line = columns.some(({date}) => date === today) && openTimes(today).length ? position() : null;

    return (
        <div ref={grid} onKeyDown={onKeyDown} className="grid bg-card" style={{gridTemplateColumns: `3.75rem repeat(${columns.length}, minmax(0, 1fr))`}}>
            <div className="sticky top-16 z-20 border-b border-line bg-card"/>
            {columns.map(({therapist, date}) => {
                const works = therapist.days.includes(new Date(`${date}T12:00`).getDay()) && openTimes(date).length;
                const count = ALL_TIMES.filter((time) => bySlot.has(targetKey({therapistId: therapist.id, slot: {date, time}}))).length;
                return (
                    <div key={therapist.id + date} className="sticky top-16 z-20 border-b border-s border-line bg-card px-2 py-2.5 sm:px-3">
                        {week ? (
                            <button type="button" onClick={() => onDay(date)} aria-label={long(date)} className="button button-quiet -ms-3 max-w-full"><span className={`truncate first-letter:uppercase ${date === today ? 'text-blue' : ''}`}>{short(date)}</span></button>
                        ) : (
                            <div className="flex items-center gap-2.5">
                                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-line font-mono text-xs">{therapist.initials}</span>
                                <div className="min-w-0 leading-tight"><h3 className="truncate font-semibold">{pick(therapist.name)}</h3><p className="text-sm text-muted">{fill(d.room, {n: therapist.room})}</p></div>
                                {!!works && <p className="ms-auto whitespace-nowrap font-mono text-sm text-muted" aria-label={fill(d.sessionsCount, {n: count})}>{count}/{openTimes(date).length}</p>}
                            </div>
                        )}
                    </div>
                );
            })}

            <div className="relative col-span-full grid grid-cols-subgrid">
                {ALL_TIMES.map((time, row) => (
                    <Fragment key={time}>
                        {row === TIMES.morning.length && <p className="col-span-full flex items-center justify-center border-b border-line bg-soft text-xs text-muted" style={{height: LUNCH}}>{d.lunch}</p>}
                        <p className="border-b border-line pe-2 pt-1.5 text-end font-mono text-xs text-muted">{time}</p>
                        {columns.map(({therapist, date}, column) => {
                            const target: Target = {therapistId: therapist.id, slot: {date, time}}, key = targetKey(target), entry = bySlot.get(key), cell = `${row}-${column}`;
                            const open = openTimes(date).includes(time) && therapist.days.includes(new Date(`${date}T12:00`).getDay());
                            const where = `${long(date)}${t.comma}${time}${t.comma}${pick(therapist.name)}`;
                            return (
                                <div key={key} style={{height: ROW}} className={`relative border-b border-s border-line p-[3px] ${open ? '' : 'hatch'}`}>
                                    {entry ? card(entry, cell, where)
                                        : open && canPlace(therapist.id, target.slot) && (
                                            <button
                                                type="button" data-cell={cell} data-slot={key} tabIndex={placing ? 0 : -1} aria-label={`${placing ? d.placeAt : d.newAt}${t.comma}${where}`} onClick={() => onSlot(target)}
                                                className={`group grid size-full place-items-center rounded-lg text-sm font-medium transition-colors ${over === key ? 'bg-blue text-card' : placing ? 'bg-[#e4effb] text-blue hover:bg-blue hover:text-card' : 'text-muted hover:bg-soft focus-visible:bg-soft'}`}
                                            >
                                                <span className={placing ? 'font-mono' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}>{placing ? time : `+ ${time}`}</span>
                                            </button>
                                        )}
                                </div>
                            );
                        })}
                    </Fragment>
                ))}
                {line !== null && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 flex items-center" style={{top: line}}><span className="-mt-px ms-[3.4rem] size-2.5 rounded-full bg-red"/><span className="h-px flex-1 bg-red"/></div>}
            </div>
        </div>
    );

    function card(entry: Entry, cell: string, where: string) {
        const {session, patient, plan, number} = entry;
        const unmarked = isUnmarked(session, now), chosen = selected === session.id;
        const tone = unmarked ? 'bg-[#fdf3e0] text-[#5f3800]' : {confirmed: 'bg-[#eaf2fc] text-[#0b3565]', arrived: 'bg-[#dcf2e2] text-[#0f4a25]', done: 'bg-soft text-muted', absent: 'bg-[#fbe9e9] text-[#7c181b]', cancelled: ''}[session.status];
        const word = unmarked ? d.toMark : session.status === 'confirmed' ? '' : t[session.status];
        const lifted = placing?.kind === 'move' && placing.entry.session.id === session.id;
        // Arrivals are the desk's most frequent action, so they take one click.
        const quick = session.status === 'confirmed' && session.date <= working && !placing && !week;
        const care = pick(treatmentById.get(plan.treatmentId)!.label);
        return (
            <div className={`group relative z-1 size-full rounded-lg transition-[opacity,box-shadow] ${tone} ${lifted ? 'opacity-40' : placing ? 'opacity-60' : 'hover:shadow-[0_2px_8px_rgb(26_26_26/.14)]'} ${chosen ? 'shadow-[0_0_0_2px_var(--color-ink)]!' : ''}`}>
                <button
                    type="button" data-cell={cell} data-session={session.id} aria-pressed={chosen} disabled={!!placing && !lifted}
                    aria-label={`${patient.name}${t.comma}${care}${t.comma}${fill(d.nOfLong, {a: number, b: plan.total})}${t.comma}${word || t.confirmed}${t.comma}${where}`}
                    onClick={() => onSelect(entry)} onPointerDown={(event) => session.status === 'confirmed' && onGrab(entry, event)}
                    className={`flex size-full flex-col justify-center rounded-lg px-2.5 text-start leading-tight ${session.status === 'confirmed' ? 'pointer-fine:cursor-grab' : ''}`}
                >
                    <span className={`w-full truncate text-[.9375rem] font-medium ${session.status === 'absent' ? 'line-through' : ''}`}>{patient.name}</span>
                    <span className="mt-0.5 flex w-full items-center gap-1.5 text-[.8125rem]">
                        {word && <span className="truncate font-semibold">{word}</span>}
                        <span className={`truncate ${word && week ? 'hidden' : ''}`}>{care}</span>
                        <span className="font-mono text-xs max-xl:hidden">{number}/{plan.total}</span>
                    </span>
                </button>
                {quick && <button type="button" aria-label={`${d.markArrived}${t.comma}${patient.name}`} onClick={() => onArrived(entry)} className="button button-line absolute end-1.5 top-1/2 -translate-y-1/2 px-3 pointer-fine:min-h-8 pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100">{d.markArrived}</button>}
            </div>
        );
    }
}
