import {useSyncExternalStore, type MouseEvent} from 'react';
import {flushSync} from 'react-dom';

/** "/" locally, "/repository-name/" on GitHub Pages. */
const BASE = import.meta.env.BASE_URL;
const listeners = new Set<() => void>();
const notify = () => flushSync(() => listeners.forEach((listener) => listener()));
const current = () => location.pathname.slice(BASE.length).replace(/\/$/, '');

history.scrollRestoration = 'manual';
let timer = 0;
// Remember where each page was left, for the back button.
addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => history.replaceState({...history.state, y: scrollY}, ''), 120);
}, {passive: true});
addEventListener('popstate', (event) => {
    clearTimeout(timer);
    notify();
    scrollTo(0, event.state?.y ?? 0);
});

const section = () => document.getElementById(location.hash.slice(1));
export function restoreScroll() {
    if (history.state?.y === undefined && section()) section()!.scrollIntoView();
    else scrollTo(0, history.state?.y ?? 0);
}
export const href = (path: string) => BASE + path;
export function navigate(path: string, replace = false) {
    clearTimeout(timer);
    const from = current();
    history[replace ? 'replaceState' : 'pushState'](null, '', href(path));
    notify();
    const target = section();
    if (target) {
        const calm = from !== current() || matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({behavior: calm ? 'instant' : 'smooth'});
        return target.focus({preventScroll: true});
    }
    scrollTo(0, 0);
    // Screen readers and the keyboard start from the new page.
    document.querySelector<HTMLElement>('main')?.focus({preventScroll: true});
}
export const useRoute = () => useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
}, current);

const search = () => location.search;
export const useQuery = () => new URLSearchParams(useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
}, search));

/** Props for a link inside the app. */
export const linkTo = (path: string) => ({
    href: href(path),
    onClick: (event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(path);
    },
});
