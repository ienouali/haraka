import {createContext, useContext} from 'react';
import {toDate, type Slot} from './data/rules';
import type {Lang, Text} from './data/practice';

const fr = {
    demo: 'Démo', comma: ', ', home: 'Haraka, accueil', book: 'Prendre rendez-vous', mine: 'Mon suivi', nav: 'Navigation', currency: 'DH',
    care: 'Soins', series: 'Séries', team: 'Équipe', prices: 'Tarifs', questions: 'Questions',
    heroTitle: 'Retrouvez le mouvement, séance après séance.',
    heroText: 'Un cabinet de kinésithérapie où toute votre série se réserve en une fois, à l’heure qui vous arrange. Vous venez, vous progressez, vous le voyez.',
    seeCare: 'Voir les soins', rom: 'Flexion du genou', romNote: 'Exemple de progression sur dix séances. Chaque patient avance à son rythme.', sessionN: 'Séance {n}', slider: 'Numéro de séance',
    careTitle: 'Ce que nous soignons', careText: 'Choisissez la zone qui vous gêne. Le premier rendez-vous sert à comprendre d’où vient la douleur, pas seulement où elle se trouve.', bookThis: 'Réserver',
    seriesTitle: 'Dix séances, une seule réservation.', seriesText: 'Une rééducation marche quand elle est régulière. Vous choisissez vos jours et votre heure, Haraka place toute la série et évite les jours fériés. Un créneau est déjà pris ? Le plus proche vous est proposé.',
    seriesFoot: 'Calculé sur l’agenda réel de la démo, avec {name}.', perWeek: '{n} fois par semaine',
    teamTitle: 'Trois kinés, un même suivi', teamText: 'Vous gardez le même thérapeute du premier au dernier jour. Il connaît votre dossier, vous n’avez rien à répéter.', next: 'Prochain créneau', bookWith: 'Réserver avec {name}',
    pricesTitle: 'Des prix clairs', pricesText: 'Vous réglez au cabinet, séance par séance ou pour toute la série. Demandez à votre caisse ce qu’elle rembourse avant de commencer.', oneSession: 'Une séance de {m} minutes', hours: 'Horaires', week: 'Lundi à vendredi', saturday: 'Samedi', sunday: 'Dimanche', closed: 'Fermé', address: 'Adresse', addressValue: 'Quartier Gauthier, Casablanca (adresse fictive)',
    ctaTitle: 'Votre première séance peut être cette semaine.', footer: 'Haraka est un cabinet de démonstration : l’équipe, les patients et les prix sont fictifs. Les données restent dans votre navigateur.', reset: 'Réinitialiser la démo', resetDone: 'Démo réinitialisée', credit: 'Conçu et développé par ienouali.com',
    // booking
    stepOf: 'Étape {n} sur 4', step1: 'Qu’est-ce qui vous fait mal ?', step2: 'Votre ordonnance', step3: 'Votre rythme', step4: 'Vos coordonnées', continue: 'Continuer', back: 'Retour',
    hasRx: 'J’ai une ordonnance', hasRxText: 'Votre médecin a prescrit un nombre de séances.', noRx: 'Je n’en ai pas', noRxText: 'Commencez par un rendez-vous de bilan. Le kiné vous dira s’il faut consulter un médecin.',
    count: 'Nombre de séances', less: 'Une séance de moins', more: 'Une séance de plus', doctor: 'Médecin (facultatif)', bringRx: 'Apportez l’ordonnance à la première séance.',
    therapist: 'Kinésithérapeute', otherCare: '{name} ne prend pas en charge cette zone. Voici qui peut vous aider.', any: 'Le plus disponible', anyText: 'Celui dont l’agenda suit le mieux vos jours', days: 'Vos jours', daysHint: 'Choisissez jusqu’à trois jours par semaine.', dayFirst: 'Choisissez au moins un jour.', time: 'Votre heure', morning: 'Matin', afternoon: 'Après-midi', allFree: 'Tout libre', toMove: '{n} à décaler', noSlot: 'Fermé',
    yourSeries: 'Vos séances', seriesDates: 'Du {a} au {b}, avec {name}', moved: 'Décalée', movedNote: '{n} séances n’étaient pas libres à {t}. Nous avons pris l’heure la plus proche.', movedOne: 'Une séance n’était pas libre à {t}. Nous avons pris l’heure la plus proche.', changeIt: 'Modifier', change: 'Déplacer la séance',
    name: 'Nom complet', phone: 'Téléphone', phoneHint: 'Dix chiffres, par exemple 06 12 34 56 78', nameError: 'Indiquez votre nom.', phoneError: 'Indiquez un numéro marocain à 10 chiffres.', fake: 'C’est une démo : utilisez un nom et un numéro inventés. Rien n’est envoyé.',
    summary: 'Récapitulatif', sessions: 'Séances', assessment: 'Bilan', total: 'Total', payThere: 'À régler au cabinet', confirm: 'Confirmer la réservation', confirming: 'Réservation en cours', taken: 'Un créneau vient d’être pris. Nous avons mis vos séances à jour, vérifiez-les puis confirmez.',
    // follow-up
    booked: 'C’est réservé.', bookedText: 'Vos séances sont dans l’agenda du cabinet.', hello: 'Bonjour {name}', doneOf: 'séances faites sur {n}', nextOne: 'Prochaine séance', noNext: 'Aucune séance à venir.', move: 'Déplacer', cancel: 'Annuler', rebook: 'Replacer', addCalendar: 'Ajouter à mon agenda', all: 'Toutes les séances', yourCare: 'Vos séries de soins', loading: 'Chargement',
    cancelTitle: 'Annuler cette séance ?', cancelText: 'Le créneau sera rendu aux autres patients. Vous pourrez replacer la séance à une autre date.', keep: 'Garder la séance', tooLate: 'Moins de deux heures avant : appelez le cabinet.', pickDay: 'Jour', pickTime: 'Heure', noTimes: 'Aucun créneau libre ce jour-là.', earlier: 'Jours précédents', later: 'Jours suivants', save: 'Enregistrer', close: 'Fermer', failed: 'Ce créneau vient d’être pris. Choisissez-en un autre.',
    confirmed: 'Confirmée', arrived: 'Arrivé', done: 'Faite', absent: 'Absent', cancelled: 'Annulée', notFound: 'Cette page n’existe pas.', goHome: 'Retour à l’accueil',
};
export type Messages = typeof fr;
const ar: Messages = {
    demo: 'نموذج', comma: '، ', home: 'حركة، الرئيسية', book: 'احجز موعدا', mine: 'متابعتي', nav: 'التنقل', currency: 'درهم',
    care: 'العلاجات', series: 'السلسلة', team: 'الفريق', prices: 'الأسعار', questions: 'أسئلة',
    heroTitle: 'استعد حركتك، حصة بعد حصة.',
    heroText: 'عيادة ترويض طبي تحجز فيها سلسلة حصصك كاملة دفعة واحدة، في الوقت الذي يناسبك. تأتي، تتقدم، وترى الفرق.',
    seeCare: 'اطلع على العلاجات', rom: 'ثني الركبة', romNote: 'مثال على التقدم خلال عشر حصص. لكل مريض إيقاعه.', sessionN: 'الحصة {n}', slider: 'رقم الحصة',
    careTitle: 'ماذا نعالج', careText: 'اختر المنطقة التي تؤلمك. الموعد الأول يساعدنا على فهم مصدر الألم، وليس مكانه فقط.', bookThis: 'احجز',
    seriesTitle: 'عشر حصص بحجز واحد.', seriesText: 'ينجح الترويض عندما يكون منتظما. تختار أيامك وساعتك، فتوزع حركة السلسلة كلها وتتجنب أيام العطل. وإذا كان الموعد محجوزا نقترح عليك الأقرب إليه.',
    seriesFoot: 'محسوب على جدول النموذج الحقيقي، مع {name}.', perWeek: '{n} مرات في الأسبوع',
    teamTitle: 'ثلاثة معالجين ومتابعة واحدة', teamText: 'يرافقك المعالج نفسه من أول يوم إلى آخر يوم. يعرف ملفك، فلا تحتاج إلى إعادة شيء.', next: 'أقرب موعد', bookWith: 'احجز مع {name}',
    pricesTitle: 'أسعار واضحة', pricesText: 'تدفع في العيادة، حصة بحصة أو للسلسلة كاملة. اسأل صندوق التأمين عما يعوضه قبل أن تبدأ.', oneSession: 'حصة من {m} دقيقة', hours: 'أوقات العمل', week: 'من الاثنين إلى الجمعة', saturday: 'السبت', sunday: 'الأحد', closed: 'مغلق', address: 'العنوان', addressValue: 'حي غوتييه، الدار البيضاء (عنوان خيالي)',
    ctaTitle: 'قد تكون حصتك الأولى هذا الأسبوع.', footer: 'حركة عيادة تجريبية: الفريق والمرضى والأسعار خيالية. وتبقى البيانات في متصفحك.', reset: 'إعادة ضبط النموذج', resetDone: 'تمت إعادة الضبط', credit: 'تصميم وتطوير ienouali.com',
    stepOf: 'الخطوة {n} من 4', step1: 'ما الذي يؤلمك؟', step2: 'وصفتك الطبية', step3: 'إيقاعك', step4: 'معلوماتك', continue: 'متابعة', back: 'رجوع',
    hasRx: 'لدي وصفة طبية', hasRxText: 'وصف لك الطبيب عددا من الحصص.', noRx: 'ليست لدي وصفة', noRxText: 'ابدأ بموعد للتقييم. سيخبرك المعالج إن كان عليك استشارة طبيب.',
    count: 'عدد الحصص', less: 'إنقاص حصة', more: 'زيادة حصة', doctor: 'الطبيب (اختياري)', bringRx: 'أحضر الوصفة في الحصة الأولى.',
    therapist: 'المعالج', otherCare: '{name} لا يعالج هذه المنطقة. إليك من يمكنه مساعدتك.', any: 'الأكثر توفرا', anyText: 'من يناسب جدوله أيامك أكثر', days: 'أيامك', daysHint: 'اختر حتى ثلاثة أيام في الأسبوع.', dayFirst: 'اختر يوما واحدا على الأقل.', time: 'ساعتك', morning: 'صباحا', afternoon: 'بعد الظهر', allFree: 'كلها متاحة', toMove: '{n} للتعديل', noSlot: 'مغلق',
    yourSeries: 'حصصك', seriesDates: 'من {a} إلى {b}، مع {name}', moved: 'معدلة', movedNote: '{n} حصص لم تكن متاحة على الساعة {t}، فاخترنا أقرب وقت.', movedOne: 'حصة واحدة لم تكن متاحة على الساعة {t}، فاخترنا أقرب وقت.', changeIt: 'تعديل', change: 'تغيير موعد الحصة',
    name: 'الاسم الكامل', phone: 'الهاتف', phoneHint: 'عشرة أرقام، مثلا \u206606 12 34 56 78\u2069', nameError: 'أدخل اسمك.', phoneError: 'أدخل رقما مغربيا من 10 أرقام.', fake: 'هذا نموذج تجريبي: استعمل اسما ورقما خياليين. لا يتم إرسال أي شيء.',
    summary: 'الملخص', sessions: 'الحصص', assessment: 'تقييم', total: 'المجموع', payThere: 'الدفع في العيادة', confirm: 'تأكيد الحجز', confirming: 'جار الحجز', taken: 'حجز أحدهم موعدا للتو. حدثنا حصصك، راجعها ثم أكد الحجز.',
    booked: 'تم الحجز.', bookedText: 'حصصك الآن في جدول العيادة.', hello: 'مرحبا {name}', doneOf: 'حصص منجزة من {n}', nextOne: 'الحصة القادمة', noNext: 'لا توجد حصة قادمة.', move: 'تغيير الموعد', cancel: 'إلغاء', rebook: 'إعادة الحجز', addCalendar: 'أضف إلى تقويمي', all: 'كل الحصص', yourCare: 'سلاسل علاجك', loading: 'جار التحميل',
    cancelTitle: 'هل تريد إلغاء هذه الحصة؟', cancelText: 'سيصبح الموعد متاحا لمرضى آخرين. ويمكنك إعادة حجز الحصة في تاريخ آخر.', keep: 'الاحتفاظ بالحصة', tooLate: 'بقي أقل من ساعتين: اتصل بالعيادة.', pickDay: 'اليوم', pickTime: 'الساعة', noTimes: 'لا يوجد موعد متاح في هذا اليوم.', earlier: 'الأيام السابقة', later: 'الأيام التالية', save: 'حفظ', close: 'إغلاق', failed: 'حجز هذا الموعد للتو. اختر موعدا آخر.',
    confirmed: 'مؤكدة', arrived: 'وصل', done: 'منجزة', absent: 'غائب', cancelled: 'ملغاة', notFound: 'هذه الصفحة غير موجودة.', goHome: 'العودة إلى الرئيسية',
};

