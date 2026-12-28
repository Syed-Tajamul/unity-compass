import { copyFileSync, existsSync } from 'node:fs';

// Vercel writes its own function bundle instead of a standalone Node server.
if (process.env.VERCEL === '1') process.exit(0);

const outputs = ['dist', 'dist/dist'].filter(dir =>
  existsSync(dir + '/server/entry.mjs') && existsSync(dir + '/client/index.html')
);
if (outputs.length !== 1) {
  throw new Error('Expected one complete Astro client and server build under dist.');
}
const output = outputs[0];
copyFileSync('server.js', 'dist/server.js');
if (output !== 'dist') copyFileSync('server.js', output + '/server.js');
console.log('Verified Astro server in ' + output + '/server/entry.mjs and startup files server.js, dist/server.js');
