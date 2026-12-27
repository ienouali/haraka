import type {Text, TreatmentId} from './practice.ts';

/** What the therapist measures at each session. Values, goals and exercises are examples, not medical advice. */
export interface Measure {label: Text; unit: string; min: number; max: number; step: number; start: number; goal: number; joint?: 'knee'}
export const MEASURES: Record<TreatmentId, Measure> = {
    back: {label: {fr: 'Distance doigts-sol', ar: 'المسافة بين الأصابع والأرض'}, unit: ' cm', min: 0, max: 50, step: 1, start: 32, goal: 5},
    neck: {label: {fr: 'Rotation de la tête', ar: 'دوران الرأس'}, unit: '°', min: 0, max: 90, step: 1, start: 38, goal: 75},
    shoulder: {label: {fr: 'Élévation du bras', ar: 'رفع الذراع'}, unit: '°', min: 0, max: 180, step: 5, start: 70, goal: 165},
    knee: {label: {fr: 'Flexion du genou', ar: 'ثني الركبة'}, unit: '°', min: 0, max: 150, step: 1, start: 60, goal: 130, joint: 'knee'},
    surgery: {label: {fr: 'Flexion du genou', ar: 'ثني الركبة'}, unit: '°', min: 0, max: 150, step: 1, start: 42, goal: 120, joint: 'knee'},
    sport: {label: {fr: 'Équilibre sur une jambe', ar: 'التوازن على ساق واحدة'}, unit: ' s', min: 0, max: 60, step: 1, start: 8, goal: 40},
};

export type TechniqueId = 'massage' | 'mobility' | 'strength' | 'stretch' | 'balance' | 'electro' | 'heat' | 'posture';
export const TECHNIQUES: Record<TechniqueId, Text> = {
    massage: {fr: 'Massage', ar: 'تدليك'}, mobility: {fr: 'Mobilisation', ar: 'تحريك المفاصل'}, strength: {fr: 'Renforcement', ar: 'تقوية'}, stretch: {fr: 'Étirements', ar: 'تمديد'},
    balance: {fr: 'Équilibre', ar: 'توازن'}, electro: {fr: 'Électrothérapie', ar: 'علاج كهربائي'}, heat: {fr: 'Chaleur', ar: 'حرارة'}, posture: {fr: 'Posture', ar: 'وضعية الجسم'},
};

