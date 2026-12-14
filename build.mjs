// Builds the page from src/ (shell.html with fonts.css, engine.js and ui.js inlined).
// Writes dist/Bucket-to-Bracket.html (the single file to save or email) and index.html (served by GitHub Pages).
// Usage: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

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

// figures.json: the yearly figures (TAX) on their own, which a saved or emailed copy of the page reads to stay current.
const ctx = { module: { exports: {} } };
vm.runInNewContext(read('engine.js'), ctx);
const { TAX } = ctx.module.exports;
const fig = { schema: 1, tool: 'Bucket-to-Bracket', about: 'Yearly tax figures and contribution limits by tax year, from TAX in src/engine.js. Each year has its sources and the date they were last checked.', years: TAX };
fs.writeFileSync(path.join(here, 'figures.json'), JSON.stringify(fig, null, 1) + '\n');
console.log(`figures.json  years ${Object.keys(TAX).join(', ')}`);
