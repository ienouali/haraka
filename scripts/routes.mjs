// GitHub Pages has no SPA fallback: give every route a real HTML file.
import {copyFile} from 'node:fs/promises';

for (const route of ['rendez-vous', 'suivi', 'agenda', 'caisse', 'seances', 'direction', '404']) await copyFile('dist/index.html', `dist/${route}.html`);
