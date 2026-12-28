import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything (photo, font, script) is inlined into one portable dist/index.html
export default defineConfig({ plugins: [react(), tailwindcss(), viteSingleFile()] });
