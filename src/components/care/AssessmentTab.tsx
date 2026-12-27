import {startTransition, useOptimistic, useState} from 'react';
import {saveAssessment} from '../../data/db';
import {ZONE_IDS, type Zones} from '../../data/rehab';
import type {Assessment} from '../../data/seed';
import {useCare} from '../../i18n.care';
import {useMedia} from '../agenda/model';
import type {Say} from '../Toast';
import {Segmented} from '../ui';
import BodyMap, {PAIN} from './BodyMap';
import PainScale from './PainScale';

export default function AssessmentTab({planId, assessment, say}: {planId: string; assessment?: Assessment; say: Say}) {
    const {c, zoneName, free} = useCare();
    const both = useMedia('(min-width: 40rem)');
    const [moment, setMoment] = useState<'now' | 'start'>('now');
    const [selected, setSelected] = useState<string | null>(null);
    // Shown at once, while the browser saves.
    const [current, setCurrent] = useOptimistic<Zones>(assessment?.now ?? {});
    const now = moment === 'now', zones: Zones = now ? current : assessment?.start ?? {};
    // Head to toe, so rows don't move while someone rates them.
    const painful = ZONE_IDS.filter((zone) => zones[zone]).map((zone) => [zone, zones[zone]] as const);
    // Phones show one side at a time, starting where it hurts most.
    const [side, setSide] = useState<'front' | 'rear'>(() => (/Back|glute|hamstring|calf/.test([...painful].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '') ? 'rear' : 'front'));
    const goal = assessment ? free(assessment.goal) : '';

    const set = (zone: string, pain: number) => {
        const {[zone]: _, ...others} = zones;
        const next = pain ? {...others, [zone]: pain} : others;
        startTransition(async () => {
            setCurrent(next);
            await saveAssessment(planId, {now: next});
        });
    };
    const choose = (zone: string) => {
        setSelected(zone);
        if (!zones[zone]) set(zone, 5);
    };

    return (
        <div className="grid gap-8 lg:grid-cols-2">
            <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Segmented label={c.assessment} value={moment} onChange={(value) => { setMoment(value); setSelected(null); }} options={[['start', c.start], ['now', c.now]]}/>
                    {!both && <Segmented label={c.where} value={side} onChange={setSide} options={[['front', c.front], ['rear', c.rear]]}/>}
                </div>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {(both ? (['front', 'rear'] as const) : [side]).map((view) => <BodyMap key={view} side={view} zones={zones} selected={selected} onPick={now ? choose : undefined}/>)}
                </div>
                <div aria-hidden="true" dir="ltr" className="mx-auto mt-5 flex max-w-60 items-center gap-2 font-mono text-xs text-muted">0<span className="flex flex-1 overflow-hidden rounded-full">{PAIN.map((color) => <span key={color} className="h-2 flex-1" style={{background: color}}/>)}</span>10</div>
            </div>
            <div>
                <h3 className="text-lg font-semibold">{c.where}</h3>
                {now && <p className="text-muted">{c.whereText}</p>}
                {painful.length ? (
                    <ul className="mt-3 border-t border-line">
                        {painful.map(([zone, pain]) => (
                            <li key={zone} className="border-b border-line">
                                <button type="button" disabled={!now} aria-expanded={now ? selected === zone : undefined} onClick={() => setSelected(selected === zone ? null : zone)} className="flex min-h-13 w-full items-center gap-3 text-start">
                                    <span aria-hidden="true" className="size-4 rounded-full" style={{background: PAIN[pain]}}/><span className="flex-1 font-medium">{zoneName(zone)}</span><span dir="ltr" className="font-mono">{pain}/10</span>
                                </button>
                                {now && selected === zone && <div className="pb-4"><PainScale label={zoneName(zone)} value={pain} onChange={(value) => { set(zone, value); if (!value) setSelected(null); }}/><button type="button" className="button button-quiet -ms-3 mt-2 text-red" onClick={() => { set(zone, 0); setSelected(null); }}>{c.remove}</button></div>}
                            </li>
                        ))}
                    </ul>
                ) : <p className="mt-3 text-muted">{c.noZone}</p>}
                {now && (
                    <select value="" aria-label={c.addZone} onChange={(event) => choose(event.target.value)} className="button button-line mt-4 max-w-full">
                        <option value="" disabled>{c.addZone}</option>
                        {ZONE_IDS.filter((zone) => !zones[zone]).map((zone) => <option key={zone} value={zone}>{zoneName(zone)}</option>)}
                    </select>
                )}
                <label htmlFor="goal" className="mb-1.5 mt-8 block font-medium">{c.goal}</label>
                <textarea
                    key={planId + goal} id="goal" rows={2} dir="auto" defaultValue={goal} aria-describedby="goal-help" className="input h-auto! resize-y py-2.5"
                    onBlur={async (event) => { const value = event.target.value.trim(); if (value !== goal) { const undo = await saveAssessment(planId, {goal: value}); if (undo) say(c.savedGoal, undo); } }}
                />
                <p id="goal-help" className="mt-1 text-sm text-muted">{c.goalHint}</p>
            </div>
        </div>
    );
}
