/* Bucket to Bracket · A.A.I. Research Intelligence
   Core: helpers, yearly figures, the two households, drawing scaffolding, explanations, screens and navigation.
   Door modules (door1.js, door2.js, how.js) register their screens with screen(); present.js runs Present. */

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const el = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function tween(ms, fn) { return new Promise(res => { if (RM || ms <= 0) { fn(1); return res(); } const t0 = performance.now(); const f = now => { const t = clamp((now - t0) / ms); fn(ease(t)); t < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }); }
const money = v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M'; if (a >= 1e4) return s + '$' + Math.round(a / 1e3) + 'K'; if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'; return s + '$' + Math.round(a).toLocaleString('en-US'); };
const usd = v => (v < 0 ? '−' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');
const pct = v => { const p = v * 100; return (Math.abs(p - Math.round(p)) < .005 ? Math.round(p) : p.toFixed(p < 10 ? 2 : 1).replace(/\.?0+$/, '')) + '%'; };
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const css = (e, n) => getComputedStyle(e).getPropertyValue(n).trim();
const tw = (s, size, f = .53) => String(s).length * size * f;
const andJoin = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (a.length > 2 ? ',' : '') + ' and ' + a[a.length - 1];
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'not yet';
const LEGAL = `Educational illustration · Not tax or investment advice · ${new Date().getFullYear()}`;
const debounce = (f, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => f(...a), ms); }; };

/* ---------- the A.A.I. seal ---------- */
const seal = [[46, 12], [36, 12], [26, 12]].map(([r, n], q) => { let d = ''; for (let k = 0; k <= 720; k++) { const a = k / 720 * Math.PI * 2, z = r + 5 * Math.cos(n * a + q * Math.PI); d += (k ? 'L' : 'M') + (z * Math.cos(a)).toFixed(1) + ' ' + (z * Math.sin(a)).toFixed(1); } return `<path d="${d}"/>`; }).join('');
$$('#seal,.seal2').forEach(s => s.innerHTML = seal);

/* ===== Yearly figures, kept current =====
   The figures built into engine.js are the fallback. A newer copy, figures.json, is published with the tool and
   updated each December once the IRS has released the next year's figures. A year in it replaces the built-in one
   only if it was checked more recently, and a new year is added. The last good copy is kept on this computer,
   so the page opens with it even offline. Every number is checked before it's used. */
const FIG_KEY = 'aai_b2b_figures_v1';
const FIG_URLS = (location.hostname === 'devanaire02.github.io' ? ['figures.json'] : []).concat(['https://devanaire02.github.io/bucket-to-bracket/figures.json', 'https://raw.githubusercontent.com/devanaire02/bucket-to-bracket/main/figures.json']);
function figOK(y) {
  const n = v => typeof v === 'number' && isFinite(v) && v >= 0, arr = (a, k) => Array.isArray(a) && a.length === k && a.every(n), pair = a => arr(a, 2) && a[0] < a[1];
  try {
    return typeof y.source === 'string' && y.source.length < 600 && !/[<>]/.test(y.source) && /^\d{4}-\d{2}-\d{2}$/.test(y.lastVerified)
      && ['MFJ', 'S'].every(f => arr(y[f].br, 6) && n(y[f].std) && n(y[f].add) && n(y[f].cg0) && n(y[f].cg15))
      && n(y.senior.amt) && n(y.senior.phase) && n(y.senior.thr.MFJ) && n(y.senior.thr.S) && n(y.irmaa.MFJ) && n(y.irmaa.S) && n(y.irmaaBase)
      && ['k401', 'catchup', 'superCatch', 'rothCatch', 'ira', 'iraCatch', 'qcd', 'dc'].every(k => n(y[k]))
      && pair(y.iraDed.S) && pair(y.iraDed.MFJ) && pair(y.iraDed.sp) && pair(y.rothIra.S) && pair(y.rothIra.MFJ)
      && n(y.hsa.self) && n(y.hsa.fam) && n(y.hsa.catch) && n(y.estate.fed) && n(y.estate.IL);
  } catch (e) { return false; }
}
function figMerge(f) {
  let ch = false; if (!f || f.schema !== 1 || !f.years || typeof f.years !== 'object') return false;
  for (const k of Object.keys(f.years)) { const yr = +k, y = f.years[k]; if (!(yr >= 2020 && yr <= 2100) || !figOK(y)) continue; if (!TAX[yr] || y.lastVerified > TAX[yr].lastVerified) { TAX[yr] = y; ch = true; } }
  return ch;
}
try { const c = JSON.parse(localStorage.getItem(FIG_KEY) || 'null'); if (c) figMerge(c); } catch (e) { }
const YEARS = () => Object.keys(TAX).map(Number).sort((a, b) => a - b);
const TY_NOW = new Date().getFullYear();
const tyDefault = () => { const l = YEARS(); return l.includes(TY_NOW) ? TY_NOW : TY_NOW < l[0] ? l[0] : l[l.length - 1]; };
async function figPull() {
  for (const u of FIG_URLS) {
    try {
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
      const r = await fetch(u + '?d=' + new Date().toISOString().slice(0, 10), { signal: ac.signal, cache: 'no-store' }); clearTimeout(tm);
      if (!r.ok) continue; const f = await r.json(); if (!f || f.schema !== 1) continue;
      try { localStorage.setItem(FIG_KEY, JSON.stringify(f)); } catch (e) { }
      if (figMerge(f)) { if (!ST.tyPicked || !TAX[ST.ty]) ST.ty = tyDefault(); figs(); compute(); redraw(); }
      return;
    } catch (e) { }
  }
}

