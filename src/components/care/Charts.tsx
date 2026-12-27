import {useCare} from '../../i18n.care';
import {measureOf, series, type File} from './file';
import ProgressChart from './ProgressChart';

/** Pain and movement side by side: two scales, so two charts. */
export default function Charts({file}: {file: File}) {
    const {c, pick} = useCare(), measure = measureOf(file);
    if (file.written.length < 2) return <p className="text-muted">{c.notYet}</p>;
    return (
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            <ProgressChart title={c.pain} unit="/10" min={0} max={10} points={series(file, ({after}) => after)}/>
            <ProgressChart title={pick(measure.label)} unit={measure.unit} min={measure.min} max={measure.max} goal={measure.goal} points={series(file, (note) => note.measure)}/>
        </div>
    );
}
