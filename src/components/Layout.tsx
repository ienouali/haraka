import {useState, type ReactNode} from 'react';
import {resetDb} from '../data/db';
import type {Lang} from '../data/practice';
import {useDesk} from '../i18n.agenda';
import {useFigures} from '../i18n.figures';
import {useMoney} from '../i18n.money';
import {linkTo, useRoute} from '../router';
import {Mark} from './ui';

export const SECTIONS = ['care', 'series', 'team', 'prices', 'questions'] as const;

export default function Layout({onLang, booking, role, children}: {onLang: (lang: Lang) => void; booking: boolean; role: 'patient' | 'desk' | 'physio' | 'owner'; children: ReactNode}) {
    const {t, lang, d} = useDesk(), desk = role !== 'patient';
    const {m} = useMoney(), {f} = useFigures(), route = useRoute();
    const [reset, setReset] = useState(false);
    return (
        <>
            <nav aria-label={d.you} className="flex min-h-11 flex-wrap items-center justify-center gap-x-1 border-b border-line bg-soft px-3 text-sm">
                <span className="me-2 text-muted max-sm:sr-only">{d.you}</span>
                {([['', 'patient'], ['agenda', 'desk'], ['seances', 'physio'], ['direction', 'owner']] as const).map(([path, id]) => {
                    const here = role === id;
                    return <a key={path} {...linkTo(path)} aria-current={here || undefined} className="grid min-h-11 place-items-center px-0.5 text-muted sm:px-1.5 aria-[current]:text-ink"><span className={`rounded-full px-2.5 py-1 font-medium sm:px-3 ${here ? 'bg-card shadow-[0_0_0_1px_rgb(26_26_26/.08),0_1px_2px_rgb(26_26_26/.08)]' : 'hover:text-ink'}`}>{id === 'owner' ? f.owner : d[id]}</span></a>;
                })}
            </nav>
            <header className="sticky top-0 z-30 border-b border-line bg-page/75 backdrop-blur-md">
                <div className={`mx-auto flex h-16 items-center gap-2 sm:gap-4 ${desk ? 'max-w-[100rem] px-3 sm:px-5' : 'max-w-[72rem] px-4'}`}>
                    <a {...linkTo('')} aria-label={t.home} className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"><Mark/><span lang="fr" className={role === 'desk' ? 'max-sm:sr-only' : ''}>Haraka</span></a>
                    {role === 'desk' && <nav aria-label={d.desk} className="flex items-center gap-1"><span aria-hidden="true" className="me-1 text-xl font-light text-[#c9c8c4]">/</span>{([['agenda', d.agenda], ['caisse', m.payments]] as const).map(([path, name]) => <a key={path} {...linkTo(path)} aria-current={route === path ? 'page' : undefined} className="grid min-h-11 place-items-center rounded-md px-2.5 font-medium text-muted transition-colors hover:text-ink aria-[current]:text-ink">{name}</a>)}</nav>}
                    {(role === 'physio' || role === 'owner') && <p className="flex items-center gap-3 font-medium"><span aria-hidden="true" className="text-xl font-light text-[#c9c8c4]">/</span>{role === 'owner' ? f.title : d.sessions}</p>}
                    {!booking && !desk && <nav aria-label={t.nav} className="flex gap-1 text-[.9375rem] max-lg:hidden">{SECTIONS.map((id) => <a key={id} {...linkTo(`#${id}`)} className="rounded-md px-3 py-2 text-muted transition-colors hover:text-ink">{t[id]}</a>)}</nav>}
                    <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
                        <button type="button" lang={lang === 'fr' ? 'ar' : 'fr'} aria-label={lang === 'fr' ? 'العربية' : 'Français'} onClick={() => onLang(lang === 'fr' ? 'ar' : 'fr')} className="button button-quiet button-icon">{lang === 'fr' ? 'ع' : 'FR'}</button>
                        {!desk && <a {...linkTo('suivi')} className="button button-line">{t.mine}</a>}
                        {!booking && !desk && <a {...linkTo('rendez-vous')} className="button max-sm:hidden">{t.book}</a>}
                    </div>
                </div>
            </header>
            {children}
            <footer className="border-t border-line">
                <div className="mx-auto flex max-w-[72rem] flex-wrap items-start justify-between gap-x-12 gap-y-4 px-4 py-10 text-[.9375rem]">
                    <p className="max-w-[58ch] text-muted">{t.footer}</p>
                    <div className="flex flex-wrap items-center gap-x-6">
                        <button type="button" onClick={() => resetDb().then(() => setReset(true))} className="min-h-11 underline underline-offset-4"><span aria-live="polite">{reset ? t.resetDone : t.reset}</span></button>
                        <a href="https://www.ienouali.com/fr/business" className="flex min-h-11 items-center underline underline-offset-4">{t.credit}</a>
                    </div>
                </div>
            </footer>
        </>
    );
}