/* ---------- state ---------- */
const ST = { screen: 'cover', tab: { d1: 0, d2: 0 }, plan: 'bc', ty: tyDefault(), tyPicked: false, seen: {} };

/* ---------- the two households: what the client tells us (the drawer edits these) ---------- */
const H1 = { married: true, ageA: 67, ageB: 65, leA: 92, leB: 96, need: 300000, ssA: 50000, ssB: 40000, ssStartA: 67, ssStartB: 65, pension: 0, survPct: .8,
  taxable: 3e6, basisPct: .5, ira: 8e6, roth: 5e5, annuity: 5e5, annBasisPct: .6, target: .24, appetite: 1, purchase: 0, purchaseSrc: 'plan',
  stKey: 'IL', otRate: .05, otRet: true, growth: .06, infl: .025, heirRate: .37 };
const H2 = { married: true, age: 38, age2: 36, retireAge: 55, planAge: 95, stKey: 'IL', wages: 1e6, wages2: 0, defMode: 'max', defSet: 24500, rothShare: 1, employer: 15000, otherSave: 100000,
  hsa: true, hsaCov: 'fam', backdoor: true, mega: false, offAge: null, preBal: 150000, rothBal: 400000, taxBal: 300000,
  target: .24, ss: 80000, ssStart: 67, qcd: 0, givers: 1, growth: .07, infl: .025, heirRate: .37, rank: ['lowtax'] };
function stateOf(h) { let st = STATES[h.stKey] || STATES.IL; if (h.stKey === 'OT') st = { ...st, ord: h.otRate, cg: h.otRate, retireExempt: !h.otRet }; return st; }
const stAb = h => (h || H1).stKey === 'OT' ? 'state' : (h || H1).stKey;
function P1() {
  const h = H1, m = h.married;
  return { ty: ST.ty, married: m, ageA: h.ageA, ageB: m ? h.ageB : h.ageA, leA: h.leA, leB: m ? h.leB : 0, ssA: h.ssA, ssB: m ? h.ssB : 0, ssStartA: h.ssStartA, ssStartB: h.ssStartB,
    pension: h.pension, need: h.need, survPct: h.survPct, purchase: h.purchase, purchaseSrc: h.purchaseSrc, taxable: h.taxable, basisPct: h.basisPct, ira: h.ira, roth: h.roth,
    annuity: h.annuity, annBasisPct: h.annBasisPct, st: stateOf(h), stKey: h.stKey, growth: h.growth, infl: h.infl, heirRate: h.heirRate, target: h.target, appetite: h.appetite };
}
function Q2() {
  const h = H2, m = h.married;
  const q = { ty: ST.ty, filing: m ? 'MFJ' : 'S', age: h.age, age2: m ? h.age2 : null, retireAge: h.retireAge, planAge: h.planAge, wages: h.wages, wages2: m ? Math.min(h.wages, h.wages2) : 0,
    st: STATES[h.stKey] || STATES.IL, stKey: h.stKey, preBal: h.preBal, rothBal: h.rothBal, taxBal: h.taxBal, defMode: h.defMode, defSet: h.defSet, rothShare: h.rothShare, employer: h.employer,
    otherSave: h.otherSave, hsa: h.hsa, hsaCov: m ? h.hsaCov : 'self', backdoor: h.backdoor, mega: h.mega, keepTaxable: h.rank[0] === 'early', ss: h.ss, ssStart: h.ssStart, target: h.target,
    qcd: h.qcd, givers: m ? h.givers : 1, growth: h.growth, infl: h.infl, heirRate: h.heirRate, offAge: h.offAge };
  q.deferral = saveYear(q, 0, 'today').D; return q;
}
let R1 = {}, P, Z, Q;
function compute() { P = P1(); R1 = {}; for (const s of STRATS) R1[s.k] = simulate(P, s.k); Q = Q2(); Z = sweetSpot(Q); }
/* who the household is, in one line */
function who1() { const h = H1; return `${h.married ? `Married, ages ${h.ageA} and ${h.ageB}` : `Single, age ${h.ageA}`} · ${stateOf(h).name} · spending ${money(h.need)} a year · today's dollars.`; }
function who2() { const h = H2; return `${h.married ? `Married, ages ${h.age} and ${h.age2}` : `Single, age ${h.age}`} · ${(STATES[h.stKey] || STATES.IL).name} · pay ${money(h.wages)} · retiring at ${h.retireAge}.`; }

