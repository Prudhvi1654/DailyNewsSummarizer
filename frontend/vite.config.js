import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/summarize': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/trending-news': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
});
