import {useStorage} from '@storage-persist/react';
import {useEffect} from 'react';
import Layout from './components/Layout';
import {openDb} from './data/db';
import type {Lang} from './data/practice';
import {LangContext, MESSAGES} from './i18n';
import AgendaPage from './pages/AgendaPage';
import BookingPage from './pages/BookingPage';
import FiguresPage from './pages/FiguresPage';
import FollowUpPage from './pages/FollowUpPage';
import HomePage from './pages/HomePage';
import PaymentsPage from './pages/PaymentsPage';
import TherapistPage from './pages/TherapistPage';
import {linkTo, restoreScroll, useRoute} from './router';

export default function App() {
    const [lang, setLang] = useStorage<Lang>('haraka_lang', 'fr');
    const route = useRoute(), t = MESSAGES[lang];
    const title = {'': t.heroTitle, 'rendez-vous': t.book, suivi: t.mine, agenda: 'Agenda', caisse: 'Paiements', seances: 'Séances', direction: 'Chiffres'}[route] ?? t.notFound;

    useEffect(() => {
        openDb();
        restoreScroll();
    }, []);
    useEffect(() => {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        document.title = `${title} | Haraka (${t.demo})`;
    }, [lang, title, t]);

    return (
        <LangContext value={lang}>
            <Layout onLang={setLang} booking={route === 'rendez-vous'} role={route === 'agenda' || route === 'caisse' ? 'desk' : route === 'seances' ? 'physio' : route === 'direction' ? 'owner' : 'patient'}>
                {route === '' ? <HomePage/>
                    : route === 'rendez-vous' ? <BookingPage/>
                    : route === 'agenda' ? <AgendaPage/>
                    : route === 'caisse' ? <PaymentsPage/>
                    : route === 'direction' ? <FiguresPage/>
                    : route === 'seances' ? <TherapistPage/>
                    : route === 'suivi' ? <FollowUpPage/>
                    : <main tabIndex={-1} className="grid min-h-[70dvh] place-content-center gap-5 p-6 text-center outline-none"><h1 className="title text-3xl">{t.notFound}</h1><a {...linkTo('')} className="button">{t.goHome}</a></main>}
            </Layout>
        </LangContext>
    );
}
