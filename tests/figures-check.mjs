// Checks the yearly figures in src/engine.js (TAX) and the built figures.json.
// Every year must have the same fields as the year before it, in the same shape, or the page ignores it.
// Run: node tests/figures-check.mjs   (exit code 1 on a problem; changes over 12% are listed as warnings)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(path.join(root, 'src/engine.js'), 'utf8'), ctx);
const { TAX } = ctx.module.exports;
const problems = [], warnings = [];
const years = Object.keys(TAX).map(Number).sort((a, b) => a - b);

function walk(a, b, where) {
  // a: this year, b: the year before (or null)
  if (Array.isArray(a)) {
    if (!a.every(v => typeof v === 'number' && isFinite(v) && v >= 0)) problems.push(`${where}: every entry must be a number`);
    for (let i = 1; i < a.length; i++) if (a[i] <= a[i - 1]) problems.push(`${where}: entries must rise (${a.join(', ')})`);
    if (b && (!Array.isArray(b) || b.length !== a.length)) problems.push(`${where}: has ${a.length} entries; the year before has ${Array.isArray(b) ? b.length : 'none'}`);
    if (b && Array.isArray(b)) a.forEach((v, i) => change(v, b[i], `${where}[${i}]`));
    return;
  }
  if (a && typeof a === 'object') {
    if (b) for (const k of Object.keys(b)) if (!(k in a)) problems.push(`${where}.${k}: missing (the year before has it)`);
    for (const k of Object.keys(a)) walk(a[k], b ? b[k] : null, `${where}.${k}`);
    return;
  }
  if (typeof a === 'number') { if (!isFinite(a) || a < 0) problems.push(`${where}: not a usable number`); else if (b != null) change(a, b, where); return; }
  if (typeof a !== 'string') problems.push(`${where}: unexpected value`);
}
function change(v, was, where) {
  if (typeof was !== 'number' || !was) return;
  const d = v / was - 1;
  if (Math.abs(d) > 0.12) warnings.push(`${where}: ${was} -> ${v} (${d > 0 ? '+' : ''}${(d * 100).toFixed(1)}%)`);
}

years.forEach((y, i) => {
  const t = TAX[y], prev = i ? TAX[years[i - 1]] : null, w = `TAX[${y}]`;
  if (typeof t.source !== 'string' || !t.source || t.source.length >= 600 || /[<>]/.test(t.source)) problems.push(`${w}.source: plain text under 600 characters, no < or >`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.lastVerified || '')) problems.push(`${w}.lastVerified: must be YYYY-MM-DD`);
  for (const f of ['MFJ', 'S']) if (!t[f] || !Array.isArray(t[f].br) || t[f].br.length !== 6) problems.push(`${w}.${f}.br: six bracket tops (10% through 35%)`);
  const { source, lastVerified, ...rest } = t;
  const p = prev ? (({ source, lastVerified, ...r }) => r)(prev) : null;
  walk(rest, p, w);
});

const figPath = path.join(root, 'figures.json');
if (!fs.existsSync(figPath)) problems.push('figures.json is missing: run node build.mjs');
else {
  const f = JSON.parse(fs.readFileSync(figPath, 'utf8'));
  if (f.schema !== 1) problems.push('figures.json: schema must be 1');
  if (JSON.stringify(f.years) !== JSON.stringify(TAX)) problems.push('figures.json is out of date: run node build.mjs');
}

console.log(`Years: ${years.join(', ')}`);
for (const y of years) console.log(`  ${y}: last checked ${TAX[y].lastVerified}`);
console.log(problems.length ? `Problems:\n  ${problems.join('\n  ')}` : 'Problems: none');
console.log(warnings.length ? `Changes over 12% (check each against its source):\n  ${warnings.join('\n  ')}` : 'Changes over 12%: none');
process.exit(problems.length ? 1 : 0);
