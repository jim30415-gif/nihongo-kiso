import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import ttsHandler from './api/tts.ts';
import translateHandler from './api/translate.ts';

function devApiPlugin(): Plugin {
  return {
    name: 'dev-kiso-api-proxy',
    configureServer(server) {
      server.middlewares.use('/api/tts', (req, res) => {
        void ttsHandler(req, res);
      });
      server.middlewares.use('/api/translate', (req, res) => {
        void translateHandler(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApiPlugin()],
});
