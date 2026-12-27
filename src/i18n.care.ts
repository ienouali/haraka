import {useText} from './i18n';
import {CENTRAL, ZONES} from './data/rehab';

const fr = {
    today: 'Aujourd’hui', all: 'Mes patients', choose: 'Kinésithérapeute', none: 'Aucune séance ce jour-là.', waits: 'Vous attend', left: '{n} à venir', back: 'Tous les patients', pick: 'Choisissez un patient pour ouvrir son dossier.',
    session: 'Séance', assessment: 'Bilan', progress: 'Progrès', exercises: 'Exercices', file: 'Dossier', doctor: 'prescrit par {name}', next: 'Suivant : {name}, {time}',
    noSession: 'Pas de séance à noter aujourd’hui.', nextIs: 'Prochaine séance : {d}', missed: 'Ce patient était absent.', last: 'Dernière séance, {d}', firstTime: 'Première séance. Commencez par le bilan : zones douloureuses et objectif.', openAssessment: 'Ouvrir le bilan',
    before: 'Douleur en arrivant', after: 'Douleur en partant', painHint: '0 : aucune, 10 : insupportable', less: 'Diminuer', more: 'Augmenter', lastValue: 'Dernière fois {v}', goalValue: 'Objectif {v}', done: 'Ce que vous avez fait', note: 'Note', noteHint: 'Visible par les thérapeutes seulement.', finish: 'Terminer la séance', saveEdit: 'Enregistrer', needPain: 'Indiquez la douleur en arrivant et en partant.', draft: 'Brouillon enregistré',
    saved: '{name} : séance enregistrée', savedGoal: 'Objectif enregistré', savedProgram: 'Programme mis à jour',
    where: 'Zones douloureuses', whereText: 'Touchez une zone, puis indiquez l’intensité.', front: 'Face', rear: 'Dos', now: 'Maintenant', start: 'Premier jour', addZone: 'Ajouter une zone', noZone: 'Aucune zone douloureuse.', remove: 'Retirer', right: 'droite', leftSide: 'gauche', R: 'D', L: 'G', goal: 'Objectif du patient', goalHint: 'Dans ses mots, par exemple : jouer avec mes enfants.',
    pain: 'Douleur en fin de séance', painShort: 'Douleur', from: 'De {a} à {b}', goalLine: 'Objectif', notYet: 'La courbe apparaît après deux séances notées.', history: 'Séances notées', nth: 'Séance {n}', chartHelp: '{title}. {from}. Flèches gauche et droite pour lire chaque séance.',
    program: 'À faire à la maison', programText: 'Le patient retrouve ces exercices dans son suivi et coche ce qu’il a fait.', others: 'Autres exercices possibles', add: 'Ajouter', sets: 'Séries', times: 'fois', seconds: 'secondes', dose: '{s} × {a} {u}', week: 'Fait {n} jours sur les 7 derniers', noProgram: 'Aucun exercice pour l’instant.',
    yourProgress: 'Vos progrès', yourExercises: 'Vos exercices à la maison', stop: 'Arrêtez si la douleur devient vive et parlez-en à votre kiné.', doneToday: '{a} sur {b} faits aujourd’hui', measureNote: 'Mesuré par votre kiné à chaque séance.',
};
const ar: typeof fr = {
    today: 'اليوم', all: 'مرضاي', choose: 'المعالج', none: 'لا توجد حصص في هذا اليوم.', waits: 'في انتظارك', left: '{n} قادمة', back: 'كل المرضى', pick: 'اختر مريضا لفتح ملفه.',
    session: 'الحصة', assessment: 'التقييم', progress: 'التقدم', exercises: 'التمارين', file: 'الملف', doctor: 'وصفها {name}', next: 'التالي: {name}، {time}',
    noSession: 'لا توجد حصة لتدوينها اليوم.', nextIs: 'الحصة القادمة: {d}', missed: 'كان هذا المريض غائبا.', last: 'الحصة الأخيرة، {d}', firstTime: 'الحصة الأولى. ابدأ بالتقييم: مناطق الألم والهدف.', openAssessment: 'فتح التقييم',
    before: 'الألم عند الوصول', after: 'الألم عند المغادرة', painHint: '0: لا ألم، 10: لا يحتمل', less: 'إنقاص', more: 'زيادة', lastValue: 'آخر مرة \u2066{v}\u2069', goalValue: 'الهدف \u2066{v}\u2069', done: 'ما قمت به', note: 'ملاحظة', noteHint: 'يراها المعالجون فقط.', finish: 'إنهاء الحصة', saveEdit: 'حفظ', needPain: 'حدد الألم عند الوصول وعند المغادرة.', draft: 'تم حفظ المسودة',
    saved: '{name}: تم حفظ الحصة', savedGoal: 'تم حفظ الهدف', savedProgram: 'تم تحديث البرنامج',
    where: 'مناطق الألم', whereText: 'المس منطقة ثم حدد شدة الألم.', front: 'من الأمام', rear: 'من الخلف', now: 'الآن', start: 'اليوم الأول', addZone: 'إضافة منطقة', noZone: 'لا توجد مناطق مؤلمة.', remove: 'حذف', right: 'يمين', leftSide: 'يسار', R: 'يمين', L: 'يسار', goal: 'هدف المريض', goalHint: 'بكلماته، مثلا: اللعب مع أطفالي.',
    pain: 'الألم في نهاية الحصة', painShort: 'الألم', from: 'من \u2066{a}\u2069 إلى \u2066{b}\u2069', goalLine: 'الهدف', notYet: 'يظهر المنحنى بعد تدوين حصتين.', history: 'الحصص المدونة', nth: 'الحصة {n}', chartHelp: '{title}. {from}. استعمل السهمين لقراءة كل حصة.',
    program: 'تمارين المنزل', programText: 'يجد المريض هذه التمارين في متابعته ويؤشر على ما أنجزه.', others: 'تمارين أخرى ممكنة', add: 'إضافة', sets: 'المجموعات', times: 'مرات', seconds: 'ثانية', dose: '\u2066{s} × {a}\u2069 {u}', week: 'أنجزها {n} من آخر 7 أيام', noProgram: 'لا توجد تمارين حاليا.',
    yourProgress: 'تقدمك', yourExercises: 'تمارينك في المنزل', stop: 'توقف إذا أصبح الألم حادا وأخبر معالجك.', doneToday: 'أنجزت {a} من {b} اليوم', measureNote: 'يقيسه معالجك في كل حصة.',
};
export const useCare = () => {
    const text = useText(), c = text.lang === 'ar' ? ar : fr;
    const zoneName = (id: string) => {
        const [zone, side] = id.split('-');
        return text.pick(ZONES[zone]) + (CENTRAL.includes(zone) ? '' : ` (${side === 'r' ? c.right : c.leftSide})`);
    };
    return {...text, c, zoneName, free: (value: string | {fr: string; ar: string}) => (typeof value === 'string' ? value : text.pick(value))};
};
