// Builds the page from src/ (shell.html with fonts.css, engine.js and ui.js inlined).
// Writes dist/Bucket-to-Bracket.html (the single file to save or email) and index.html (served by GitHub Pages).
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
fs.writeFileSync(path.join(here, 'index.html'), out);
console.log(`dist/Bucket-to-Bracket.html and index.html  ${(Buffer.byteLength(out) / 1024).toFixed(1)} KB`);
