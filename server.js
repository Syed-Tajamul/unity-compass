// Hostinger can start the app from the project directory or the output directory.
import { existsSync } from 'node:fs';

const entry = ['./server/entry.mjs', './dist/server/entry.mjs', './dist/dist/server/entry.mjs']
  .map(path => new URL(path, import.meta.url))
  .find(url => existsSync(url));
if (!entry) throw new Error('Missing Astro server. Run npm run build before starting the app.');

process.env.PORT ||= '3000';
process.env.HOST ||= '0.0.0.0';
import(entry.href).catch(error => {
  console.error('Astro startup failed:', error.message);
  process.exitCode = 1;
});
