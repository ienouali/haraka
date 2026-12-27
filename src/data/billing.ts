import {treatmentById} from './practice.ts';
import type {Db, Payment, Plan} from './seed.ts';

export const METHODS = ['cash', 'card', 'cheque', 'transfer'] as const;
export type Method = (typeof METHODS)[number];

export interface Account {price: number; done: number; paid: number; balance: number; left: number}
/** Finished sessions are owed; absences aren't. A positive balance is money paid in advance. Amounts are whole dirhams. */
export function accountOf(db: Db, plan: Plan): Account {
    const {price} = treatmentById.get(plan.treatmentId)!;
    const done = db.sessions.filter(({planId, status}) => planId === plan.id && status === 'done').length;
    const paid = sum(db.payments.filter(({planId}) => planId === plan.id));
    return {price, done, paid, balance: paid - done * price, left: Math.max(0, plan.total * price - paid)};
}
/** Cancelled payments stay in the books but don't count. */
export const sum = (payments: Payment[]) => payments.reduce((total, {amount, cancelled}) => total + (cancelled ? 0 : amount), 0);
export const receiptNumber = ({number, at}: Payment) => `${new Date(at).getFullYear()}-${String(number).padStart(4, '0')}`;

const UNITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
/** Amount in French words, as written on receipts. Up to 999 999. */
export function inWords(n: number): string {
    if (n < 20) return UNITS[n];
    if (n < 100) {
        const ten = Math.floor(n / 10), rest = n - (ten === 7 || ten === 9 ? ten - 1 : ten) * 10;
        if (n === 80) return 'quatre-vingts';
        if (!rest) return TENS[ten];
        return TENS[ten] + ((rest === 1 || rest === 11) && ten < 8 ? ' et ' : '-') + UNITS[rest];
    }
    if (n < 1000) {
        const hundreds = Math.floor(n / 100), rest = n % 100;
        return `${hundreds > 1 ? `${UNITS[hundreds]} ` : ''}cent${hundreds > 1 && !rest ? 's' : ''}${rest ? ` ${inWords(rest)}` : ''}`;
    }
    const thousands = Math.floor(n / 1000), rest = n % 1000;
    // "quatre-vingts" and "cents" lose their s before "mille".
    return `${thousands > 1 ? `${inWords(thousands).replace(/(vingt|cent)s$/, '$1')} ` : ''}mille${rest ? ` ${inWords(rest)}` : ''}`;
}

/** Semicolons and a BOM, so Excel opens it correctly in French. */
export function toCsv(rows: (string | number)[][]) {
    const cell = (value: string | number) => {
        // A name starting with = would run as a formula.
        const text = typeof value === 'string' && /^[=+\-@\t]/.test(value) ? `'${value}` : String(value);
        return /[;"\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };
    return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}