export const FAQ: {q: Text; a: Text}[] = [
    {q: {fr: 'Faut-il une ordonnance ?', ar: 'هل أحتاج إلى وصفة طبية؟'}, a: {fr: 'Pour une série de séances et pour un éventuel remboursement, oui. Sans ordonnance, réservez un bilan : le kiné vous oriente.', ar: 'نعم، من أجل سلسلة حصص ومن أجل التعويض إن وجد. وإذا لم تكن لديك وصفة فاحجز موعدا للتقييم وسيوجهك المعالج.'}},
    {q: {fr: 'Que dois-je apporter ?', ar: 'ماذا أحضر معي؟'}, a: {fr: 'L’ordonnance, vos radios ou IRM si vous en avez, et une tenue souple. Pour un genou, un short aide beaucoup.', ar: 'الوصفة الطبية، وصور الأشعة أو الرنين إن كانت لديك، وملابس مريحة. وفي حالة الركبة يساعد السروال القصير كثيرا.'}},
    {q: {fr: 'Et si je ne peux pas venir ?', ar: 'وإذا لم أستطع الحضور؟'}, a: {fr: 'Déplacez ou annulez la séance depuis votre suivi, jusqu’à deux heures avant. Le créneau est aussitôt rendu aux autres patients.', ar: 'غير موعد الحصة أو ألغها من صفحة المتابعة، حتى ساعتين قبلها. ويصبح الموعد متاحا لغيرك فورا.'}},
    {q: {fr: 'Est-ce que ça fait mal ?', ar: 'هل العلاج مؤلم؟'}, a: {fr: 'Certains exercices tirent un peu, c’est normal. Une douleur vive ne l’est pas : dites-le tout de suite, le kiné adapte la séance.', ar: 'بعض التمارين تسبب شدا خفيفا وهذا طبيعي. أما الألم الحاد فليس كذلك: أخبر المعالج فورا ليعدل الحصة.'}},
];

