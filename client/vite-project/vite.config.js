import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import os from 'os'
import process from 'node:process'
import siteMetadata from './siteMetadata.js'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  if (command === 'build' && process.env.VERCEL === '1') {
    const origin = URL.parse(process.env.VITE_API_URL || '');
    if (origin?.protocol !== 'https:' || origin.origin !== process.env.VITE_API_URL) {
      throw new Error('Set VITE_API_URL to the HTTPS API origin for this Vercel environment.');
    }
  }
  const siteUrl = process.env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '');
  if (siteUrl && (URL.parse(siteUrl)?.protocol !== 'https:' || new URL(siteUrl).origin !== siteUrl.replace(/\/$/, ''))) {
    throw new Error('Set VITE_SITE_URL to the public HTTPS frontend origin.');
  }
  return {
    plugins: [react(), siteMetadata(siteUrl)],
    define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl) },
    cacheDir: path.join(os.tmpdir(), 'vite-cache-beaura'),
    server: {
      port: 3000,
    },
  };
})
