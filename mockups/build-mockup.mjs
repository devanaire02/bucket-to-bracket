// Builds "../../Bucket-to-Bracket v2 mockups.html" from colors.html, embedding Archivo and Spectral
// (the same woff2 files the drawdowns tracker carries), so the mockup opens offline.
// Usage: node mockups/build-mockup.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const ref = fs.readFileSync(path.join(here, '../../../Markets/market_drawdowns_and_down_days.html'), 'utf8');
const faces = ref.match(/@font-face\s*\{[^}]*\}/g);
if (!faces || faces.length < 3) throw new Error('Could not find the embedded fonts in the drawdowns tracker');
const tpl = fs.readFileSync(path.join(here, 'colors.html'), 'utf8');
if (!tpl.includes('/*FONTS*/')) throw new Error('colors.html is missing the /*FONTS*/ marker');
const out = tpl.replace('/*FONTS*/', () => faces.join('\n'));
const dest = path.join(here, '../../Bucket-to-Bracket v2 mockups.html');
fs.writeFileSync(dest, out);
console.log(`${path.basename(dest)}  ${(Buffer.byteLength(out) / 1024).toFixed(1)} KB`);
