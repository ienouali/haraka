import {useEffect, useId, useRef, type ReactNode} from 'react';
import type {Treatment} from '../data/practice';
import type {Status} from '../data/rules';
import {useText} from '../i18n';

export const Mark = ({className = 'size-7'}: {className?: string}) => (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true"><rect width="32" height="32" rx="7" fill="currentColor"/><path d="M7 22h9l7-12" fill="none" stroke="#fefefd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><circle cx="16" cy="22" r="2.600" fill="currentColor" stroke="#fefefd" strokeWidth="2"/></svg>
);
export const Glyph = ({glyph, className = 'size-12'}: {glyph: Treatment['glyph']; className?: string}) => (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={glyph.path}/>
        {glyph.joints.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.800" className="fill-card"/>)}
    </svg>
);
export const Arrow = ({back}: {back?: boolean}) => <svg viewBox="0 0 16 16" className={`size-4 ${back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'}`} fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>;

export const STATUS_COLOR: Record<Status, string> = {confirmed: 'bg-blue', arrived: 'bg-green', done: 'bg-green', absent: 'bg-red', cancelled: 'bg-red'};
export function StatusLabel({status}: {status: Status}) {
    const {t} = useText();
    return <span className="inline-flex items-center gap-2 whitespace-nowrap"><span className={`size-2 rounded-full ${STATUS_COLOR[status]}`}/>{t[status]}</span>;
}

export function Dialog({title, onClose, children}: {title: string; onClose: () => void; children: ReactNode}) {
    const {t} = useText();
    const ref = useRef<HTMLDialogElement>(null), id = useId();
    useEffect(() => {
        const dialog = ref.current!;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    return (
        <dialog ref={ref} aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => event.target === ref.current && onClose()} className="card max-h-[88dvh] sm:w-[34rem]">
            <div className="p-5 sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-4">
                    <h2 id={id} className="title text-2xl">{title}</h2>
                    <button type="button" aria-label={t.close} onClick={onClose} className="button button-quiet button-icon -m-2"><svg viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button>
                </div>
                {children}
            </div>
        </dialog>
    );
}

export function Segmented<T extends string>({label, value, options, onChange}: {label: string; value: T; options: (readonly [T, string])[]; onChange: (value: T) => void}) {
    return (
        <div role="radiogroup" aria-label={label} className="inline-flex max-w-full rounded-[5px] bg-[#eeedea] p-[3px]">
            {options.map(([id, name]) => (
                <label key={id} className="relative grid min-h-10 place-items-center rounded-[3px] px-4 text-[.9375rem] font-medium text-muted transition-[background-color,box-shadow,color] hover:text-ink has-checked:bg-card has-checked:text-ink has-checked:shadow-[0_0_0_1px_rgb(26_26_26/.06),0_1px_3px_rgb(26_26_26/.14)] has-focus-visible:outline-2 has-focus-visible:outline-blue pointer-fine:min-h-[2.125rem]">
                    <input type="radio" name={label} checked={id === value} onChange={() => onChange(id)} className="absolute inset-0 cursor-pointer opacity-0"/>{name}
                </label>
            ))}
        </div>
    );
}
