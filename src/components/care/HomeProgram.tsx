import {startTransition, useOptimistic} from 'react';
import {tickExercise} from '../../data/db';
import {exerciseById} from '../../data/rehab';
import {toIso} from '../../data/rules';
import type {Db} from '../../data/seed';
import {fill} from '../../i18n';
import {useCare} from '../../i18n.care';

const NONE: string[] = [];

/** The patient's side of the exercises: what to do today, ticked as they go. */
export default function HomeProgram({db, planId}: {db: Db; planId: string}) {
    const {c, pick} = useCare();
    const program = db.programs.find(({id}) => id === planId)?.exercises ?? [], today = toIso(new Date());
    const [done, setDone] = useOptimistic(db.logs.find(({id}) => id === `${planId} ${today}`)?.done ?? NONE);
    const tick = (id: string) => startTransition(async () => {
        setDone(done.includes(id) ? done.filter((item) => item !== id) : [...done, id]);
        await tickExercise(planId, today, id);
    });
    if (!program.length) return null;
    return (
        <section aria-labelledby="home" className="row">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 p-5 pb-4 pt-10 md:px-8"><h2 id="home" className="title text-2xl">{c.yourExercises}</h2><p role="status" className="text-muted">{fill(c.doneToday, {a: program.filter(({id}) => done.includes(id)).length, b: program.length})}</p></div>
            <ul className="cells border-y border-line md:grid-cols-3">
                {program.map(({id, sets, amount}) => {
                    const exercise = exerciseById.get(id)!, on = done.includes(id);
                    return (
                        <li key={id}>
                            <label className="relative flex h-full gap-4 p-5 transition-colors hover:bg-card md:p-8">
                                <input type="checkbox" checked={on} onChange={() => tick(id)} className="peer absolute inset-0 cursor-pointer opacity-0"/>
                                <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-card shadow-[inset_0_0_0_1.5px_var(--color-edge)] transition-colors peer-checked:bg-green peer-checked:shadow-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue"><svg viewBox="0 0 16 16" className={`size-4 transition-opacity ${on ? '' : 'opacity-0'}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3.500 8.500 3 3 6-7"/></svg></span>
                                <span><span className="block font-semibold">{pick(exercise.name)}</span><span className="block font-medium">{fill(c.dose, {s: sets, a: amount, u: c[exercise.unit]})}</span><span className="mt-1.5 block text-[.9375rem] text-muted">{pick(exercise.how)}</span></span>
                            </label>
                        </li>
                    );
                })}
                {/* completes the last row */}
                {Array.from({length: (3 - (program.length % 3)) % 3}, (_, i) => <li key={i} aria-hidden="true" className="max-md:hidden"/>)}
            </ul>
            <p className="p-5 text-sm text-muted md:px-8">{c.stop}</p>
        </section>
    );
}
