import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import os from 'os'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  if (command === 'build' && process.env.VERCEL === '1') {
    const origin = URL.parse(process.env.VITE_API_URL || '');
    if (origin?.protocol !== 'https:' || origin.origin !== process.env.VITE_API_URL) {
      throw new Error('Set VITE_API_URL to the HTTPS API origin for this Vercel environment.');
    }
  }
  return {
    plugins: [react()],
    cacheDir: path.join(os.tmpdir(), 'vite-cache-beaura'),
    server: {
      port: 3000,
    },
  };
})
