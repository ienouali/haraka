export type Lang = 'fr' | 'ar';
export type Text = Record<Lang, string>;
export type TreatmentId = 'back' | 'neck' | 'shoulder' | 'knee' | 'surgery' | 'sport';
export type TherapistId = 'salma' | 'yassine' | 'hajar';

/** Price of one session in DH. The practice, its team and its prices are made up. */
export interface Treatment {id: TreatmentId; label: Text; detail: Text; price: number; glyph: {path: string; joints: [number, number][]}}
export const TREATMENTS: Treatment[] = [
    {id: 'back', label: {fr: 'Dos', ar: 'الظهر'}, detail: {fr: 'Lombalgie, sciatique, douleurs en position assise', ar: 'ألم أسفل الظهر، عرق النسا، ألم الجلوس'}, price: 200, glyph: {path: 'M22 5C15 14 30 21 26 30C24 36 20 39 23 44', joints: [[21, 8], [23.5, 18], [27, 27], [22, 38]]}},
    {id: 'neck', label: {fr: 'Nuque', ar: 'الرقبة'}, detail: {fr: 'Raideur, torticolis, maux de tête liés au cou', ar: 'تصلب، التواء الرقبة، صداع مصدره الرقبة'}, price: 200, glyph: {path: 'M8 42C10 33 18 32 21 29V22M40 42C38 33 30 32 27 29V22M24 4A9.500 9.500 0 1 0 24 23A9.500 9.500 0 1 0 24 4', joints: [[24, 30]]}},
    {id: 'shoulder', label: {fr: 'Épaule', ar: 'الكتف'}, detail: {fr: 'Tendinite, épaule gelée, bras difficile à lever', ar: 'التهاب الأوتار، تجمد الكتف، صعوبة رفع الذراع'}, price: 200, glyph: {path: 'M14 44V22L29 14L42 5', joints: [[14, 22], [29, 14]]}},
    {id: 'knee', label: {fr: 'Genou', ar: 'الركبة'}, detail: {fr: 'Arthrose, entorse, douleurs dans les escaliers', ar: 'خشونة، التواء، ألم عند صعود الدرج'}, price: 200, glyph: {path: 'M7 15L28 20L20 42H28', joints: [[28, 20]]}},
    {id: 'surgery', label: {fr: 'Après une opération', ar: 'بعد عملية جراحية'}, detail: {fr: 'Prothèse, ligament croisé, fracture', ar: 'مفصل صناعي، رباط صليبي، كسر'}, price: 250, glyph: {path: 'M6 34L42 14M15 23L20 32M22 19L27 28M29 15L34 24', joints: []}},
    {id: 'sport', label: {fr: 'Sport', ar: 'الرياضة'}, detail: {fr: 'Blessure musculaire, reprise de la course', ar: 'إصابة عضلية، العودة إلى الجري'}, price: 250, glyph: {path: 'M29 15L22 27L31 33L28 44M22 27L14 34L5 31M29 15L18 14L12 21M29 15L36 23L43 20', joints: [[31, 33], [14, 34], [32, 7]]}},
];
export const treatmentById = new Map(TREATMENTS.map((treatment) => [treatment.id, treatment]));

/** days: 1 is Monday, 6 is Saturday. */
export interface Therapist {id: TherapistId; name: Text; initials: string; focus: Text; days: number[]; room: number; treats: TreatmentId[]}
export const THERAPISTS: Therapist[] = [
    {id: 'salma', name: {fr: 'Salma', ar: 'سلمى'}, initials: 'S', focus: {fr: 'Dos, nuque et épaule. Elle travaille la posture autant que la douleur.', ar: 'الظهر والرقبة والكتف. تهتم بوضعية الجسم بقدر اهتمامها بالألم.'}, days: [1, 2, 3, 4, 5], room: 1, treats: ['back', 'neck', 'shoulder']},
    {id: 'yassine', name: {fr: 'Yassine', ar: 'ياسين'}, initials: 'Y', focus: {fr: 'Sport, genou et épaule. Il prépare la reprise pas à pas.', ar: 'الرياضة والركبة والكتف. يهيئ العودة إلى النشاط خطوة بخطوة.'}, days: [1, 2, 3, 4, 5, 6], room: 2, treats: ['sport', 'knee', 'shoulder']},
    {id: 'hajar', name: {fr: 'Hajar', ar: 'هاجر'}, initials: 'H', focus: {fr: 'Rééducation après une opération, genou et dos.', ar: 'إعادة التأهيل بعد العمليات، الركبة والظهر.'}, days: [1, 3, 4, 6], room: 3, treats: ['surgery', 'knee', 'back']},
];
export const therapistById = new Map(THERAPISTS.map((therapist) => [therapist.id, therapist]));
