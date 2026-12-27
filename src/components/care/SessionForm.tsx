import {useStorage} from '@storage-persist/react';
import {useState} from 'react';
import {saveNote} from '../../data/db';
import {TECHNIQUES, type TechniqueId} from '../../data/rehab';
import type {Session} from '../../data/rules';
import type {Note} from '../../data/seed';
import {fill} from '../../i18n';
import {useCare} from '../../i18n.care';
import {KneeFigure} from '../Goniometer';
import type {Say} from '../Toast';
import {measureOf, type File} from './file';
import PainScale from './PainScale';

interface Draft extends Omit<Note, 'before' | 'after' | 'id' | 'planId' | 'text'> {before: number | null; after: number | null; text: string}

export default function SessionForm({file, session, stamp, say, onSaved, onAssess}: {file: File; session: Session; stamp: number; say: Say; onSaved: () => void; onAssess: () => void}) {
    const {c, pick, short, free} = useCare();
    const measure = measureOf(file);
    // Half-written notes survive a reload or a switch to another patient.
    const [drafts, setDrafts] = useStorage<Record<string, Draft>>('haraka_drafts', {});
    const [tried, setTried] = useState(false);
    const key = `${stamp} ${session.id}`;
    const saved = file.written.find((item) => item.session.id === session.id)?.note;
    const last = file.written.filter((item) => item.session.date < session.date).at(-1);
    const draft: Draft = drafts[key] ?? (saved ? {...saved, text: free(saved.text)} : {before: null, after: null, measure: last?.note.measure ?? measure.start, techniques: [], text: ''});
    const set = (values: Partial<Draft>) => setDrafts({...drafts, [key]: {...draft, ...values}});
    const show = (value: number) => `${value}${measure.unit}`;
    const clamp = (value: number) => Math.max(measure.min, Math.min(measure.max, value));

    const save = async () => {
        setTried(true);
        if (draft.before === null || draft.after === null) return;
        const undo = await saveNote({id: session.id, planId: file.plan.id, before: draft.before, after: draft.after, measure: draft.measure, techniques: draft.techniques, text: draft.text.trim()});
        if (!undo) return;
        const {[key]: _, ...others} = drafts;
        setDrafts(others);
        // Undoing gives the text back too, instead of an empty form.
        say(fill(c.saved, {name: file.patient.name}), async () => {
            const undone = await undo();
            if (undone && !saved) setDrafts({...others, [key]: draft});
            return undone;
        });
        onSaved();
    };

    return (
        <div>
            {last ? (
                <div className="rounded-xl bg-soft p-4 text-[.9375rem]">
                    <p className="font-medium">{fill(c.last, {d: short(last.session.date)})}</p>
                    <p className="text-muted">{c.painShort} <span dir="ltr" className="whitespace-nowrap font-mono text-ink">{last.note.after}/10</span>{' · '}{pick(measure.label)} <span dir="ltr" className="whitespace-nowrap font-mono text-ink">{show(last.note.measure)}</span></p>
                    {last.note.text && <p className="mt-1.5" dir="auto">{free(last.note.text)}</p>}
                </div>
            ) : <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-soft p-4"><p className="max-w-[46ch]">{c.firstTime}</p><button type="button" className="button button-line" onClick={onAssess}>{c.openAssessment}</button></div>}

            <div className="mt-7 grid gap-x-10 gap-y-7 xl:grid-cols-2">
                <PainScale label={c.before} hint={c.painHint} value={draft.before} onChange={(before) => set({before})}/>
                <PainScale label={c.after} hint={c.painHint} value={draft.after} onChange={(after) => set({after})}/>
            </div>

            <section aria-labelledby="measure" className="mt-8 grid items-center gap-6 md:grid-cols-2">
                <div>
                    <h3 id="measure" className="font-medium">{pick(measure.label)}</h3>
                    <div className="mt-2 flex items-center gap-3">
                        <button type="button" aria-label={c.less} disabled={draft.measure <= measure.min} onClick={() => set({measure: clamp(draft.measure - measure.step)})} className="button button-line button-icon text-xl">−</button>
                        <output dir="ltr" className="min-w-[7.5rem] text-center font-mono text-5xl font-medium tracking-[-.05em]">{draft.measure}<span className={measure.unit === '°' ? '' : 'font-sans text-2xl tracking-normal'}>{measure.unit}</span></output>
                        <button type="button" aria-label={c.more} disabled={draft.measure >= measure.max} onClick={() => set({measure: clamp(draft.measure + measure.step)})} className="button button-line button-icon text-xl">+</button>
                    </div>
                    <input type="range" dir="ltr" aria-label={pick(measure.label)} aria-valuetext={show(draft.measure)} min={measure.min} max={measure.max} step={measure.step} value={draft.measure} onChange={(event) => set({measure: Number(event.target.value)})} className="slider mt-2"/>
                    <p className="flex justify-between text-sm text-muted"><span>{last && fill(c.lastValue, {v: show(last.note.measure)})}</span><span>{fill(c.goalValue, {v: show(measure.goal)})}</span></p>
                </div>
                {measure.joint === 'knee' && <div dir="ltr" className="mx-auto w-full max-w-sm"><KneeFigure angle={draft.measure} past={file.written.map(({note}) => note.measure).slice(-6)}/></div>}
            </section>

            <fieldset className="mt-8">
                <legend className="mb-2 font-medium">{c.done}</legend>
                <div className="flex flex-wrap gap-2">
                    {(Object.keys(TECHNIQUES) as TechniqueId[]).map((id) => {
                        const on = draft.techniques.includes(id);
                        return <label key={id} className="tile px-4 py-2 text-[.9375rem] font-medium"><input type="checkbox" checked={on} onChange={() => set({techniques: on ? draft.techniques.filter((item) => item !== id) : [...draft.techniques, id]})}/>{pick(TECHNIQUES[id])}</label>;
                    })}
                </div>
            </fieldset>

            <label htmlFor="note" className="mb-1.5 mt-8 block font-medium">{c.note}</label>
            <textarea id="note" rows={3} dir="auto" value={draft.text} onChange={(event) => set({text: event.target.value})} aria-describedby="note-help" className="input h-auto! resize-y py-2.5"/>
            <p id="note-help" className="mt-1 text-sm text-muted">{c.noteHint}{drafts[key] && <> <span className="text-green">{c.draft}</span></>}</p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
                <button type="button" className="button min-h-12 px-6" onClick={save}>{session.status === 'done' ? c.saveEdit : c.finish}</button>
                {tried && (draft.before === null || draft.after === null) && <p role="alert" className="font-medium text-red">{c.needPain}</p>}
            </div>
        </div>
    );
}
