import type {Account} from './data/billing';
import {fill, useText} from './i18n';

const fr = {
    payments: 'Paiements', received: 'Encaissé', none: 'Aucun paiement ce jour-là.', count: 'Reçus : {n}', exportDay: 'Exporter pour Excel', prev: 'Jour précédent', next: 'Jour suivant', today: 'Aujourd’hui',
    owed: 'À encaisser', owedText: 'Séances faites et pas encore réglées.', nobody: 'Tout le monde est à jour.', find: 'Encaisser un autre patient', findHint: 'Nom ou téléphone', noResult: 'Aucun patient trouvé.', unpaid: '{n} séances à régler', unpaidOne: '1 séance à régler',
    cash: 'Espèces', card: 'Carte', cheque: 'Chèque', transfer: 'Virement', method: 'Mode de paiement',
    owes: 'Doit {a}', settled: 'À jour', advance: 'Avance de {a}', take: 'Encaisser', open: 'Voir les paiements',
    sessionsDone: 'Séances faites', paid: 'Déjà payé', leftSeries: 'Reste pour toute la série', full: 'La série est entièrement payée.',
    amount: 'Montant', due: 'Ce qui est dû', one: 'Une séance', all: 'Toute la série', confirm: 'Encaisser {a}', badAmount: 'Indiquez un montant en dirhams, sans centimes.', tooMuch: 'C’est plus que le reste à payer : {a}.',
    history: 'Paiements reçus', cancel: 'Annuler', cancelled: 'Annulé', sure: 'Annuler ce paiement ?', sureText: 'Le reçu reste dans la liste, marqué annulé.', keep: 'Garder', yes: 'Oui, annuler',
    receipt: 'Reçu', receiptNo: 'Reçu {n}', saved: 'Paiement enregistré.', print: 'Imprimer', receiptOf: 'Voir le reçu {n}',
    yours: 'Vos paiements', yoursText: 'Vous réglez au cabinet, séance par séance ou pour toute la série.', toPay: 'À régler à votre prochaine visite', nothing: 'Vous n’avez rien à régler.', ahead: 'Payé d’avance', noPayment: 'Aucun paiement pour l’instant.',
    csv: ['Date', 'Heure', 'Reçu', 'Patient', 'Soin', 'Mode', 'Montant (DH)', 'État'], valid: 'Valide',
};
const ar: typeof fr = {
    payments: 'المدفوعات', received: 'المبلغ المحصل', none: 'لا توجد مدفوعات في هذا اليوم.', count: 'الوصولات: {n}', exportDay: 'تصدير إلى Excel', prev: 'اليوم السابق', next: 'اليوم التالي', today: 'اليوم',
    owed: 'مبالغ للتحصيل', owedText: 'حصص منجزة لم تدفع بعد.', nobody: 'لا توجد مبالغ متأخرة.', find: 'تحصيل من مريض آخر', findHint: 'الاسم أو الهاتف', noResult: 'لم يتم العثور على أي مريض.', unpaid: 'حصص للدفع: {n}', unpaidOne: 'حصة واحدة للدفع',
    cash: 'نقدا', card: 'بطاقة', cheque: 'شيك', transfer: 'تحويل', method: 'طريقة الدفع',
    owes: 'عليه {a}', settled: 'مدفوع', advance: 'دفعة مسبقة {a}', take: 'تحصيل', open: 'عرض المدفوعات',
    sessionsDone: 'الحصص المنجزة', paid: 'المدفوع', leftSeries: 'الباقي للسلسلة كاملة', full: 'السلسلة مدفوعة بالكامل.',
    amount: 'المبلغ', due: 'المبلغ المستحق', one: 'حصة واحدة', all: 'السلسلة كاملة', confirm: 'تحصيل {a}', badAmount: 'أدخل مبلغا بالدرهم دون سنتيمات.', tooMuch: 'المبلغ أكبر من الباقي: {a}.',
    history: 'المدفوعات المستلمة', cancel: 'إلغاء', cancelled: 'ملغى', sure: 'هل تريد إلغاء هذا الدفع؟', sureText: 'يبقى الوصل في اللائحة مع علامة ملغى.', keep: 'الاحتفاظ به', yes: 'نعم، إلغاء',
    receipt: 'الوصل', receiptNo: 'الوصل {n}', saved: 'تم تسجيل الدفع.', print: 'طباعة', receiptOf: 'عرض الوصل {n}',
    yours: 'مدفوعاتك', yoursText: 'تدفع في العيادة، حصة بحصة أو للسلسلة كاملة.', toPay: 'للدفع في زيارتك القادمة', nothing: 'لا يوجد أي مبلغ للدفع.', ahead: 'مدفوع مسبقا', noPayment: 'لا توجد مدفوعات حاليا.',
    csv: ['التاريخ', 'الساعة', 'الوصل', 'المريض', 'العلاج', 'الطريقة', 'المبلغ (درهم)', 'الحالة'], valid: 'صالح',
};
export const useMoney = () => {
    const text = useText(), m = text.lang === 'ar' ? ar : fr;
    const state = ({balance}: Account) => (balance < 0 ? fill(m.owes, {a: text.price(-balance)}) : balance ? fill(m.advance, {a: text.price(balance)}) : m.settled);
    const unpaid = ({balance, price}: Account) => {
        const n = Math.ceil(-balance / price);
        return n === 1 ? m.unpaidOne : fill(m.unpaid, {n});
    };
    return {...text, m, state, unpaid};
};