export interface Exercise {id: string; name: Text; how: Text; sets: number; amount: number; unit: 'times' | 'seconds'; for: TreatmentId[]}
export const EXERCISES: Exercise[] = [
    {id: 'bridge', name: {fr: 'Le pont', ar: 'الجسر'}, how: {fr: 'Sur le dos, genoux pliés. Montez le bassin, tenez deux secondes, redescendez lentement.', ar: 'استلق على ظهرك واثن ركبتيك. ارفع الحوض، اثبت ثانيتين، ثم انزل ببطء.'}, sets: 3, amount: 10, unit: 'times', for: ['back', 'sport', 'surgery']},
    {id: 'cat', name: {fr: 'Dos rond, dos creux', ar: 'تقويس الظهر وبسطه'}, how: {fr: 'À quatre pattes, arrondissez le dos puis creusez-le, au rythme de votre respiration.', ar: 'على اليدين والركبتين، قوس ظهرك ثم ابسطه مع إيقاع التنفس.'}, sets: 2, amount: 10, unit: 'times', for: ['back', 'neck']},
    {id: 'knees', name: {fr: 'Genoux à la poitrine', ar: 'الركبتان نحو الصدر'}, how: {fr: 'Sur le dos, ramenez les deux genoux vers vous et relâchez les épaules.', ar: 'استلق على ظهرك، قرب ركبتيك من صدرك وأرخ كتفيك.'}, sets: 3, amount: 30, unit: 'seconds', for: ['back']},
    {id: 'chin', name: {fr: 'Double menton', ar: 'سحب الذقن'}, how: {fr: 'Assis bien droit, reculez le menton sans baisser la tête. Tenez cinq secondes.', ar: 'اجلس مستقيما واسحب ذقنك إلى الخلف دون خفض الرأس. اثبت خمس ثوان.'}, sets: 2, amount: 10, unit: 'times', for: ['neck']},
    {id: 'turn', name: {fr: 'Rotation douce', ar: 'دوران لطيف'}, how: {fr: 'Tournez la tête vers une épaule, jusqu’à la gêne et pas plus loin, puis de l’autre côté.', ar: 'أدر رأسك نحو كتف حتى تشعر بالانزعاج دون تجاوزه، ثم نحو الجهة الأخرى.'}, sets: 2, amount: 8, unit: 'times', for: ['neck']},
    {id: 'pendulum', name: {fr: 'Le pendule', ar: 'البندول'}, how: {fr: 'Penché en avant, une main sur une table, laissez l’autre bras se balancer en petits cercles.', ar: 'انحن إلى الأمام ويدك على طاولة، ودع الذراع الأخرى تتأرجح في دوائر صغيرة.'}, sets: 3, amount: 30, unit: 'seconds', for: ['shoulder']},
    {id: 'wall', name: {fr: 'La main au mur', ar: 'اليد على الحائط'}, how: {fr: 'Face au mur, faites monter vos doigts le plus haut possible sans hausser l’épaule.', ar: 'قف أمام الحائط واصعد بأصابعك إلى أعلى نقطة ممكنة دون رفع الكتف.'}, sets: 3, amount: 8, unit: 'times', for: ['shoulder', 'neck']},
    {id: 'band', name: {fr: 'Rotation avec élastique', ar: 'دوران بالشريط المطاطي'}, how: {fr: 'Coude collé au corps et plié, écartez la main vers l’extérieur, puis revenez lentement.', ar: 'ألصق المرفق المثني بجسمك، أبعد يدك إلى الخارج ثم عد ببطء.'}, sets: 3, amount: 12, unit: 'times', for: ['shoulder']},
    {id: 'cushion', name: {fr: 'Écraser le coussin', ar: 'الضغط على الوسادة'}, how: {fr: 'Jambe tendue, un coussin sous le genou. Appuyez dessus cinq secondes, relâchez.', ar: 'مد ساقك وضع وسادة تحت الركبة. اضغط عليها خمس ثوان ثم أرخ.'}, sets: 3, amount: 10, unit: 'times', for: ['knee', 'surgery']},
    {id: 'heel', name: {fr: 'Glisser le talon', ar: 'انزلاق الكعب'}, how: {fr: 'Assis ou allongé, faites glisser le talon vers la fesse, puis repoussez-le doucement.', ar: 'جالسا أو مستلقيا، اسحب كعبك نحو الورك ثم ادفعه بلطف.'}, sets: 3, amount: 12, unit: 'times', for: ['knee', 'surgery']},
    {id: 'squat', name: {fr: 'Mini-squat', ar: 'نصف قرفصاء'}, how: {fr: 'Dos au mur, pliez un peu les genoux, sans dépasser la pointe des pieds.', ar: 'أسند ظهرك إلى الحائط واثن ركبتيك قليلا دون تجاوز أصابع القدمين.'}, sets: 3, amount: 8, unit: 'times', for: ['knee', 'sport']},
    {id: 'balance', name: {fr: 'Sur une jambe', ar: 'على ساق واحدة'}, how: {fr: 'Près d’un mur, tenez sur une jambe, le genou légèrement plié. Changez de côté.', ar: 'بالقرب من الحائط، قف على ساق واحدة مع ثني خفيف للركبة. ثم غير الجهة.'}, sets: 3, amount: 20, unit: 'seconds', for: ['sport', 'knee', 'surgery']},
    {id: 'calf', name: {fr: 'Montées sur pointes', ar: 'الوقوف على أطراف القدمين'}, how: {fr: 'Montez sur la pointe des pieds, tenez une seconde, redescendez en trois.', ar: 'قف على أطراف قدميك، اثبت ثانية، ثم انزل في ثلاث ثوان.'}, sets: 3, amount: 15, unit: 'times', for: ['sport']},
];
export const exerciseById = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));

