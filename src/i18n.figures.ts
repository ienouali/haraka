import {useText} from './i18n';

const fr = {
    title: 'Chiffres', owner: 'Direction', prev: 'Mois précédent', next: 'Mois suivant', running: 'Mois en cours, chiffres jusqu’à aujourd’hui.', before: '{m} : {v}', none: 'Pas encore de données',
    income: 'Encaissé', done: 'Séances faites', absences: 'Absences', absencesNote: '{p} des séances', fill: 'Remplissage', fillNote: '{a} créneaux pris sur {b}',
    owed: 'Séances faites, pas encore réglées', see: 'Voir les paiements',
    byMonth: 'Encaissé par mois', byMonthNote: 'Choisissez un mois pour voir ses chiffres.', current: 'en cours', table: 'Voir le tableau', month: 'Mois', export: 'Exporter pour Excel',
    week: 'Quand le cabinet est plein', weekNote: 'Part des créneaux pris, en %, sur les quatre dernières semaines.', quiet: 'Le plus calme : {d}, {p} des créneaux pris. C’est là que vous pouvez accueillir de nouveaux patients.', morning: '{d} matin', afternoon: '{d} après-midi', hour: 'Heure', closed: 'Fermé',
    team: 'Par kiné', therapist: 'Kiné', pain: 'Douleur des patients', painNote: 'Douleur : moyenne à l’arrivée de la première séance, puis en partant de la dernière, pour les patients suivis en ce moment. Chacun soigne des problèmes différents, ces chiffres ne sont pas un classement.', painValue: 'De {a} à {b} sur 10', patients: '{n} patients',
};
const ar: typeof fr = {
    title: 'الأرقام', owner: 'الإدارة', prev: 'الشهر السابق', next: 'الشهر التالي', running: 'الشهر الحالي، الأرقام إلى غاية اليوم.', before: '{m}: {v}', none: 'لا توجد بيانات بعد',
    income: 'المبلغ المحصل', done: 'الحصص المنجزة', absences: 'الغيابات', absencesNote: '{p} من الحصص', fill: 'نسبة الامتلاء', fillNote: '{a} موعدا محجوزا من {b}',
    owed: 'حصص منجزة لم تدفع بعد', see: 'عرض المدفوعات',
    byMonth: 'المبلغ المحصل كل شهر', byMonthNote: 'اختر شهرا لعرض أرقامه.', current: 'جار', table: 'عرض الجدول', month: 'الشهر', export: 'تصدير إلى Excel',
    week: 'متى تمتلئ العيادة', weekNote: 'نسبة المواعيد المحجوزة (٪) خلال الأسابيع الأربعة الأخيرة.', quiet: 'الفترة الأهدأ: {d}، {p} من المواعيد محجوزة. هنا يمكنك استقبال مرضى جدد.', morning: '{d} صباحا', afternoon: '{d} بعد الظهر', hour: 'الساعة', closed: 'مغلق',
    team: 'حسب المعالج', therapist: 'المعالج', pain: 'ألم المرضى', painNote: 'الألم: المتوسط عند الوصول إلى أول حصة ثم عند مغادرة آخر حصة، للمرضى المتابعين حاليا. يعالج كل واحد حالات مختلفة، فهذه الأرقام ليست ترتيبا.', painValue: 'من {a} إلى {b} على 10', patients: 'المرضى: {n}',
};
export const useFigures = () => {
    const text = useText(), locale = text.lang === 'ar' ? 'ar-MA' : 'fr-FR';
    const name = (options: Intl.DateTimeFormatOptions) => (month: string) => new Intl.DateTimeFormat(locale, options).format(new Date(`${month}-01T12:00`));
    return {
        ...text, f: text.lang === 'ar' ? ar : fr,
        monthName: name({month: 'long'}), monthShort: name({month: 'short'}), monthYear: name({month: 'long', year: 'numeric'}),
        percent: (value: number | null) => (value === null ? '–' : `\u2066${Math.round(value * 100)}\u00a0%\u2069`),
    };
};