/* ---------- svg scaffolding ---------- */
function stage(svg) {
  const box = svg.parentNode.getBoundingClientRect(); const W = 1000, H = Math.max(300, Math.round(W * box.height / Math.max(1, box.width))), k = W / Math.max(1, box.width);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = ''; svg._hover = false; tipHide(true);
  const c = n => css(svg, n), d = el('defs', {}, svg), id = svg.id;
  const pat = (n, col, gap, w, rot, op = 1) => { const g = gap * k, p = el('pattern', { id: id + n, patternUnits: 'userSpaceOnUse', width: rot ? g : 40, height: g, patternTransform: rot ? `rotate(${rot})` : null }, d); el('line', { x1: 0, y1: g / 2, x2: rot ? g : 40, y2: g / 2, stroke: col, 'stroke-width': w * k, 'stroke-opacity': op }, p); };
  pat('g', c('--mi'), 3.6, .8, 0, .55); pat('f', c('--fe'), 3.4, 1); pat('s', c('--st'), 3.4, 1); pat('x', c('--ghost') || '#bdb7ab', 3.4, .7); pat('o', c('--fe'), 5, 1.1, 45);
  pat('gd', c('--mi'), 2.6, .9, 0, .9); pat('gl', c('--mi'), 6.4, .8, 0, .9); pat('gh', c('--mi'), 5, .9, 45, .9); pat('gv', c('--mi'), 3.6, .8, 90, .7); pat('gr', c('--ghost') || '#bdb7ab', 3, .8, 0, 1);
  const clips = {}; const clip = (name, x, y, w, h) => { const cp = el('clipPath', { id: id + 'c' + name }, d); clips[name] = el('rect', { x, y, width: w, height: h }, cp); return `url(#${id}c${name})`; };
  const r = rem() * k;
  return { svg, W, H, k, r, fill: n => `url(#${id}${n})`, clip, clips, c };
}
const T = (g, x, y, s, size, o = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': o.a || 'start', class: o.cls, 'font-weight': o.w, 'dominant-baseline': o.base }, g); t.textContent = s; return t; };
const R = (g, x, y, w, h, a = {}) => el('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), ...a }, g);
const L = (g, x1, y1, x2, y2, a = {}) => el('line', { x1, y1, x2, y2, ...a }, g);
const G = (p, a = {}) => el('g', a, p);
const hit = (g, x, y, w, h, key) => { const e = R(g, x, y, w, h, { class: 'hit', tabindex: 0, role: 'button' }); e.dataset.tip = key; return e; };
const fade = (g, on, ms = 700) => { g.style.transition = RM ? 'none' : `opacity ${ms}ms cubic-bezier(.4,0,.2,1)`; g.style.opacity = on ? 1 : 0; g.style.pointerEvents = on ? '' : 'none'; };
/* a split column: copper from the floor, black above it, gold to the top */
function splitCol(g, S, x, w, yB, Hp, fed, st) {
  const yF = yB - fed * Hp, yS = yF - st * Hp, yT = yB - Hp;
  R(g, x, yT, w, yS - yT, { fill: S.fill('g') });
  if (st > 0) R(g, x, yS, w, yF - yS, { fill: S.fill('s') });
  if (fed > 0) R(g, x, yF, w, yB - yF, { fill: S.fill('f') });
  return { yF, yS };
}
const swatch = (k, dash) => `<svg viewBox="0 0 30 14" aria-hidden="true">${dash ? `<line x1="2" y1="7" x2="28" y2="7" stroke="${dash}" stroke-width="2"/>` : [2, 5.5, 9, 12.5].map(y => `<line x1="0" x2="30" y1="${y}" y2="${y}" stroke="${k}" stroke-width="1.1"/>`).join('')}</svg>`;
const hatchSw = c => `<svg viewBox="0 0 30 14" aria-hidden="true">${[-6, 0, 6, 12, 18, 24, 30].map(x => `<line x1="${x}" y1="14" x2="${x + 14}" y2="0" stroke="${c}" stroke-width="1.1"/>`).join('')}</svg>`;
const dashSw = c => `<svg viewBox="0 0 30 14" aria-hidden="true"><line x1="1" y1="7" x2="29" y2="7" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3"/></svg>`;
const pageVar = n => css($('.page') || document.body, n);
/* a legend swatch for any of the picture's patterns */
function patSw(k) {
  const pg = $('.page') || document.body, mi = css(pg, '--mi'), fe = css(pg, '--fe'), st = css(pg, '--st'), gh = css(pg, '--ghost') || '#bdb7ab';
  const H = (c, gap, w = 1) => { let s = ''; for (let y = gap / 2; y < 14; y += gap) s += `<line x1="0" x2="30" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`; return s; };
  const V = (c, gap) => { let s = ''; for (let x = gap / 2; x < 30; x += gap) s += `<line y1="0" y2="14" x1="${x}" x2="${x}" stroke="${c}" stroke-width="1"/>`; return s; };
  const D = c => [-6, 0, 6, 12, 18, 24, 30].map(x => `<line x1="${x}" y1="14" x2="${x + 14}" y2="0" stroke="${c}" stroke-width="1.1"/>`).join('');
  const body = { g: H(mi, 3.5), gd: H(mi, 2.3, 1.1), gl: H(mi, 6), gv: V(mi, 4), gh: D(mi), f: H(fe, 3.5), s: H(st, 3.5), x: H(gh, 3.5), o: D(fe) }[k] || '';
  return `<svg viewBox="0 0 30 14" aria-hidden="true">${body}</svg>`;
}
const lineSw = (c, w = 2, dash) => `<svg viewBox="0 0 30 14" aria-hidden="true"><line x1="1" y1="7" x2="29" y2="7" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/></svg>`;

/* ---------- what a part means ----------
   A drawing sets svg._tip = key => ({ k, t, b: [paragraphs] }) and marks its parts with hit().
   Click a part: the rest of the picture turns grey, and its note opens as a drawer over the figures on the right.
   Click it again, anywhere else, Close or Esc to put it away. Nothing opens on hover, except on a drawing that
   sets svg._hover (the saving path), where each year's numbers follow the pointer and a click keeps them open. */
const TIP = { el: null, pin: false, dock: false };
function tipFill(c) { $('#tipK').textContent = c.k; $('#tipT').textContent = c.t; $('#tipB').innerHTML = c.b.filter(Boolean).map(p => `<p>${p}</p>`).join(''); }
function tipMark(h) { if (TIP.el && TIP.el !== h) TIP.el.classList.remove('on'); TIP.el = h; h.classList.add('on'); }
/* the floating card, for hover drawings */
function tipShow(svg, h, x, y) {
  const c = svg._tip && svg._tip(h.dataset.tip); if (!c) return;
  const t = $('#tip'); t.classList.remove('dock'); t.removeAttribute('style'); tipFill(c); tipMark(h);
  $('#tipX').textContent = TIP.pin ? 'Click anywhere to close' : 'Click to keep this open';
  t.hidden = false; tipPlace(x, y); requestAnimationFrame(() => t.classList.add('show'));
}
function tipPlace(x, y) { const t = $('#tip'); if (TIP.dock) return; const w = t.offsetWidth, h = t.offsetHeight, g = 22, b = TIP.el && TIP.el.getBoundingClientRect(), nar = b && b.width < 240; let l = (nar ? b.right : x) + g; if (l + w > innerWidth - 12) l = (nar ? b.left : x) - g - w; t.style.left = Math.max(12, l) + 'px'; t.style.top = clamp(y - h * .3, 12, innerHeight - h - 12) + 'px'; }
/* the drawer: over the screen's figures panel, or in Present on the side away from the part */
function tipDockAt(h) {
  const t = $('#tip'), pv = !$('#pv').hidden, pan = !pv && $('.screen.on .panel'); let r;
  if (pan && pan.offsetWidth) { const b = pan.getBoundingClientRect(); r = [b.left, b.top, b.width, b.height, 'r']; }
  else { const top = pv ? $('.pv-top').getBoundingClientRect().bottom : 0, bot = pv ? $('.pv-bar').getBoundingClientRect().top : innerHeight, w = clamp(innerWidth * .27, 320, 470), hb = h.getBoundingClientRect(), left = hb.left + hb.width / 2 > innerWidth - w - 24; r = [left ? 0 : innerWidth - w, top, w, bot - top, left ? 'l' : 'r']; }
  Object.assign(t.style, { left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px' }); t.dataset.side = r[4];
}
function tipDock(svg, h) {
  const c = svg._tip && svg._tip(h.dataset.tip); if (!c) return;
  const t = $('#tip'), was = TIP.dock && !t.hidden; tipFill(c); tipMark(h); TIP.pin = TIP.dock = true;
  $('#tipX').textContent = 'Click anywhere else on the page to close';
  t.classList.add('dock', 'pin'); t.hidden = false; tipDockAt(h); t.scrollTop = 0; veilOn(h);
  if (was) { t.classList.remove('swap'); void t.offsetWidth; t.classList.add('swap'); } else requestAnimationFrame(() => t.classList.add('show'));
}
/* grey out the rest of the picture so the part the note is about stands alone */
function veilOn(h) {
  const box = h.ownerSVGElement.parentNode; $$('.veil').forEach(v => v.parentNode !== box && v.remove());
  let v = box.querySelector(':scope > .veil'); if (!v) { v = document.createElement('div'); v.className = 'veil'; box.appendChild(v); }
  const bb = box.getBoundingClientRect(), hb = h.getBoundingClientRect(), p = 4, x = hb.left - bb.left - p, y = hb.top - bb.top - p, w = hb.width + p * 2, hh = hb.height + p * 2;
  const W = bb.width + 40, H = bb.height + 40;
  v.style.clipPath = `path(evenodd, "M-20 -20H${W}V${H}H-20Z M${x} ${y}h${w}v${hh}h${-w}Z")`;
  requestAnimationFrame(() => v.classList.add('on'));
}
function veilOff() { $$('.veil').forEach(v => { v.classList.remove('on'); setTimeout(() => !v.classList.contains('on') && v.remove(), 400); }); }
function tipHide(all) {
  if (TIP.pin && !all) return; const t = $('#tip'); if (!t) return;
  TIP.pin = TIP.dock = false; t.classList.remove('show', 'pin', 'swap'); veilOff();
  if (t.classList.contains('dock') && !RM) setTimeout(() => { if (!TIP.dock) { t.hidden = true; t.classList.remove('dock'); } }, 380); else { t.hidden = true; t.classList.remove('dock'); }
  if (TIP.el) TIP.el.classList.remove('on'); TIP.el = null;
}
function tipPin(svg, h, x, y) {
  if (TIP.pin && TIP.el === h) return tipHide(true);
  if (!svg._hover) return tipDock(svg, h);
  TIP.pin = true; tipShow(svg, h, x, y); $('#tip').classList.add('pin');
}
function bindTips(svg) {
  if (svg._tips) return; svg._tips = 1;
  svg.addEventListener('pointerover', e => { if (!svg._hover) return; const h = e.target.closest('.hit'); if (h && !TIP.pin) tipShow(svg, h, e.clientX, e.clientY); });
  svg.addEventListener('pointermove', e => { if (svg._hover && !TIP.pin && TIP.el && e.target.closest('.hit')) tipPlace(e.clientX, e.clientY); });
  svg.addEventListener('pointerout', e => { if (!svg._hover) return; const h = e.target.closest('.hit'), to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.hit') : null; if (h && !TIP.pin && !to) tipHide(); });
  svg.addEventListener('click', e => { const h = e.target.closest('.hit'); if (!h) return; e.stopPropagation(); tipPin(svg, h, e.clientX, e.clientY); });
  svg.addEventListener('keydown', e => { const h = e.target.closest('.hit'); if (h && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const b = h.getBoundingClientRect(); tipPin(svg, h, b.left + b.width / 2, b.top + Math.min(b.height / 2, 90)); } });
}
document.addEventListener('click', e => { if (TIP.pin && !e.target.closest('#tip')) tipHide(true); });
$('#tipClose').addEventListener('click', e => { e.stopPropagation(); tipHide(true); });

/* ---------- screens ----------
   screen(door, { name, id, page, panel, render(animate), pic(svg, lev, prev), steps: [...] })
   page: the light page's inner HTML. panel: false for a screen with no onyx panel. */
const SCR = { d1: [], d2: [] };
function screen(door, o) {
  o.door = door; SCR[door].push(o);
  const s = document.createElement('section'); s.className = 'screen work' + (o.panel === false ? ' wide' : ''); s.id = o.id;
  s.innerHTML = `<div class="page">${o.page}</div>${o.panel === false ? '' : `<aside class="panel" id="${o.id}Panel"></aside>`}`;
  $('main').appendChild(s); o.el = s; return o;
}
const cur = () => ST.screen === 'cover' ? null : SCR[ST.screen][ST.tab[ST.screen]];
function go(door, tab) {
  if (door !== 'cover' && tab == null) tab = ST.tab[door];
  ST.from = ST.screen !== 'cover' && cur() ? cur().id : null;
  ST.screen = door; if (door !== 'cover') ST.tab[door] = tab;
  document.body.dataset.screen = door;
  $$('.doors button').forEach(b => b.setAttribute('aria-current', b.dataset.go === door));
  $$('main > .screen').forEach(s => s.classList.toggle('on', door === 'cover' ? s.id === 'cover' : s === cur().el));
  $('#tabs').innerHTML = door === 'cover' ? '' : SCR[door].map((o, i) => `<button data-tab="${i}" aria-current="${i === tab}">${o.name}</button>`).join('');
  $$('#tabs button').forEach(b => b.onclick = () => go(door, +b.dataset.tab));
  $('#hhBtn').hidden = door === 'cover'; $('#hhBtn').textContent = door === 'd2' ? 'Your situation' : 'Your household';
  tipHide(true); drawerClose();
  requestAnimationFrame(() => redraw(true));
}
/* redraw what's on screen; animate only the first time a screen is seen */
function redraw(animate) {
  if (ST.screen === 'cover') return drawCover();
  const o = cur(); if (!o) return; const first = animate && !ST.seen[o.id]; ST.seen[o.id] = 1; o.render(first);
}
$$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$('#home').onclick = () => { if (typeof PV !== 'undefined' && PV.on) pvExit(); go('cover'); window.scrollTo(0, 0); };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (typeof PV !== 'undefined' && PV.on) pvRefresh(); else redraw(false); }, 160); });

/* ---------- opening: the brackets as a staircase of fine gold lines ---------- */
function drawCover() {
  const svg = $('#coverStairs'), box = svg.getBoundingClientRect(), W = 1600, H = Math.round(W * box.height / Math.max(1, box.width)), k = W / Math.max(1, box.width);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.innerHTML = '';
  const br = TAX[ST.ty].MFJ.br, rates = RATES, widths = [...br.map((v, i) => v - (i ? br[i - 1] : 0)), br[br.length - 1] * .6].map(v => Math.pow(v, .55));
  const sum = widths.reduce((a, b) => a + b, 0), x0 = W * .4, span = W * 1.02 - x0; let at = x0; const steps = widths.map((w, i) => { const s = { a: at, z: at + w / sum * span, rt: rates[i] }; at = s.z; return s; });
  const yAt = rt => H - (rt / .37) * H * .86 - H * .04, n = 96, g = G(svg), mi = css($('.cover'), '--mi');
  const lines = []; for (let i = 0; i < n; i++) { const h = (i + .5) / n, y = H - h * H * .9 - H * .02; const st = steps.find(s => yAt(s.rt) <= y + .01) || steps[steps.length - 1]; const ln = el('line', { x1: st.a, y1: y, x2: W + 4, y2: y, stroke: mi, 'stroke-width': (.55 + (i % 6 === 0 ? .35 : 0)) * k, 'stroke-opacity': .36 + .5 * (1 - h), pathLength: 1, 'stroke-dasharray': '1 1' }, g); lines.push(ln); }
  steps.forEach(s => { const t = el('text', { x: s.a + 8 * k, y: yAt(s.rt) - 10 * k, 'font-size': 15 * k, class: 't-rate', fill: css($('.cover'), '--gold') }, g); t.textContent = pct(s.rt); t.style.opacity = .85; });
  if (!ST.seen.cover && !RM) { lines.forEach((ln, i) => { ln.style.strokeDashoffset = 1; ln.getBoundingClientRect(); ln.style.transition = `stroke-dashoffset 2.6s cubic-bezier(.4,0,.2,1) ${i * 14}ms`; requestAnimationFrame(() => requestAnimationFrame(() => ln.style.strokeDashoffset = 0)); }); }
  ST.seen.cover = 1;
  if (!RM) g.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-3 * k}px)` }, { transform: 'translateY(0)' }], { duration: 9000, iterations: Infinity, easing: 'ease-in-out' });
  $('#coverFig').textContent = `${ST.ty} tax figures, checked ${fmtDate(TAX[ST.ty].lastVerified)}. They update themselves each December.`;
  $('#coverLegal').textContent = LEGAL;
}

/* ---------- figures pop-up and the year switch ---------- */
function figs() {
  $('#figYear').textContent = ST.ty;
  $('#yearSeg').innerHTML = YEARS().map(y => `<button data-y="${y}" aria-pressed="${y === ST.ty}">${y}</button>`).join('');
  $$('#yearSeg button').forEach(b => b.onclick = () => { ST.ty = +b.dataset.y; ST.tyPicked = true; figs(); compute(); redraw(false); if (typeof PV !== 'undefined' && PV.on) pvRefresh(); });
  const Y = TAX[ST.ty]; $('#figWhen').innerHTML = `<b>${ST.ty} figures</b>, last checked ${fmtDate(Y.lastVerified)}.`; $('#figSrc').textContent = 'Sources: ' + Y.source + '.';
}
$('#figBtn').onclick = e => { e.stopPropagation(); $('#figPop').hidden = !$('#figPop').hidden; };
document.addEventListener('click', e => { if (!e.target.closest('#figPop') && !e.target.closest('#figBtn')) $('#figPop').hidden = true; });

/* ---------- the household drawer: every amount the client can change ---------- */
const SEG_FILING = [[true, 'Married'], [false, 'Single']];
const SEG_LINE = [[.12, '12%'], [.22, '22%'], [.24, '24%'], [.32, '32%']];
const ST_OPTS = [['IL', 'Illinois'], ['PA', 'Pennsylvania'], ['WI', 'Wisconsin'], ['FL', 'Florida'], ['OT', 'Other state']];
const FORMS = {
  d1: { h: () => H1, title: 'Your household', groups: [
    ['Who', [{ k: 'married', l: 'Filing', t: 'seg', o: SEG_FILING }, { k: 'ageA', l: 'Your age', t: 'int' }, { k: 'ageB', l: 'Spouse’s age', t: 'int', sp: 1 }, { k: 'leA', l: 'Plan to age (you)', t: 'int' }, { k: 'leB', l: 'Plan to age (spouse)', t: 'int', sp: 1 }]],
    ['Spending and income', [{ k: 'need', l: 'Spending, after tax, a year', t: 'money', w: 2 }, { k: 'ssA', l: 'Social Security (you)', t: 'money' }, { k: 'ssStartA', l: 'Starts at age', t: 'int' }, { k: 'ssB', l: 'Social Security (spouse)', t: 'money', sp: 1 }, { k: 'ssStartB', l: 'Starts at age', t: 'int', sp: 1 }, { k: 'pension', l: 'Pension or other taxable income', t: 'money', w: 2 }, { k: 'survPct', l: 'Survivor spending, of the couple’s', t: 'pct', sp: 1 }]],
    ['The buckets', [{ k: 'taxable', l: 'Taxable', t: 'money' }, { k: 'basisPct', l: 'Share that’s cost basis', t: 'pct' }, { k: 'ira', l: 'Tax-deferred: IRA, 401(k)', t: 'money', w: 2 }, { k: 'roth', l: 'Tax-free: Roth, HSA', t: 'money', w: 2 }, { k: 'annuity', l: 'Annuity (nonqualified)', t: 'money' }, { k: 'annBasisPct', l: 'Share that’s cost basis', t: 'pct' }]],
    ['The plan', [{ k: 'target', l: 'Your line: fill up to the top of', t: 'seg', o: SEG_LINE, w: 2 }, { k: 'appetite', l: 'Share of open room to convert', t: 'pct', w: 2 }, { k: 'purchase', l: 'One-time purchase this year', t: 'money' }, { k: 'purchaseSrc', l: 'Paid from', t: 'select', o: [['plan', 'The plan'], ['roth', 'Roth'], ['taxable', 'Taxable']] }]],
    ['Where and how', [{ k: 'stKey', l: 'State', t: 'select', o: ST_OPTS, w: 2 }, { k: 'otRate', l: 'State rate', t: 'pct', ot: 1 }, { k: 'otRet', l: 'Taxes IRA withdrawals?', t: 'seg', o: [[true, 'Yes'], [false, 'No']], ot: 1 }, { k: 'growth', l: 'Growth a year', t: 'pct' }, { k: 'infl', l: 'Inflation', t: 'pct' }, { k: 'heirRate', l: 'Heirs’ tax rate, on an inherited IRA', t: 'pct', w: 2 }]]] },
  d2: { h: () => H2, title: 'Your situation', groups: [
    ['Who', [{ k: 'married', l: 'Filing', t: 'seg', o: SEG_FILING }, { k: 'stKey', l: 'State', t: 'select', o: ST_OPTS.slice(0, 4) }, { k: 'age', l: 'Your age', t: 'int' }, { k: 'age2', l: 'Spouse’s age', t: 'int', sp: 1 }, { k: 'retireAge', l: 'Retire at', t: 'int' }, { k: 'planAge', l: 'Plan to age', t: 'int' }]],
    ['Pay and saving', [{ k: 'wages', l: 'Household pay', t: 'money' }, { k: 'wages2', l: 'Spouse’s part of it', t: 'money', sp: 1 }, { k: 'defMode', l: '401(k) deferrals', t: 'seg', o: [['max', 'Max each year'], ['set', 'Set amount']], w: 2 }, { k: 'defSet', l: 'Deferrals a year, household', t: 'money', when: h => h.defMode === 'set' }, { k: 'rothShare', l: 'Share of deferrals going Roth', t: 'pct' }, { k: 'employer', l: 'Employer (pre-tax)', t: 'money' }, { k: 'otherSave', l: 'Other savings a year', t: 'money' }, { k: 'hsa', l: 'HSA-eligible health plan', t: 'check' }, { k: 'hsaCov', l: 'Coverage', t: 'seg', o: [['fam', 'Family'], ['self', 'Self-only']], when: h => h.hsa && h.married }, { k: 'backdoor', l: 'Backdoor Roth IRA', t: 'check' }, { k: 'mega', l: 'After-tax 401(k) to Roth', t: 'check' }, { k: 'offAge', l: 'A year off, at age (optional)', t: 'int', opt: 1 }]],
    ['Saved so far', [{ k: 'preBal', l: 'Pre-tax', t: 'money' }, { k: 'rothBal', l: 'Roth', t: 'money' }, { k: 'taxBal', l: 'Taxable', t: 'money' }]],
    ['In retirement', [{ k: 'target', l: 'Draw pre-tax up to the top of', t: 'seg', o: SEG_LINE, w: 2 }, { k: 'ss', l: 'Social Security, household', t: 'money' }, { k: 'ssStart', l: 'Starting at age', t: 'int' }, { k: 'qcd', l: 'Yearly giving from IRA (from 70½)', t: 'money' }, { k: 'givers', l: 'Giving from', t: 'seg', o: [[1, 'One IRA'], [2, 'Both IRAs']], sp: 1 }]],
    ['Assumptions', [{ k: 'growth', l: 'Growth a year', t: 'pct' }, { k: 'infl', l: 'Inflation', t: 'pct' }, { k: 'heirRate', l: 'Heirs’ tax rate', t: 'pct' }]]] }
};
const fmtIn = (t, v) => v == null || v === '' ? '' : t === 'money' ? Math.round(v).toLocaleString('en-US') : t === 'pct' ? +(v * 100).toFixed(2) + '%' : String(v);
function parseIn(t, s) {
  s = String(s).trim().toLowerCase().replace(/[$,\s]/g, ''); if (s === '') return null;
  if (t === 'pct') { const v = parseFloat(s.replace('%', '')); return isFinite(v) ? clamp(v / 100, 0, 1) : null; }
  let m = 1; if (t === 'money') { if (s.endsWith('k')) { m = 1e3; s = s.slice(0, -1); } else if (s.endsWith('m')) { m = 1e6; s = s.slice(0, -1); } }
  const v = parseFloat(s); if (!isFinite(v)) return null; return t === 'int' ? Math.round(v) : Math.max(0, v * m);
}
function drawerBuild() {
  const door = ST.screen === 'd2' ? 'd2' : 'd1', F = FORMS[door], h = F.h();
  $('#drTitle').textContent = F.title;
  $('#drBody').innerHTML = F.groups.map(([g, fs]) => `<fieldset><legend>${g}</legend>${fs.map(f => {
    const show = (!f.sp || h.married) && (!f.ot || h.stKey === 'OT') && (!f.when || f.when(h)), id = 'f_' + f.k, wide = f.w === 2 || f.t === 'seg' && f.o.length > 2 ? ' w2' : '';
    let c; if (f.t === 'seg') c = `<div class="seg" role="group" aria-label="${f.l}">${f.o.map(([v, n]) => `<button type="button" data-v="${v}" aria-pressed="${h[f.k] === v}">${n}</button>`).join('')}</div>`;
    else if (f.t === 'select') c = `<select id="${id}">${f.o.map(([v, n]) => `<option value="${v}"${h[f.k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
    else if (f.t === 'check') c = `<label class="chk"><input type="checkbox" id="${id}"${h[f.k] ? ' checked' : ''}><span>${f.l}</span></label>`;
    else c = `<input id="${id}" inputmode="decimal" autocomplete="off" value="${fmtIn(f.t, h[f.k])}"${f.opt ? ' placeholder="none"' : ''}>`;
    return `<div class="fld${wide}${show ? '' : ' off'}" data-k="${f.k}">${f.t === 'check' ? '' : `<label for="${id}">${f.l}</label>`}${c}</div>`;
  }).join('')}</fieldset>`).join('');
  if (F.after) $('#drBody').insertAdjacentHTML('afterbegin', F.after.html());
  const all = F.groups.flatMap(g => g[1]), apply = debounce(() => { compute(); redraw(false); if (typeof PV !== 'undefined' && PV.on) pvRefresh(); }, 220);
  const refreshShow = () => all.forEach(f => { const e = $(`#drBody .fld[data-k="${f.k}"]`); if (e) e.classList.toggle('off', !((!f.sp || h.married) && (!f.ot || h.stKey === 'OT') && (!f.when || f.when(h)))); });
  all.forEach(f => {
    const box = $(`#drBody .fld[data-k="${f.k}"]`); if (!box) return;
    if (f.t === 'seg') box.querySelectorAll('button').forEach(b => b.onclick = () => { const v = f.o.find(o => String(o[0]) === b.dataset.v)[0]; h[f.k] = v; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); refreshShow(); apply(); });
    else if (f.t === 'select') box.querySelector('select').onchange = e => { h[f.k] = e.target.value; refreshShow(); apply(); };
    else if (f.t === 'check') box.querySelector('input').onchange = e => { h[f.k] = e.target.checked; refreshShow(); apply(); };
    else { const i = box.querySelector('input'); i.oninput = () => { const v = parseIn(f.t, i.value); if (v != null || f.opt) { h[f.k] = v; apply(); } }; i.onblur = () => { i.value = fmtIn(f.t, h[f.k]); }; }
  });
  if (F.after) F.after.bind($('#drBody'));
}
/* rebuild the drawer's fields after a sample household is picked */
function drawerRefresh() { if (!$('#drawer').hidden) { const sc = $('#drBody').scrollTop; drawerBuild(); $('#drBody').scrollTop = sc; } }
function drawerOpen() { tipHide(true); drawerBuild(); $('#drawer').hidden = false; requestAnimationFrame(() => $('#drawer').classList.add('open')); const f = $('#drBody input,#drBody button'); if (f) f.focus({ preventScroll: true }); }
function drawerClose() { const d = $('#drawer'); if (!d || d.hidden) return; d.classList.remove('open'); setTimeout(() => { if (!d.classList.contains('open')) d.hidden = true; }, RM ? 0 : 420); }
$('#hhBtn').onclick = () => $('#drawer').hidden ? drawerOpen() : drawerClose();
$('#drClose').onclick = drawerClose;

/* ── Big numbers fit their panel ──
   A big figure that would run past its panel (or the window) is set just small enough to fit; figures that fit keep
   their full size. Rechecked whenever the page changes, the window is resized, the fonts load or a move settles. */
const FIT_SEL = '.big:not(.word), .bk .v';
function fitBigNumbers() {
  for (const el of document.querySelectorAll(FIT_SEL)) {
    el.style.fontSize = '';
    const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect();
    if (!b.width || !el.getClientRects().length) continue;
    let room = innerWidth - b.left - 2;
    for (let a = el, i = 0; a && a !== document.body && i < 5; a = a.parentElement, i++) {
      const cs = getComputedStyle(a); if (cs.display.startsWith('inline') || cs.display === 'contents') continue;
      const ab = a.getBoundingClientRect(); room = Math.min(room, ab.right - parseFloat(cs.paddingRight) - b.left);
    }
    if (room > 0 && b.width > room + 0.5) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / b.width * 0.98).toFixed(2) + 'px';
  }
}
(() => {
  let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitBigNumbers); };
  const start = () => {
    new MutationObserver(soon).observe(document.body, { childList: true, characterData: true, subtree: true });
    addEventListener('resize', soon); addEventListener('transitionend', soon, true); addEventListener('animationend', soon, true);
    if (document.fonts) document.fonts.ready.then(soon); soon();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
