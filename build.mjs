// Builds dist/Bucket-to-Bracket.html from src/ (shell.html with fonts.css, engine.js and ui.js inlined).
// Usage: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = f => fs.readFileSync(path.join(here, 'src', f), 'utf8');
const shell = read('shell.html');
for (const m of ['/*FONTS*/', '/*ENGINE*/', '/*UI*/']) {
  if (!shell.includes(m)) throw new Error(`src/shell.html is missing the ${m} marker`);
}
// Function replacers so "$" sequences in the scripts are copied literally.
const out = shell.replace('/*FONTS*/', () => read('fonts.css')).replace('/*ENGINE*/', () => read('engine.js')).replace('/*UI*/', () => read('ui.js'));
fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
fs.writeFileSync(path.join(here, 'dist', 'Bucket-to-Bracket.html'), out);
console.log(`dist/Bucket-to-Bracket.html  ${(Buffer.byteLength(out) / 1024).toFixed(1)} KB`);
