import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { cpSync, existsSync, readFileSync, statSync } from 'node:fs';

// The question bank (content/) and the district settings (site.config.json)
// are read by the browser at run time, so a district can edit them on its
// web server without rebuilding. This plugin serves them in dev and copies
// them into dist/ on build.
function contentFiles() {
  const root = __dirname;
  return {
    name: 'content-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url || '').split('?')[0]);
        let file = null;
        if (url.startsWith('/content/')) file = resolve(root, '.' + url);
        if (url === '/site.config.json') file = resolve(root, 'site.config.json');
        if (file && file.startsWith(root) && existsSync(file) && statSync(file).isFile()) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(readFileSync(file));
          return;
        }
        next();
      });
    },
    closeBundle() {
      cpSync(resolve(root, 'content'), resolve(root, 'dist/content'), { recursive: true });
      cpSync(resolve(root, 'site.config.json'), resolve(root, 'dist/site.config.json'));
    },
  };
}

export default defineConfig({
  plugins: [react(), contentFiles()],
  // Relative asset paths, so the built site works in any folder on any host.
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        build: resolve(__dirname, 'build/index.html'),
        take: resolve(__dirname, 'take/index.html'),
      },
    },
  },
});
