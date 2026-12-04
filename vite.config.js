import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5175,
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        cartoon: resolve(__dirname, 'cartoon.html'),
      },
    },
  },
});