export const LangContext = createContext<Lang>('fr');
export const MESSAGES: Record<Lang, Messages> = {fr, ar};
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
export const phoneDigits = (phone: string) => phone.replace(/[\s.()-]/g, '').replace(/^(\+|00)212/, '0');

export function useText() {
    const lang = useContext(LangContext), t = MESSAGES[lang], locale = lang === 'ar' ? 'ar-MA' : 'fr-FR';
    const format = (options: Intl.DateTimeFormatOptions) => (date: string) => new Intl.DateTimeFormat(locale, options).format(toDate(date));
    return {
        t, lang,
        pick: (text: Text) => text[lang],
        price: (amount: number) => `${amount.toLocaleString('fr-FR')} ${t.currency}`,
        long: format({weekday: 'long', day: 'numeric', month: 'long'}),
        short: format({weekday: 'short', day: 'numeric', month: 'short'}),
        day: format({day: 'numeric', month: 'long'}),
        month: format({month: 'long', year: 'numeric'}),
        /** Today, tomorrow, in 3 days. */
        inDays: (days: number) => new Intl.RelativeTimeFormat(locale, {numeric: 'auto'}).format(days, 'day'),
        /** 1 is Monday. */
        weekday: (day: number, width: 'long' | 'short' | 'narrow' = 'long') => format({weekday: width})(`2024-01-0${day}`),
        slot: ({date, time}: Slot) => `${format({weekday: 'short', day: 'numeric', month: 'short'})(date)}${t.comma}${time}`,
    };
}
