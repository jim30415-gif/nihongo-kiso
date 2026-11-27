import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import ttsHandler from './api/tts.ts';

function devTtsPlugin(): Plugin {
  return {
    name: 'dev-japanese-tts-proxy',
    configureServer(server) {
      server.middlewares.use('/api/tts', (req, res) => {
        void ttsHandler(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devTtsPlugin()],
});