/** Body map. Paired zones end in -l or -r, for the patient's own left and right. */
export const ZONES: Record<string, Text> = {
    head: {fr: 'Tête', ar: 'الرأس'}, neck: {fr: 'Cou', ar: 'الرقبة'}, chest: {fr: 'Poitrine', ar: 'الصدر'}, belly: {fr: 'Ventre', ar: 'البطن'}, upperBack: {fr: 'Haut du dos', ar: 'أعلى الظهر'}, lowerBack: {fr: 'Bas du dos', ar: 'أسفل الظهر'},
    shoulder: {fr: 'Épaule', ar: 'الكتف'}, arm: {fr: 'Bras', ar: 'العضد'}, elbow: {fr: 'Coude', ar: 'المرفق'}, forearm: {fr: 'Avant-bras', ar: 'الساعد'}, hand: {fr: 'Main', ar: 'اليد'},
    hip: {fr: 'Hanche', ar: 'الورك'}, glute: {fr: 'Fesse', ar: 'الأرداف'}, thigh: {fr: 'Cuisse, devant', ar: 'الفخذ من الأمام'}, hamstring: {fr: 'Cuisse, derrière', ar: 'الفخذ من الخلف'}, knee: {fr: 'Genou', ar: 'الركبة'}, shin: {fr: 'Tibia', ar: 'الساق'}, calf: {fr: 'Mollet', ar: 'ربلة الساق'}, foot: {fr: 'Pied', ar: 'القدم'},
};
export const CENTRAL = ['head', 'neck', 'chest', 'belly', 'upperBack', 'lowerBack'];
export const ZONE_IDS = Object.keys(ZONES).flatMap((id) => (CENTRAL.includes(id) ? [id] : [`${id}-r`, `${id}-l`]));
/** Zone to pain, from 1 to 10. Zones without pain are left out. */
export type Zones = Record<string, number>;

export const SAMPLES: Record<TreatmentId, {goal: Text; pain: number; zones: Record<string, number>; techniques: TechniqueId[]; note: Text; exercises: string[]}> = {
    back: {goal: {fr: 'Rester assis au bureau une matinée sans douleur.', ar: 'الجلوس في المكتب طوال الصباح دون ألم.'}, pain: 7, zones: {lowerBack: 7, glute: 4, hamstring: 3}, techniques: ['massage', 'mobility', 'posture'], note: {fr: 'Moins raide le matin. Revoir la position assise.', ar: 'تصلب أقل في الصباح. يجب مراجعة وضعية الجلوس.'}, exercises: ['bridge', 'cat', 'knees']},
    neck: {goal: {fr: 'Tourner la tête en voiture sans gêne.', ar: 'إدارة الرأس أثناء القيادة دون انزعاج.'}, pain: 6, zones: {neck: 6, upperBack: 4, head: 3}, techniques: ['massage', 'heat', 'mobility'], note: {fr: 'Dort mieux. Trapèze encore tendu à droite.', ar: 'ينام بشكل أفضل. لا تزال العضلة مشدودة من اليمين.'}, exercises: ['chin', 'turn']},
    shoulder: {goal: {fr: 'Attraper un objet sur une étagère haute.', ar: 'أخذ شيء من رف عال.'}, pain: 7, zones: {shoulder: 7, arm: 4, neck: 2}, techniques: ['mobility', 'strength', 'electro'], note: {fr: 'Lève le bras plus haut, reste prudent la nuit.', ar: 'يرفع ذراعه أعلى، مع الحذر أثناء النوم.'}, exercises: ['pendulum', 'wall', 'band']},
    knee: {goal: {fr: 'Descendre les escaliers sans se tenir à la rampe.', ar: 'نزول الدرج دون الإمساك بالدرابزين.'}, pain: 7, zones: {knee: 7, thigh: 3, calf: 2}, techniques: ['mobility', 'strength', 'balance'], note: {fr: 'Bonne séance. Moins d’appréhension dans les escaliers.', ar: 'حصة جيدة. خوف أقل عند استعمال الدرج.'}, exercises: ['cushion', 'heel', 'squat']},
    surgery: {goal: {fr: 'Marcher trente minutes sans canne.', ar: 'المشي ثلاثين دقيقة دون عكاز.'}, pain: 8, zones: {knee: 8, thigh: 5, shin: 3}, techniques: ['mobility', 'electro', 'strength'], note: {fr: 'Cicatrice propre, genou moins gonflé.', ar: 'الجرح نظيف والركبة أقل تورما.'}, exercises: ['cushion', 'heel', 'bridge']},
    sport: {goal: {fr: 'Reprendre la course, cinq kilomètres.', ar: 'العودة إلى الجري لمسافة خمسة كيلومترات.'}, pain: 6, zones: {hamstring: 6, calf: 4, foot: 2}, techniques: ['strength', 'balance', 'stretch'], note: {fr: 'Appuis plus stables. Course légère possible bientôt.', ar: 'ثبات أفضل. يمكن الجري الخفيف قريبا.'}, exercises: ['squat', 'balance', 'calf']},
};
