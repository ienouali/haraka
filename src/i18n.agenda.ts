import {useText} from './i18n';

const fr = {
    you: 'Démo, vous êtes', patient: 'Patient', desk: 'Accueil', agenda: 'Agenda', physio: 'Kiné', sessions: 'Séances',
    today: 'Aujourd’hui', prevDay: 'Jour précédent', nextDay: 'Jour suivant', prevWeek: 'Semaine précédente', nextWeek: 'Semaine suivante', view: 'Affichage', day: 'Jour', week: 'Semaine', add: 'Nouvelle séance', search: 'Rechercher un patient',
    closedNow: 'Le cabinet est fermé à cette heure. La démo affiche la prochaine journée de travail.', closedDay: 'Cabinet fermé ce jour-là', goTo: 'Voir {d}', room: 'Salle {n}', off: 'Ne travaille pas ce jour', lunch: 'Pause', filled: '{a} sur {b}', sessionsCount: '{n} séances', newAt: 'Nouvelle séance', placeAt: 'Placer ici',
    toMark: 'À pointer', nOf: '{a} sur {b}', nOfLong: 'Séance {a} sur {b}',
    summary: 'La journée', planned: 'Prévues', here: 'Arrivés', missing: 'Absents', free: 'Libres',
    waiting: 'Liste d’attente', waitingText: 'Ces patients prennent le premier créneau qui se libère.', nobody: 'Personne n’attend de créneau.', place: 'Placer', part_morning: 'plutôt le matin', part_afternoon: 'plutôt l’après-midi', part_any: 'à toute heure',
    placing: 'Choisissez un créneau pour {name}', placingHint: 'Les créneaux possibles sont en bleu.', stop: 'Annuler',
    markArrived: 'Arrivé', markDone: 'Séance terminée', markAbsent: 'Absent', fix: 'Corriger', move: 'Déplacer', cancel: 'Annuler la séance', doctor: 'Médecin', when: 'Quand', withWho: 'Avec', phone: 'Téléphone', others: 'Autres séances de la série', close: 'Fermer', earlyMark: 'Vous pourrez pointer l’arrivée le jour même.',
    who: 'Patient', whoHint: 'Tapez un nom ou un numéro', isNew: 'Nouveau patient', name: 'Nom complet', care: 'Soin', known: 'Changer', suggested: 'Sur liste d’attente pour ce créneau', joins: 'S’ajoute à sa série. Séances encore à placer : {n}.', alone: 'Séance seule, hors série.', confirmAdd: 'Ajouter la séance', chooseSlot: 'Choisir un créneau', cantTreat: '{name} ne soigne pas cette zone.', notHere: 'Impossible à cette heure pour ce patient.', nameError: 'Indiquez un nom.', phoneError: 'Indiquez un numéro marocain à 10 chiffres.', careError: 'Choisissez un soin.',
    noResult: 'Aucun patient trouvé.', nextIs: 'Prochaine séance {d}', noNext: 'Aucune séance à venir',
    didMove: '{name} : séance déplacée au {d}', didAdd: '{name} : séance ajoutée le {d}', didCancel: '{name} : séance annulée', didArrived: '{name} : arrivée notée', didDone: '{name} : séance terminée', didAbsent: '{name} : absence notée', didFix: '{name} : pointage corrigé', undo: 'Rétablir', undone: 'C’est rétabli.', taken: 'Ce créneau vient d’être pris.', cantUndo: 'Impossible de rétablir : le créneau a été repris.',
};
const ar: typeof fr = {
    you: 'نموذج، أنت', patient: 'مريض', desk: 'الاستقبال', agenda: 'الجدول', physio: 'المعالج', sessions: 'الحصص',
    today: 'اليوم', prevDay: 'اليوم السابق', nextDay: 'اليوم التالي', prevWeek: 'الأسبوع السابق', nextWeek: 'الأسبوع التالي', view: 'العرض', day: 'يوم', week: 'أسبوع', add: 'حصة جديدة', search: 'ابحث عن مريض',
    closedNow: 'العيادة مغلقة في هذا الوقت. يعرض النموذج يوم العمل القادم.', closedDay: 'العيادة مغلقة في هذا اليوم', goTo: 'عرض {d}', room: 'القاعة {n}', off: 'لا يعمل في هذا اليوم', lunch: 'استراحة', filled: '{a} من {b}', sessionsCount: '{n} حصص', newAt: 'حصة جديدة', placeAt: 'ضعها هنا',
    toMark: 'في انتظار التسجيل', nOf: '{a} من {b}', nOfLong: 'الحصة {a} من {b}',
    summary: 'اليوم', planned: 'مبرمجة', here: 'وصلوا', missing: 'غائبون', free: 'متاحة',
    waiting: 'لائحة الانتظار', waitingText: 'يأخذ هؤلاء المرضى أول موعد يصبح متاحا.', nobody: 'لا أحد في الانتظار.', place: 'تحديد موعد', part_morning: 'يفضل الصباح', part_afternoon: 'يفضل بعد الظهر', part_any: 'في أي وقت',
    placing: 'اختر موعدا لـ {name}', placingHint: 'المواعيد الممكنة باللون الأزرق.', stop: 'إلغاء',
    markArrived: 'وصل', markDone: 'انتهت الحصة', markAbsent: 'غائب', fix: 'تصحيح', move: 'تغيير الموعد', cancel: 'إلغاء الحصة', doctor: 'الطبيب', when: 'الموعد', withWho: 'مع', phone: 'الهاتف', others: 'باقي حصص السلسلة', close: 'إغلاق', earlyMark: 'يمكن تسجيل الوصول في يوم الحصة.',
    who: 'المريض', whoHint: 'اكتب اسما أو رقما', isNew: 'مريض جديد', name: 'الاسم الكامل', care: 'العلاج', known: 'تغيير', suggested: 'في لائحة الانتظار لهذا الموعد', joins: 'تضاف إلى سلسلته: بقيت {n} للبرمجة.', alone: 'حصة واحدة خارج السلسلة.', confirmAdd: 'إضافة الحصة', chooseSlot: 'اختيار الموعد', cantTreat: '{name} لا يعالج هذه المنطقة.', notHere: 'غير ممكن في هذا الوقت لهذا المريض.', nameError: 'أدخل الاسم.', phoneError: 'أدخل رقما مغربيا من 10 أرقام.', careError: 'اختر العلاج.',
    noResult: 'لم يتم العثور على أي مريض.', nextIs: 'الحصة القادمة {d}', noNext: 'لا توجد حصة قادمة',
    didMove: '{name}: نقلت الحصة إلى {d}', didAdd: '{name}: أضيفت الحصة يوم {d}', didCancel: '{name}: ألغيت الحصة', didArrived: '{name}: تم تسجيل الوصول', didDone: '{name}: انتهت الحصة', didAbsent: '{name}: تم تسجيل الغياب', didFix: '{name}: تم التصحيح', undo: 'تراجع', undone: 'تم التراجع.', taken: 'حجز هذا الموعد للتو.', cantUndo: 'تعذر التراجع: حجز الموعد من جديد.',
};
export const useDesk = () => {
    const text = useText();
    return {...text, d: text.lang === 'ar' ? ar : fr};
};
