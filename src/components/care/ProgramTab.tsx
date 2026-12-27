import {saveProgram} from '../../data/db';
import {exerciseById, EXERCISES} from '../../data/rehab';
import {addDays, toIso} from '../../data/rules';
import type {Db, HomeExercise, Plan} from '../../data/seed';
import {fill} from '../../i18n';
import {useCare} from '../../i18n.care';
import type {Say} from '../Toast';

export default function ProgramTab({db, plan, say}: {db: Db; plan: Plan; say: Say}) {
    const {c, pick} = useCare();
    const program = db.programs.find(({id}) => id === plan.id)?.exercises ?? [];
    const weekAgo = addDays(toIso(new Date()), -7);
    const active = db.logs.filter((log) => log.planId === plan.id && log.done.length > 0 && log.date >= weekAgo && log.date < toIso(new Date())).length;
    const others = EXERCISES.filter((exercise) => exercise.for.includes(plan.treatmentId) && !program.some(({id}) => id === exercise.id));
    const save = async (exercises: HomeExercise[], tell = false) => {
        const undo = await saveProgram(plan.id, exercises);
        if (undo && tell) say(c.savedProgram, undo);
    };
    const adjust = (id: string, values: Partial<HomeExercise>) => save(program.map((item) => (item.id === id ? {...item, ...values} : item)));

    return (
        <div>
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
                <div><h3 className="text-lg font-semibold">{c.program}</h3><p className="max-w-[58ch] text-muted">{c.programText}</p></div>
                {program.length > 0 && <p className="font-medium">{fill(c.week, {n: active})}</p>}
            </div>
            {program.length ? (
                <ul className="mt-4 border-t border-line">
                    {program.map(({id, sets, amount}) => {
                        const exercise = exerciseById.get(id)!, by = exercise.unit === 'seconds' ? 5 : 1;
                        return (
                            <li key={id} className="grid items-center gap-x-6 gap-y-3 border-b border-line py-4 md:grid-cols-[1fr_auto]">
                                <div><p className="font-medium">{pick(exercise.name)}</p><p className="max-w-[56ch] text-[.9375rem] text-muted">{pick(exercise.how)}</p></div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 max-md:-ms-3 max-md:justify-between">
                                    <Stepper label={c.sets} name={pick(exercise.name)} value={sets} min={1} max={6} onChange={(value) => adjust(id, {sets: value})}/>
                                    <Stepper label={c[exercise.unit]} name={pick(exercise.name)} value={amount} min={by} max={60} by={by} onChange={(value) => adjust(id, {amount: value})}/>
                                <button type="button" aria-label={`${c.remove}, ${pick(exercise.name)}`} onClick={() => save(program.filter((item) => item.id !== id), true)} className="button button-quiet">{c.remove}</button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            ) : <p className="mt-4 text-muted">{c.noProgram}</p>}
            {others.length > 0 && <>
                <h3 className="mb-3 mt-8 font-medium">{c.others}</h3>
                <ul className="grid gap-3 sm:grid-cols-2">
                    {others.map((exercise) => (
                        <li key={exercise.id} className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
                            <div><p className="font-medium">{pick(exercise.name)}</p><p className="text-sm text-muted">{fill(c.dose, {s: exercise.sets, a: exercise.amount, u: c[exercise.unit]})}</p></div>
                            <button type="button" aria-label={`${c.add}, ${pick(exercise.name)}`} onClick={() => save([...program, {id: exercise.id, sets: exercise.sets, amount: exercise.amount}], true)} className="button button-line">{c.add}</button>
                        </li>
                    ))}
                </ul>
            </>}
        </div>
    );
}

function Stepper({label, name, value, min, max, by = 1, onChange}: {label: string; name: string; value: number; min: number; max: number; by?: number; onChange: (value: number) => void}) {
    const {c} = useCare();
    return (
        <div role="group" aria-label={`${name}, ${label}`} className="text-center">
            <div className="flex items-center" dir="ltr">
                <button type="button" aria-label={c.less} disabled={value <= min} onClick={() => onChange(value - by)} className="button button-quiet button-icon text-lg disabled:bg-transparent! disabled:opacity-40">−</button>
                <output className="w-8 font-mono text-lg font-medium">{value}</output>
                <button type="button" aria-label={c.more} disabled={value >= max} onClick={() => onChange(value + by)} className="button button-quiet button-icon text-lg disabled:bg-transparent! disabled:opacity-40">+</button>
            </div>
            <p className="-mt-1 text-xs text-muted">{label}</p>
        </div>
    );
}
