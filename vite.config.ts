import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    // GitHub Pages serves the site under /repository-name/.
    base: `${process.env.BASE_PATH ?? ''}/`,
    server: {port: 4105},
    preview: {port: 4105},
    plugins: [react(), tailwindcss()],
});
