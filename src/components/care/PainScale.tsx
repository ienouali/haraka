import {PAIN} from './BodyMap';

/** 0 to 10. The darker the red, the stronger the pain. */
export default function PainScale({label, hint, value, onChange}: {label: string; hint?: string; value: number | null; onChange: (value: number) => void}) {
    return (
        <fieldset className="min-w-0">
            <legend className="font-medium">{label}</legend>
            {hint && <p className="text-sm text-muted">{hint}</p>}
            <div className="mt-2 grid grid-cols-6 gap-1 sm:grid-cols-11">
                {PAIN.map((color, n) => (
                    <label key={n} style={value === n ? {background: color, color: n > 5 ? '#fefefd' : '#1a1a1a'} : undefined} className="relative grid h-11 place-items-center rounded-lg bg-card font-mono shadow-[inset_0_0_0_1px_#dddcd8] transition-colors hover:bg-soft has-checked:font-semibold has-checked:shadow-[inset_0_0_0_2px_var(--color-ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue">
                        <input type="radio" name={label} aria-label={String(n)} checked={value === n} onChange={() => onChange(n)} className="absolute inset-0 cursor-pointer opacity-0"/>{n}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
