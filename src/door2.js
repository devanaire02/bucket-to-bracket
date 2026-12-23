/* ===================== DOOR 2 · Still saving ===================== */

const PRIOS = [['legacy', 'Legacy for my children'], ['early', 'Retire early'], ['charity', 'Giving to charity'], ['lowtax', 'Lowest lifetime tax'], ['hedge', 'Hedge against higher tax rates']];
const rankOf = k => { const i = H2.rank.indexOf(k); return i < 0 ? 0 : i + 1; };
const retTxt = () => Q.retireAge <= Q.age ? 'now' : 'at ' + Q.retireAge;
/* where this year's savings go, weighed by the priorities (unchanged from the earlier version) */
function route(z, q) {
  const tIn = z.rateIn; let out = z.outNext; const heir = q.heirRate, lr = rankOf('legacy'), hr = rankOf('hedge');
  if (lr === 1) out = Math.max(out, heir); else if (lr === 2) out = Math.max(out, (out + heir) / 2); else if (lr === 3) out = Math.max(out, out * .75 + heir * .25);
  out += hr === 1 ? .05 : hr === 2 ? .03 : hr === 3 ? .02 : 0;
  let preShare = tIn > out + .02 ? 1 : (tIn < out - .02 ? 0 : .5);
  if (preShare === 1 && hr === 1) preShare = .7; else if (preShare === 1 && hr === 2) preShare = .85;
  const y0 = saveYear(q, 0, 'today'), y = saveYear(q, 0, 'sweet', preShare >= 1 ? Infinity : y0.preCap * preShare);
  return { pre: y.pre + y.iraPre + q.employer, roth: y.roth + y.iraRoth + y.iraBack + y.mega, hsa: y.hsa, taxable: y.oth, preShare, outEff: out, y };
}
/* the saving path, year by year (unchanged from the earlier version) */
function savePath(q, z, mode) {
  const r = (1 + q.growth) / (1 + q.infl) - 1, rT = (1 + q.growth - .006) / (1 + q.infl) - 1, n = Math.max(0, q.retireAge - q.age), g = x => Math.pow(1 + r, x);
  const off = a => q.offAge != null && a === q.offAge; let Pb = q.preBal, Rb = q.rothBal, Tb = q.taxBal, sw = null; const yrs = [];
  for (let t = 0; t < n; t++) { const age = q.age + t; let y = null, em = 0, pre = 0, roth = 0, hsa = 0, oth = 0;
    if (!off(age)) { em = q.employer;
      if (mode === 'today') y = saveYear(q, t, 'today');
      else { let fut = 0; for (let s = t; s < n; s++) if (!off(q.age + s)) fut += q.employer * g(n - 1 - s);
        let want = Math.max(0, (z.sweet - (Pb * g(n - t) + fut)) / g(n - 1 - t)); if (want < 1) want = 0;
        y = saveYear(q, t, 'sweet', want); if (sw == null && y.pre < y.preCap - 1) sw = age; }
      pre = y.pre + y.iraPre; roth = y.roth + y.iraRoth + y.iraBack + y.mega; hsa = y.hsa; oth = y.oth; }
    /* HSA money counts with Roth: it comes out untaxed for medical costs */
    const saved = (pre + hsa) * z.rateIn; Pb = Pb * (1 + r) + pre + em; Rb = Rb * (1 + r) + roth + hsa; Tb = Tb * (1 + rT) + oth + saved;
    yrs.push({ age, off: off(age), em, pre, roth, hsa, oth, saved, P: Pb, R: Rb, T: Tb, y }); }
  return { yrs, P: Pb, R: Rb, T: Tb, sw, n, start: { P: q.preBal, R: q.rothBal, T: q.taxBal } };
}
let PATHS = null; const paths = () => PATHS || (PATHS = { sweet: savePath(Q, Z, 'sweet'), today: savePath(Q, Z, 'today') });
const _compute = compute; compute = function () { _compute(); PATHS = null; };
const foot2 = () => `${who2()} In today's dollars.`;
const figLine = () => `${ST.ty} figures, checked ${fmtDate(TAX[ST.ty].lastVerified)}.`;

/* ---------- Where you stand: three buckets at retirement, and the sweet spot ---------- */
function drawStand(svg, lev = 4, prev = 4) {
  const S = stage(svg), { W, H, r, k } = S, g0 = G(svg), z = Z, q = Q, ret = q.retireAge;
  const lab = r * 11, vx = W - r * 7.6, bw = vx - lab - r * 1.4, mx = Math.max(z.sweet * 1.25, z.pre, z.roth, z.taxable, q.preBal, q.rothBal, q.taxBal) * 1.04 || 1, X = v => lab + v / mx * bw;
  const rows = [['pre', 'Pre-tax', '401(k), IRA', q.preBal, z.pre, 'g'], ['roth', 'Roth', 'and HSA, tax-free', q.rothBal, z.roth, 'gd'], ['tax', 'Taxable', 'brokerage', q.taxBal, z.taxable, 'gl']];
  const paceH = r * 9, rowsH = H - paceH - r * 3.4, step = rowsH / 3, rh = clamp(step * .42, r * 2.6, r * 6.2), top = r * 2.4 + (step - rh) * .3;
  const bars = G(g0), sweetG = G(g0), paceG = G(g0), vals = G(g0);
  T(g0, lab, r * .9, prev >= 2 || lev >= 2 ? `Projected at ${ret}, in today's dollars` : 'Saved today', r * .9, { cls: 't-mute' });
  rows.forEach(([key, n, sub, today, then, pat], i) => { const y = top + i * step;
    T(g0, 0, y + rh * .45, n, r * 1.2, { w: 600 }); T(g0, 0, y + rh * .45 + r * 1.3, sub, r * .82, { cls: 't-mute' });
    L(g0, lab, y + rh + r * .25, vx - r * 1.4, y + rh + r * .25, { stroke: S.c('--line'), 'stroke-width': k });
    const b = R(bars, lab, y, 0, rh, { fill: S.fill(pat) }); b.dataset.a = X(today) - lab; b.dataset.z = (key === 'pre' ? X(Math.min(then, z.sweet)) : X(then)) - lab;
    if (key === 'pre' && then > z.sweet) { const o = R(sweetG, X(z.sweet), y, X(then) - X(z.sweet), rh, { fill: S.fill('o') }); }
    const vt = T(vals, vx, y + rh * .7, money(today), r * 1.9, { cls: 't-rate' + (key === 'pre' && then > z.sweet ? '' : ' t-gold') }); vt.dataset.a = money(today); vt.dataset.z = money(then);
  });
  // the sweet spot line on the pre-tax row
  const sx = X(z.sweet), yS = top - r * .8, yE = top + rh + r * .8;
  L(sweetG, sx, yS, sx, yE, { stroke: S.c('--ink'), 'stroke-width': 2 * k });
  T(sweetG, sx, yE + r * 1.3, 'Sweet spot ' + money(z.sweet), r * .95, { a: 'middle', w: 600 });
  T(sweetG, sx, yE + r * 2.4, `all drawn at ${pct(q.target)} or less`, r * .78, { a: 'middle', cls: 't-mute' });
  // the yearly pace
  const y0 = saveYear(q, 0, 'today'), lim = y0.preRoom, now = y0.pre, need = q.retireAge <= q.age || !isFinite(z.pacePerYear) ? 0 : Math.max(0, z.pacePerYear), pm = Math.max(now, need, lim) * 1.12 || 1, PX = v => lab + v / pm * bw, py = H - paceH + r * 1.2, ph = r * 1.5;
  T(paceG, 0, py, 'Pre-tax deferrals each year', r * 1.05, { w: 600 });
  [['This year', now, 'g', money(now)], ['Pace for the sweet spot', need, 'gd', q.retireAge <= q.age ? 'No years left' : z.pacePerYear <= 0 ? 'Reached' : money(need)]].forEach(([n, v, pat, t2], i) => { const y = py + r * 1.4 + i * (ph + r * 1.2);
    T(paceG, 0, y + ph * .8, n, r * .9, { cls: 't-mute' }); R(paceG, lab, y, PX(v) - lab, ph, { fill: S.fill(pat) }); T(paceG, vx, y + ph * .95, t2, r * 1.3, { cls: 't-rate' }); });
  const lx = PX(lim); L(paceG, lx, py + r * .8, lx, py + r * 1.4 + 2 * ph + r * 1.6, { stroke: S.c('--ink'), 'stroke-width': k, 'stroke-dasharray': `${3 * k} ${3 * k}` });
  T(paceG, lx + r * .4, py + r * .55, `${money(lim)} limit this year`, r * .78, { cls: 't-mute' });
  svg._tip = tipStand; const hits = G(g0); rows.forEach(([key], i) => hit(hits, 0, top + i * step - r * .6, W, rh + r * 1.6, key)); hit(hits, sx - r * 4, yE + r * .2, r * 8, r * 2.8, 'sweet'); hit(hits, 0, py - r * 1.2, W, paceH - r * .6, 'pace'); bindTips(svg);
  // steps: 1 today, 2 grown to retirement, 3 the sweet spot, 4 the pace
  const setBars = t => [...bars.children].forEach(b => b.setAttribute('width', Math.max(0, +b.dataset.a + (+b.dataset.z - +b.dataset.a) * t)));
  const setVals = on => [...vals.children].forEach(v => v.textContent = on ? v.dataset.z : v.dataset.a);
  setBars(prev >= 2 ? 1 : 0); setVals(prev >= 2); fade(sweetG, prev >= 3, 0); fade(paceG, prev >= 4, 0); fade(bars, prev >= 1, 0); fade(vals, prev >= 1, 0);
  requestAnimationFrame(() => { fade(bars, lev >= 1, 600); fade(vals, lev >= 1, 600); fade(sweetG, lev >= 3, 800); fade(paceG, lev >= 4, 800); });
  const a = prev >= 2 ? 1 : 0, b2 = lev >= 2 ? 1 : 0;
  if (a !== b2) { setVals(false); return tween(1400, t => setBars(a + (b2 - a) * t)).then(() => setVals(b2 === 1)); }
  return new Promise(res => setTimeout(res, prev === lev || RM ? 0 : 800));
}
function tipStand(key) {
  const z = Z, q = Q, d = z.det, ret = q.retireAge, n = Math.max(0, ret - q.age);
  if (key === 'pre') return { k: 'Pre-tax · 401(k) and IRA', t: money(z.pre) + ' at ' + ret, b: [`${money(q.preBal)} today, plus ${money(d.preDef + q.employer)} a year of pre-tax deferrals and employer money, growing ${pct((1 + q.growth) / (1 + q.infl) - 1)} a year after inflation for ${n} years.`, z.pre > z.sweet ? `That's ${money(z.pre - z.sweet)} past the sweet spot. Those dollars come out above your line, at ${pct(z.outNext)} or more.` : `That's ${Math.round(z.pre / z.sweet * 100)}% of the sweet spot: every dollar of it can come out at ${pct(q.target)} or less.`] };
  if (key === 'roth') return { k: 'Roth and HSA · tax-free', t: money(z.roth) + ' at ' + ret, b: [`${money(q.rothBal)} today, plus ${money(d.rothDef)} a year of Roth deferrals.`, 'Comes out tax-free, and doesn\'t count as income for Social Security tax or Medicare premiums.'] };
  if (key === 'tax') return { k: 'Taxable · brokerage', t: money(z.taxable) + ' at ' + ret, b: [`${money(q.taxBal)} today, plus ${money(q.otherSave)} a year of other savings.`, 'Grows 0.6% a year slower than the other two, for the tax on its dividends and interest along the way. Only the gains are taxed when it\'s spent.'] };
  if (key === 'sweet') return { k: 'The sweet spot', t: money(z.sweet), b: [`The most pre-tax money that can come out at ${pct(q.target)} or less, every year from ${ret} to ${q.planAge}, after the standard deduction and the taxed part of Social Security${q.qcd > 0 ? ', plus gifts to charity straight from the IRA from 70½' : ''}.`, `Valued at ${ret}, in today's dollars. Pre-tax dollars past it come out at a higher rate.`] };
  const y0 = saveYear(q, 0, 'today');
  if (Q.retireAge <= Q.age) return { k: 'The yearly pace', t: 'No saving years left', b: ['Retirement age is today’s age in this plan, so there are no years left to save toward the sweet spot.'] };
  return { k: 'The yearly pace', t: z.pacePerYear <= 0 ? 'Reached' : money(z.pacePerYear) + ' a year', b: [z.pacePerYear <= 0 ? 'Today\'s pre-tax balance and employer money already grow to the sweet spot. More pre-tax would land above your line.' : `About ${money(z.pacePerYear)} a year of pre-tax saving, on top of your employer's ${money(q.employer)}, grows to the sweet spot by ${ret}.`, `This year you defer ${money(y0.pre)} pre-tax, with ${money(y0.preRoom)} of pre-tax room. Anything past the pace can go Roth.`] };
}
function panelStand() {
  const z = Z, q = Q, y0 = saveYear(q, 0, 'today');
  $('#d2sPanel').innerHTML = `
    <div><p class="pk">Sweet spot for pre-tax money</p><p class="big">${money(z.sweet)}</p><p class="sub">all drawn at ${pct(q.target)} or less, ages ${q.retireAge} to ${q.planAge}</p></div>
    <div class="facts">
      <div><small>Pre-tax at ${q.retireAge}</small><b style="color:${z.pre > z.sweet ? 'var(--irs)' : 'var(--gold)'}">${money(z.pre)}</b><span>${Math.round(z.pre / (z.sweet || 1) * 100)}% of the sweet spot</span></div>
      <div><small>Pace a year</small><b>${q.retireAge <= q.age ? '—' : z.pacePerYear <= 0 ? 'Reached' : money(z.pacePerYear)}</b><span>${q.retireAge <= q.age ? 'no saving years left' : z.pacePerYear <= 0 ? 'more pre-tax lands above your line' : z.pacePerYear > y0.preRoom ? `over this year's ${money(y0.preRoom)} limit` : `within this year's ${money(y0.preRoom)} limit`}</span></div>
      <div><small>Required at ${z.rmdAge}</small><b>${money(z.rmd)}</b><span>if left alone: the ${pct(z.rmdBr)} bracket</span></div>
      <div><small>Roth at ${q.retireAge}</small><b style="color:var(--gold)">${money(z.roth)}</b></div>
    </div>
    <div class="rule"></div>
    <p class="note">${z.pre <= z.sweet ? `On pace for ${Math.round(z.pre / (z.sweet || 1) * 100)}% of the sweet spot, so more pre-tax money still comes out at ${pct(q.target)} or less.` : `Past the sweet spot by ${money(z.pre - z.sweet)}. Those dollars come out above your ${pct(q.target)} line, starting with required withdrawals at ${z.rmdAge}.`}</p>
    <p class="pfoot">${foot2()}</p>`;
}
const D2S = screen('d2', {
  name: 'Where you stand', id: 'd2s',
  page: `<div class="head"><div><h2 id="d2sTitle"></h2><p class="lead" id="d2sLead"></p></div></div>
    <div class="art"><svg id="d2sSvg" aria-label="Your savings at retirement against the sweet spot"></svg></div>
    <div class="legend" id="d2sLegend"></div><p class="foot" id="d2sFoot"></p>`,
  render(animate, replay) {
    const z = Z, q = Q;
    $('#d2sTitle').innerHTML = q.retireAge <= q.age ? 'Already at retirement age: <em>nothing left to save toward.</em>' : z.pre > z.sweet ? `More pre-tax than you can draw <em>at <b>${pct(q.target)}</b> or less.</em>` : `Room for more pre-tax <em>at <b>${pct(q.target)}</b> or less.</em>`;
    $('#d2sLead').textContent = `${q.retireAge <= q.age ? 'Each bucket as it stands today.' : `Each bucket grows from today to ${q.retireAge}.`} The dark line is the sweet spot: the most pre-tax money you could take out or convert at ${pct(q.target)} or less, from ${q.retireAge} to ${q.planAge}.`;
    $('#d2sLegend').innerHTML = `<span>${patSw('g')}Pre-tax</span><span>${patSw('gd')}Roth and HSA</span><span>${patSw('gl')}Taxable</span>${z.pre > z.sweet ? `<span>${patSw('o')}Past the sweet spot</span>` : ''}<span>${lineSw(pageVar('--ink'))}Sweet spot</span><span class="hint">Click any part to see what it means</span>`;
    $('#d2sFoot').innerHTML = `${figLine()} Limits and catch-ups follow each person's age, year by year. · ${LEGAL}`;
    panelStand();
    requestAnimationFrame(() => drawStand($('#d2sSvg'), 4, animate ? 1 : replay ? 3 : 4));
  },
  pic: drawStand,
  steps: [
    { rail: 'Today', t: () => 'Three buckets, <em>three ways to be taxed.</em>', lev: 1, nums: () => [['Pre-tax today', money(Q.preBal), 'g'], ['Roth today', money(Q.rothBal), ''], ['Taxable today', money(Q.taxBal), '']] },
    { rail: `At retirement`, t: () => `By ${Q.retireAge}, <em>if you keep saving as you do.</em>`, lev: 2, nums: () => [[`Pre-tax at ${Q.retireAge}`, money(Z.pre), 'g'], [`Roth at ${Q.retireAge}`, money(Z.roth), '']] },
    { rail: 'Sweet spot', t: () => Z.pre > Z.sweet ? `The sweet spot is ${money(Z.sweet)}. <em>Past it, dollars come out higher.</em>` : `The sweet spot is ${money(Z.sweet)}. <em>You're on pace for ${Math.round(Z.pre / (Z.sweet || 1) * 100)}% of it.</em>`, lev: 3, nums: () => [['Sweet spot', money(Z.sweet), 'g'], ...(Z.pre > Z.sweet ? [['Past it', money(Z.pre - Z.sweet), 'c']] : [])] },
    { rail: 'The pace', t: () => Q.retireAge <= Q.age ? 'Already at retirement age: <em>no saving years left.</em>' : Z.pacePerYear <= 0 ? 'Pre-tax is already on pace. <em>The next dollar can go Roth.</em>' : `About ${money(Z.pacePerYear)} a year of pre-tax <em>lands on the sweet spot.</em>`, lev: 4, nums: () => [['Pace a year', Q.retireAge <= Q.age ? '—' : Z.pacePerYear <= 0 ? 'Reached' : money(Z.pacePerYear), 'g'], ['Deferred this year', money(saveYear(Q, 0, 'today').pre), '']] }]
});

/* ---------- Rate in, rate out ---------- */
const fitSize = (txt, size, room) => Math.max(size * .7, Math.min(size, room / Math.max(1, tw(txt, size)) * size));
function miniStair(g, S, x0, y0, w, h, o) {
  const { r, k } = S, br = TAX[ST.ty][Q.filing].br, edges = [0, ...br, Infinity], X = v => x0 + v / o.max * w, yB = y0 + h, Y = rt => yB - rt / .46 * h;
  const fillG = G(g), ghostG = G(g), mark = G(g);
  RATES.forEach((rt, i) => { const lo = edges[i], hi = Math.min(edges[i + 1], o.max); if (lo >= o.max) return; const a = X(lo), z = X(hi);
    const f1 = Math.min(hi, o.at); if (f1 > lo) { const zz = X(f1); R(fillG, a, Y(rt), zz - a, yB - Y(rt), { fill: S.fill('f') }); if (o.st) R(fillG, a, Y(rt + o.st), zz - a, Y(rt) - Y(rt + o.st), { fill: S.fill('s') }); R(fillG, a, y0, zz - a, Y(rt + o.st) - y0, { fill: S.fill('g'), opacity: .55 }); }
    if (hi > o.at) { const yy = Y(rt), inBox = yy > y0 - r * .5 && yy < y0 + r * 5.2, aa = Math.max(X(Math.max(lo, o.at)), inBox ? X(o.at) + r * 13 : -1e9); if (aa < z) el('path', { d: `M${aa} ${yy}L${z} ${yy}`, stroke: S.c('--ghost'), 'stroke-width': 1.2 * k, 'stroke-dasharray': `${4 * k} ${3 * k}` }, ghostG); }
    const lx = (a + z) / 2, ly = Y(rt + o.st) - r * .6, mx0 = X(o.at), hit = lx + r * 1.6 > mx0 && lx - r * 1.6 < mx0 + r * 13 && ly > y0 - r * .5 && ly - r * 1.2 < y0 + r * 5.2;
    if (z - a > r * 2.6 && !hit) T(rt <= o.rate ? fillG : ghostG, lx, ly, pct(rt), r * 1.25, { a: 'middle', cls: 't-rate' + (lo >= o.at ? ' t-ghost' : '') }); });
  let top = `M${X(0)} ${yB}`; RATES.forEach((rt, i) => { const lo = edges[i], hi = Math.min(edges[i + 1], o.at); if (hi <= lo) return; top += `L${X(lo)} ${Y(rt + o.st)}L${X(hi)} ${Y(rt + o.st)}`; }); el('path', { d: top, fill: 'none', stroke: S.c('--fe'), 'stroke-width': 1.5 * k }, fillG);
  L(g, x0, yB, x0 + w, yB, { stroke: S.c('--ink'), 'stroke-width': 1.1 * k });
  const span = o.lim - x0; T(g, x0, yB + r * 3.1, o.title, fitSize(o.title, r * 1.05, span), { w: 600 }); T(g, x0, yB + r * 4.5, o.sub, fitSize(o.sub, r * .88, span), { cls: 't-mute' });
  const mx = X(o.at); L(mark, mx, y0 - r * .2, mx, yB, { stroke: S.c('--ink'), 'stroke-width': 1.8 * k });
  const lab = `${pct(o.rate)} federal${o.st ? ' + ' + pct(o.st) + ' ' + o.stName : o.stName ? ', ' + o.stName + ' 0%' : ''}`;
  T(mark, mx + r * .6, y0 + r * 1.1, 'Your top dollar', r * .85, { cls: 't-mute' }); T(mark, mx + r * .6, y0 + r * 3.1, pct(o.rate + o.st), r * 2.1, { cls: 't-rate' }); { const room = o.lim - mx - r * 1.2; if (tw(lab, r * .82) <= room || !o.st) T(mark, mx + r * .6, y0 + r * 4.6, lab, fitSize(lab, r * .82, room), { cls: 't-mute' }); else { T(mark, mx + r * .6, y0 + r * 4.6, `${pct(o.rate)} federal`, r * .82, { cls: 't-mute' }); T(mark, mx + r * .6, y0 + r * 5.7, `+ ${pct(o.st)} ${o.stName}`, fitSize(`+ ${pct(o.st)} ${o.stName}`, r * .82, room), { cls: 't-mute' }); } }
  T(g, x0 + w, yB + r * 1.5, 'Taxable income →', r * .8, { a: 'end', cls: 't-mute' });
  return { mx, my: y0 - r * .2, g };
}
function drawRate(svg, lev = 3, prev = 3) {
  const S = stage(svg), { W, H, r, k } = S, g0 = G(svg), d = Z.det, lt = d.levelTax;
  const top = r * 3.8, sh = Math.max(H * .3, Math.min(H * .6, H - r * 19.6)), w = W * .43, max = Math.max(d.wageTI, lt.ordTaxable) * 1.32;
  const left = G(g0), right = G(g0), arc = G(g0), bar = G(g0);
  const a = miniStair(left, S, 0, top, w, sh, { at: d.wageTI, max, st: Z.stIn, stName: Q.st.ord > 0 ? Q.st.name : '', rate: Z.fedIn, lim: W - w - r * 1.2, title: 'While you work', sub: `Taxable pay ${money(d.wageTI)}, after ${money(d.preDef)} of pre-tax deferrals` });
  const b = miniStair(right, S, W - w, top, w, sh, { at: lt.ordTaxable, max, st: Z.outNext - Z.outNextFed, stName: Q.st.ord > 0 ? Q.st.name : '', rate: Z.outNextFed, lim: W, title: `From ${Q.retireAge}, drawing the projected ${money(Z.pre)} evenly`, sub: `Taxable income ${money(lt.ordTaxable)} a year, Social Security included` });
  const p = el('path', { d: `M${a.mx} ${a.my}C${a.mx + (b.mx - a.mx) * .35} ${a.my - r * 3.2} ${b.mx - (b.mx - a.mx) * .35} ${b.my - r * 3.2} ${b.mx} ${b.my}`, fill: 'none', stroke: S.c('--mi'), 'stroke-width': 1.6 * k, pathLength: 1, 'stroke-dasharray': '1 1' }, arc);
  T(arc, (a.mx + b.mx) / 2, Math.min(a.my, b.my) - r * 2.9, 'the same dollar, in and out', r * .95, { a: 'middle', cls: 't-gold', w: 600 });
  // the pre-tax bucket at retirement against the sweet spot
  const by = top + sh + r * 8.9, bh = r * 2.6, dmax = Math.max(Z.pre, Z.sweet) * 1.24, BX = v => v / dmax * W;
  T(bar, 0, by - r * 1.6, `Your pre-tax bucket at ${Q.retireAge}`, r * 1.05, { w: 600 });
  R(bar, 0, by, W, bh, { fill: 'none', stroke: S.c('--line'), 'stroke-width': k });
  const inS = Math.min(Z.pre, Z.sweet); R(bar, 0, by, BX(inS), bh, { fill: S.fill('g') });
  if (Z.pre > Z.sweet) R(bar, BX(Z.sweet), by, BX(Z.pre) - BX(Z.sweet), bh, { fill: S.fill('o') });
  else R(bar, BX(Z.pre), by, BX(Z.sweet) - BX(Z.pre), bh, { fill: 'none', stroke: S.c('--ghost'), 'stroke-dasharray': `${4 * k} ${3 * k}`, 'stroke-width': 1.2 * k });
  const sx = BX(Z.sweet); L(bar, sx, by - r * .8, sx, by + bh + r * .8, { stroke: S.c('--ink'), 'stroke-width': 2 * k });
  // the sweet spot's two lines sit left of its mark; when the mark is too near the left edge for them (a bucket far past
  // the sweet spot), they start at the edge instead, and the "past it" lines move right to clear them
  const swT = 'Sweet spot ' + money(Z.sweet), swS = `every dollar drawn at ${pct(Q.target)} or less, ages ${Q.retireAge} to ${Q.planAge}`;
  const swW = Math.max(tw(swT, r * 1.05), tw(swS, r * .85)), swLeft = swW <= sx - r * .6, swX = swLeft ? sx - r * .6 : 0, swA = swLeft ? 'end' : 'start';
  const pastX = swLeft ? sx + r * .6 : Math.max(sx + r * .6, swW + r * 1.4);
  T(bar, swX, by + bh + r * 2.2, swT, r * 1.05, { a: swA, w: 600 });
  T(bar, swX, by + bh + r * 3.7, swS, r * .85, { a: swA, cls: 't-mute' });
  const px = BX(Z.pre); T(bar, px + r * .6, by + r * 1.05, 'Projected', r * .8, { cls: 't-mute' }); T(bar, px + r * .6, by + r * 2.25, money(Z.pre), r * 1.2, { cls: 't-rate' });
  if (Z.pre > Z.sweet) { T(bar, pastX, by + bh + r * 2.2, `${money(Z.pre - Z.sweet)} past it`, r * .85, { cls: 't-irs', w: 600 }); T(bar, pastX, by + bh + r * 3.7, `comes out at ${pct(Z.outNext)} or more`, r * .85, { cls: 't-irs' }); }
  const tx = BX(Q.preBal); L(bar, tx, by, tx, by + bh, { stroke: S.c('--ink'), 'stroke-width': k, 'stroke-dasharray': `${2 * k} ${2 * k}` }); { const tt = 'today ' + money(Q.preBal), tl = tw(tt, r * .8); T(bar, tx < tl / 2 ? 0 : tx + tl / 2 > W ? W : tx, by - r * .5, tt, r * .8, { a: tx < tl / 2 ? 'start' : tx + tl / 2 > W ? 'end' : 'middle', cls: 't-mute' }); }
  // stages: 1 going in, 2 coming out, 3 the sweet spot
  fade(left, prev >= 1, 0); fade(right, prev >= 2, 0); fade(bar, prev >= 3, 0); p.style.strokeDashoffset = prev >= 2 ? 0 : 1; arc.style.opacity = prev >= 2 ? 1 : 0;
  requestAnimationFrame(() => requestAnimationFrame(() => { fade(left, lev >= 1, 900); fade(right, lev >= 2, 900); fade(bar, lev >= 3, 900); arc.style.transition = RM ? 'none' : 'opacity .6s'; arc.style.opacity = lev >= 2 ? 1 : 0; p.style.transition = RM ? 'none' : 'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1) .35s'; p.style.strokeDashoffset = lev >= 2 ? 0 : 1; }));
  svg._tip = tipRate; const hits = G(g0); hit(hits, 0, top - r * 1.5, w, sh + r * 6.4, 'in'); hit(hits, W - w, top - r * 1.5, w, sh + r * 6.4, 'out'); hit(hits, 0, by - r * 2.6, W, bh + r * 7, 'bucket'); bindTips(svg);
  return new Promise(res => setTimeout(res, prev === lev || RM ? 0 : 1300));
}
function tipRate(key) {
  const z = Z, q = Q, d = z.det, T2 = TAX[q.ty][q.filing], st = q.st;
  if (key === 'in') return { k: 'Going in · while you work', t: pct(z.rateIn) + ' skipped', b: [`Taxable pay is ${usd(d.wageTI)}: ${usd(q.wages)} of pay, less ${usd(d.preDef)} of pre-tax deferrals and the ${usd(T2.std)} standard deduction.`, `Its top dollar sits in the ${pct(z.fedIn)} bracket, so each pre-tax dollar skips ${pct(z.fedIn)} federal${z.stIn > 0 ? ` and ${pct(z.stIn)} ${st.name}` : st.ord > 0 ? `. ${st.name} doesn't allow the deduction, so its tax isn't skipped` : ''}.`] };
  if (key === 'out') { const L2 = d.levelTax; return { k: `Coming out · from ${q.retireAge}`, t: pct(z.outNext) + ' paid', b: [`Drawing the projected ${money(z.pre)} evenly from ${q.retireAge} to ${q.planAge} is about ${money(z.levelW)} a year. With Social Security, taxable income is ${usd(L2.ordTaxable)}.`, `The next dollar lands in the ${pct(z.outNextFed)} bracket${z.outNext > z.outNextFed ? ` and pays ${pct(z.outNext - z.outNextFed)} to ${st.name}` : st.ord > 0 ? `, and ${st.name} doesn't tax it` : ''}.`] }; }
  return tipStand('pre');
}
function panelRate() {
  const z = Z, q = Q, st = q.st;
  $('#d2rPanel').innerHTML = `
    <div class="pair"><div><p class="pk">Rate in</p><p class="big mid">${pct(z.rateIn)}</p><p class="sub">skipped today: ${pct(z.fedIn)} federal${z.stIn > 0 ? ' + ' + pct(z.stIn) + ' ' + st.name : ''}</p></div>
      <div><p class="pk">Rate out</p><p class="big mid">${pct(z.outNext)}</p><p class="sub">next dollar at ${q.retireAge}${z.outNext > z.outNextFed ? ', state included' : ': federal only'}</p></div></div>
    <div class="rule"></div>
    <div><p class="pk">Sweet spot for pre-tax money</p><p class="big">${money(z.sweet)}</p><p class="sub">Projected at ${q.retireAge}: ${money(z.pre)}, ${Math.round(z.pre / (z.sweet || 1) * 100)}% of it</p></div>
    <div class="split"><p class="pk">$1,000 deferred today, to spend at ${q.retireAge}</p><div class="keys"><div><small>pre-tax, tax saved invested</small><b style="color:var(--gold)">${usd(z.pre1k)}</b></div><div><small>Roth</small><b>${usd(z.roth1k)}</b></div></div></div>
    <p class="note">${z.life ? `A year with no paycheck (a job change, a sabbatical, retiring early) opens room to convert ${usd(z.life.amt22)} at about ${pct(z.life.tax22 / z.life.amt22)} overall.` : ''}</p>
    <p class="pfoot">${foot2()}</p>`;
}
const D2R = screen('d2', {
  name: 'Rate in, rate out', id: 'd2r',
  page: `<div class="head"><div><h2 id="d2rTitle"></h2><p class="lead" id="d2rLead"></p></div></div>
    <div class="art tall"><svg id="d2rSvg" aria-label="Tax on a pre-tax dollar going in and coming out"></svg></div>
    <div class="legend" id="d2rLegend"></div><p class="foot" id="d2rFoot"></p>`,
  render(animate, replay) {
    const z = Z, q = Q, st = q.st;
    $('#d2rTitle').innerHTML = z.rateIn > z.outNext + .005 ? `Skip <b>${pct(z.rateIn)}</b> today, <em>pay about <b>${pct(z.outNext)}</b> later.</em>` : z.rateIn < z.outNext - .005 ? `Skip <b>${pct(z.rateIn)}</b> today, <em>but pay about <b>${pct(z.outNext)}</b> later.</em>` : `Skip ${pct(z.rateIn)} today, <em>pay about the same later.</em>`;
    $('#d2rLead').textContent = `A pre-tax dollar skips tax at your top rate while you work and pays tax at your rate in retirement.${z.stIn > 0 && st.retireExempt ? ` In ${st.name} the gap is wider: the state taxes your pay but not what you draw.` : st.ord > 0 && !z.stIn ? ` ${st.name} taxes pay that goes into a 401(k), so only federal tax is skipped going in.` : ''}`;
    $('#d2rLegend').innerHTML = `<span>${patSw('g')}Yours</span><span>${patSw('f')}Federal tax</span>${st.ord > 0 ? `<span>${patSw('s')}${st.name} tax</span>` : ''}<span>${patSw('x')}Room not used</span>${z.pre > z.sweet ? `<span>${patSw('o')}Past the sweet spot</span>` : ''}<span class="hint">Click any part to see what it means</span>`;
    $('#d2rFoot').innerHTML = `${figLine()} Today's dollars. · ${LEGAL}`;
    panelRate();
    requestAnimationFrame(() => drawRate($('#d2rSvg'), 3, animate ? 0 : replay ? 2 : 3));
  },
  pic: drawRate,
  steps: [
    { rail: 'Going in', t: () => `While you work, each pre-tax dollar <em>skips ${pct(Z.rateIn)}.</em>`, lev: 1, nums: () => [['Rate in', pct(Z.rateIn), 'c'], ['Taxable pay', money(Z.det.wageTI), '']] },
    { rail: 'Coming out', t: () => `In retirement, the same dollar <em>pays about ${pct(Z.outNext)}.</em>`, lev: 2, nums: () => [['Rate out', pct(Z.outNext), 'c'], ['Drawn a year', money(Z.levelW), '']] },
    { rail: 'Sweet spot', t: () => `Pre-tax up to ${money(Z.sweet)} <em>comes out at ${pct(Q.target)} or less.</em>`, lev: 3, nums: () => [['Sweet spot', money(Z.sweet), 'g'], [`Projected at ${Q.retireAge}`, money(Z.pre), Z.pre > Z.sweet ? 'c' : '']] }]
});

/* ---------- Saving path: what goes in each year, and what it grows to ---------- */
const PT = { mode: 'sweet' };
const PATH_PARTS = [['em', 'Employer money', 'gv'], ['pre', 'Pre-tax: 401(k) and IRA', 'g'], ['roth', 'Roth: 401(k), IRA, after-tax', 'gd'], ['hsa', 'HSA', 'gh'], ['oth', 'Taxable savings', 'gl'], ['saved', 'Tax saved by pre-tax, invested', 'x']];
const BAL2 = [['P', 'Pre-tax', 'g'], ['R', 'Roth and HSA', 'gd'], ['T', 'Taxable', 'gl']];
function drawPath(svg, lev = 2, prev = 2) {
  const S = stage(svg), { W, H, r, k } = S, g0 = G(svg), q = Q, z = Z, ps = paths(), p = ps[PT.mode], n = p.n;
  if (!n) { T(g0, W / 2, H / 2, 'Already at retirement age: nothing left to save toward.', r * 1.2, { a: 'middle', cls: 't-mute' }); return Promise.resolve(); }
  const mL = r * 4.6, mR = r * 7.8, Wp = W - mL - mR, bw = Wp / n, XL = i => mL + bw * i, XC = i => mL + bw * (i + .5);
  const t = r * 2.4, mid = H * .52, b2 = mid + r * 4.2, bot = H - r * 2.2;
  let topMx = 0, barMx = 0; [ps.sweet, ps.today].forEach(pp => { topMx = Math.max(topMx, pp.start.P + pp.start.R + pp.start.T); pp.yrs.forEach(y => { topMx = Math.max(topMx, y.P + y.R + y.T); barMx = Math.max(barMx, y.em + y.pre + y.roth + y.hsa + y.oth + y.saved); }); });
  const sweetIn = z.sweet <= topMx * 1.6; if (sweetIn) topMx = Math.max(topMx, z.sweet); topMx = niceMax(topMx * 1.04); barMx = niceMax(barMx * 1.06 || 1);
  const Yt = v => mid - (mid - t) * v / topMx, Yb = v => bot - (bot - b2) * v / barMx;
  const ax = G(g0), top = G(g0), bars = G(g0), marks = G(g0);
  [[topMx, Yt], [barMx, Yb]].forEach(([mx, Y]) => { for (let j = 0; j <= 2; j++) { const v = mx * j / 2, y = Y(v); L(ax, mL, y, W - mR, y, { stroke: j ? S.c('--line') : S.c('--ink'), 'stroke-width': (j ? 1 : 1.1) * k }); T(ax, mL - r * .5, y + r * .3, money(v), r * .76, { a: 'end', cls: 't-mute' }); } });
  T(ax, mL, t - r * .9, 'What it grows to', r * 1, { w: 600 }); T(ax, mL, b2 - r * .9, 'What goes in each year', r * 1, { w: 600 });
  const step = n > 24 ? 5 : n > 12 ? 2 : 1; p.yrs.forEach((y, i) => { if ((y.age - q.age) % step && i !== n - 1) return; T(ax, XC(i), bot + r * 1.3, y.age, r * .76, { a: 'middle', cls: 't-mute' }); });
  T(ax, mL - r * .5, bot + r * 1.3, 'age', r * .76, { a: 'end', cls: 't-mute' });
  p.yrs.forEach((y, i) => { if (y.off) { R(ax, XL(i), t, bw, bot - t, { fill: S.c('--plate') }); T(ax, XC(i), t - r * .2, 'Year off', r * .76, { a: 'middle', cls: 't-mute' }); } });
  // balances, pre-tax at the bottom, with their end values at the right
  const pts = [p.start, ...p.yrs], xs = [mL, ...p.yrs.map((_, i) => mL + bw * (i + 1))]; let base = pts.map(() => 0);
  BAL2.forEach(([key, name, pat]) => { const tp = pts.map((pt, i) => base[i] + pt[key]); let d = `M${xs[0]} ${Yt(tp[0])}`; for (let i = 1; i < xs.length; i++) d += `L${xs[i]} ${Yt(tp[i])}`; let edge = d; for (let i = xs.length - 1; i >= 0; i--) d += `L${xs[i]} ${Yt(base[i])}`;
    el('path', { d: d + 'Z', fill: S.fill(pat) }, top); el('path', { d: edge, fill: 'none', stroke: S.c('--mi'), 'stroke-width': k }, top);
    const end = pts[pts.length - 1][key]; if (end > topMx * .04) { const ym = Yt(base[base.length - 1] + end / 2); T(top, W - mR + r * .6, ym - r * .1, name, r * .76, { cls: 't-mute' }); T(top, W - mR + r * .6, ym + r * 1, money(end), r * .95, { w: 600, cls: 't-gold' }); }
    base = tp; });
  if (sweetIn) { const y = Yt(z.sweet), txt = `Sweet spot for pre-tax, ${money(z.sweet)}`, swx = PT.mode === 'sweet' && p.sw != null && p.sw > q.age ? XL(p.sw - q.age) : -1; let lx = mL + r * .5; if (swx > lx - r && swx < lx + tw(txt, r * .9) + r) lx = swx + r * .6; L(top, mL, y, W - mR, y, { stroke: S.c('--ink'), 'stroke-width': 1.6 * k, 'stroke-dasharray': `${6 * k} ${4 * k}` }); const st2 = T(marks, lx, y - r * .5, txt, r * .9, { w: 600 }); st2.setAttribute('stroke', S.c('--plate')); st2.setAttribute('stroke-width', 4 * k); st2.setAttribute('paint-order', 'stroke'); }
  // what goes in each year
  p.yrs.forEach((y, i) => { let acc = 0; PATH_PARTS.forEach(([key, , pat]) => { const v = y[key]; if (v < 1) return; R(bars, XC(i) - bw * .36, Yb(acc + v), bw * .72, Yb(acc) - Yb(acc + v), { fill: S.fill(pat) }); acc += v; L(bars, XC(i) - bw * .36, Yb(acc), XC(i) + bw * .36, Yb(acc), { stroke: S.c('--plate'), 'stroke-width': 2.4 * k }); }); });
  T(bars, W - mR, b2 - r * .9, `Saving stops at ${q.retireAge}`, r * .8, { a: 'end', cls: 't-mute' });
  // the switch to Roth, and where limits change with age
  if (PT.mode === 'sweet' && p.sw != null && p.sw > q.age) { const x = XL(p.sw - q.age); L(marks, x, t - r * .4, x, bot, { stroke: S.c('--ink'), 'stroke-width': 1.2 * k, 'stroke-dasharray': `${4 * k} ${4 * k}` }); T(marks, x + r * .5, t + r * .9, `${p.sw}: pre-tax is on pace, deferrals switch to Roth`, r * .85, { w: 600 }); }
  { const ev = []; people(q).forEach(pp => { const tag = pp.who === 'you' ? '' : 'Spouse ', add = (a, txt) => { const i = a - pp.age; if (i > 0 && i < n) ev.push({ i, txt: tag + txt }); };
      if (pp.pay > 0) { add(50, '50: catch-up'); add(60, '60–63: larger catch-up'); add(64, '64: catch-up steps back'); }
      if (q.hsa && (pp.who === 'you' || (q.filing === 'MFJ' && q.hsaCov !== 'self'))) add(55, '55: HSA catch-up'); });
    ev.sort((a, b) => a.i - b.i); let end = -1e9;
    ev.forEach(e => { const x = XL(e.i); L(marks, x, b2 - r * .2, x, bot, { stroke: S.c('--ghost'), 'stroke-width': k, 'stroke-dasharray': `${2 * k} ${3 * k}` });
      const w = tw(e.txt, r * .74); let tx = x + r * .3, an = 'start'; if (tx + w > W - mR) { tx = x - r * .3; an = 'end'; } const lo = an === 'start' ? tx : tx - w;
      if (lo > end + r * .6) { T(marks, tx, b2 + r * .5, e.txt, r * .74, { a: an, cls: 't-mute' }); end = lo + w; } }); }
  svg._tip = key => tipPath(+key.slice(1)); const hits = G(g0); p.yrs.forEach((y, i) => hit(hits, XL(i), t, bw, bot - t, 'y' + i)); svg._hover = true; bindTips(svg);
  // steps: 1 what goes in, 2 what it grows to
  const cb = S.clip('b', 0, 0, prev >= 1 ? W : mL, H), ct = S.clip('t', 0, 0, prev >= 2 ? W : mL, H); bars.setAttribute('clip-path', cb); top.setAttribute('clip-path', ct);
  fade(marks, prev >= 2, 0); requestAnimationFrame(() => fade(marks, lev >= 2, 700));
  const grow = (nn, c) => { const a = prev >= nn ? W : mL, zz = lev >= nn ? W : mL; return a === zz ? Promise.resolve() : tween(1500, u => S.clips[c].setAttribute('width', a + (zz - a) * u)); };
  return grow(1, 'b').then(() => grow(2, 't'));
}
function tipPath(i) {
  const p = paths()[PT.mode], y = p.yrs[i], d = y.y, z = Z;
  if (y.off) return { k: `Age ${y.age} · a year off`, t: 'No paycheck', b: [`Nothing is saved this year. With no pay, there's room to convert about ${money(z.life.amt22)} to Roth at about ${pct(z.life.tax22 / z.life.amt22)} overall.`] };
  const row = (n, v) => v > 1 ? `<b>${n}:</b> ${money(v)}` : '';
  const lim = d.R.ps.filter(x => x.plan).map(x => `${x.who === 'you' ? 'you' : 'spouse'} ${money(x.base + x.cu)}${x.cu ? (x.age >= 60 && x.age <= 63 ? ' (60–63 catch-up)' : ' (with catch-up)') : ''}`).join(', ');
  return { k: `Age ${y.age}`, t: money(y.em + y.pre + y.roth + y.hsa + y.oth) + ' saved', b: [[row('Pre-tax deferrals', d.pre), row('Deductible IRA', d.iraPre), row('Employer money', y.em), row('Roth deferrals', d.roth), row('Roth IRA', d.iraRoth), row('Backdoor Roth IRA', d.iraBack), row('After-tax 401(k), to Roth', d.mega), row('HSA', d.hsa), row('Taxable', d.oth), row('Tax saved, invested', y.saved)].filter(Boolean).join('<br>'), lim ? `401(k) limit: ${lim}.` : '', `By year end: pre-tax ${money(y.P)}, Roth ${money(y.R)}, taxable ${money(y.T)}.`] };
}
function pathHead() {
  const q = Q, p = paths()[PT.mode];
  if (q.retireAge <= q.age) return 'Already at retirement age: <em>nothing left to save toward.</em>';
  if (PT.mode === 'today') return q.rothShare >= 1 ? 'Today, every deferral goes Roth.' : q.rothShare <= 0 ? `Today, pre-tax every year <em>until ${q.retireAge}.</em>` : `Today, ${Math.round((1 - q.rothShare) * 100)}% pre-tax, <em>${Math.round(q.rothShare * 100)}% Roth.</em>`;
  if (p.sw == null) return `Pre-tax every year <em>until ${q.retireAge}.</em>`; if (p.sw === q.age) return 'Pre-tax is on pace. <em>The next dollar goes Roth.</em>';
  return `Pre-tax through ${p.sw - 1}, <em>then the same dollars go Roth.</em>`;
}
function panelPath() {
  const q = Q, z = Z, ps = paths(), p = ps[PT.mode], o = ps[PT.mode === 'sweet' ? 'today' : 'sweet'], ret = q.retireAge, tot = p.P + p.R + p.T || 1, y0 = saveYear(q, 0, 'today');
  const done = q.retireAge <= q.age, sw = done ? 'Retired' : PT.mode === 'today' ? (q.rothShare >= 1 ? 'Roth today' : q.rothShare <= 0 ? 'Never' : 'Split today') : p.sw == null ? `Not before ${ret}` : p.sw === q.age ? 'Now' : `At ${p.sw}`;
  const swSub = done ? 'no saving years left in this plan' : PT.mode === 'today' ? `${money(y0.pre)} pre-tax, ${money(y0.roth)} Roth this year` : p.sw == null ? (p.P < z.sweet - 1000 ? `even all pre-tax lands ${money(z.sweet - p.P)} short` : 'pre-tax fills it right at retirement') : `about ${p.sw - q.age} year${p.sw - q.age === 1 ? '' : 's'} of pre-tax, then Roth`;
  const dl = (a, c) => { const v = a - c; return Math.abs(v) < 1000 ? '' : `${v > 0 ? '+' : '−'}${money(Math.abs(v))} vs ${PT.mode === 'sweet' ? 'today\'s mix' : 'the sweet-spot path'}`; };
  $('#d2pPanel').innerHTML = `
    <div><p class="pk">Switch deferrals to Roth</p><p class="big mid${sw.length > 8 ? ' word' : ''}">${sw}</p><p class="sub">${swSub}</p></div>
    <div class="facts">
      <div><small>Pre-tax at ${ret}</small><b style="color:${p.P > z.sweet + 1500 ? 'var(--irs)' : 'var(--gold)'}">${money(p.P)}</b><span>${Math.abs(p.P - z.sweet) < 1500 ? 'on the sweet spot' : p.P < z.sweet ? money(z.sweet - p.P) + ' under the sweet spot' : money(p.P - z.sweet) + ' past it'}</span></div>
      <div><small>Roth and HSA at ${ret}</small><b style="color:var(--gold)">${money(p.R)}</b><span>${Math.round(p.R / tot * 100)}% of the total ${dl(p.R, o.R)}</span></div>
      <div><small>Taxable at ${ret}</small><b>${money(p.T)}</b><span>${Math.round(p.T / tot * 100)}% of the total</span></div>
      <div><small>All three</small><b>${money(tot)}</b></div>
    </div>
    <div class="rule"></div>
    <p class="note">The same dollars are saved on both paths. Only the tax treatment changes: pre-tax until the bucket is on pace for the sweet spot, then Roth. The tax saved by going pre-tax is invested in the taxable account.</p>
    <p class="pfoot">${foot2()}</p>`;
}
const D2P = screen('d2', {
  name: 'Saving path', id: 'd2p',
  page: `<div class="head"><div><h2 id="d2pTitle"></h2><p class="lead" id="d2pLead"></p></div>
      <div class="choice"><span class="choice-k">Show</span><div class="seg" id="ptMode"><button data-v="sweet" aria-pressed="true">Sweet-spot path</button><button data-v="today" aria-pressed="false">As you save today</button></div></div></div>
    <div class="art tall"><svg id="d2pSvg" aria-label="Saving path year by year"></svg></div>
    <div class="legend" id="d2pLegend"></div><p class="foot" id="d2pFoot"></p>`,
  render(animate, replay) {
    const ps = paths(), any = f => [ps.sweet, ps.today].some(pp => pp.yrs.some(y => y.y && f(y.y, y)));
    $('#d2pTitle').innerHTML = pathHead();
    $('#d2pLead').textContent = `Each column is one year's saving, from ${Q.age} to ${Q.retireAge}. Limits rise with catch-ups as each of you ages. Above, what it all grows to, against the sweet spot.`;
    $$('#ptMode button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === PT.mode); b.onclick = () => { if (PT.mode === b.dataset.v) return; PT.mode = b.dataset.v; D2P.render(false, true); }; });
    $('#d2pLegend').innerHTML = PATH_PARTS.filter(([key]) => key !== 'hsa' || any(d => d.hsa > 0)).map(([, n, pat]) => `<span>${patSw(pat)}${n}</span>`).join('') + `<span>${lineSw(pageVar('--ink'), 1.6, '6 4')}Sweet spot</span><span class="hint">Hover or click a year</span>`;
    $('#d2pFoot').innerHTML = `${figLine()} Limits are in today's dollars, from the ${ST.ty} figures. · ${LEGAL}`;
    panelPath();
    requestAnimationFrame(() => drawPath($('#d2pSvg'), 2, animate ? 0 : replay ? 1 : 2));
  },
  pic: (svg, lev, prev) => { const m = PT.mode; PT.mode = 'sweet'; const p = drawPath(svg, lev, prev); PT.mode = m; return p; },
  steps: [
    { rail: 'Each year', t: () => { const p = paths().sweet; return p.sw != null && p.sw > Q.age ? `Pre-tax until ${p.sw}, <em>then the same dollars go Roth.</em>` : `What goes in, <em>year by year until ${Q.retireAge}.</em>`; }, lev: 1, nums: () => { const p = paths().sweet; return [['Switch to Roth', p.sw == null ? 'Not before ' + Q.retireAge : p.sw === Q.age ? 'Now' : 'At ' + p.sw, 'g']]; } },
    { rail: 'What it grows to', t: () => `By ${Q.retireAge}, pre-tax lands <em>${Math.abs(paths().sweet.P - Z.sweet) < 1500 ? 'on the sweet spot' : paths().sweet.P < Z.sweet ? 'under the sweet spot' : 'past the sweet spot'}.</em>`, lev: 2, nums: () => { const p = paths().sweet; return [[`Pre-tax at ${Q.retireAge}`, money(p.P), 'g'], ['Roth and HSA', money(p.R), ''], ['Taxable', money(p.T), '']]; } }]
});

/* ---------- Ways to save: this year's savings, by what matters most ---------- */
function drawWays(svg, lev = 2, prev = 2) {
  const S = stage(svg), { W, H, r, k } = S, g0 = G(svg), q = Q, rt = route(Z, q), y0 = saveYear(q, 0, 'today');
  const now = { pre: y0.pre + q.employer, roth: y0.roth, hsa: 0, taxable: q.otherSave }, sug = { pre: rt.pre, roth: rt.roth, hsa: rt.hsa, taxable: rt.taxable };
  const keys = [['pre', 'Pre-tax', 'g'], ['roth', 'Roth', 'gd'], ['hsa', 'HSA', 'gh'], ['taxable', 'Taxable', 'gl']];
  const lab = r * 13, bw = W - lab, bh = Math.min(r * 4.6, H * .22), gap = Math.max(r * 4.4, (H - 2 * bh) / 3);
  const rows = [['Today', now, 1], ['Based on your priorities', sug, 2]].map(([n, o, lv], i) => {
    const g = G(g0), y = gap * .7 + i * (bh + gap), tot = keys.reduce((a, [kk]) => a + o[kk], 0) || 1; let x = lab;
    T(g, 0, y + bh * .45, n, r * 1.05, { w: 600 }); T(g, 0, y + bh * .45 + r * 1.3, money(tot) + ' a year', r * .85, { cls: 't-mute' });
    keys.forEach(([kk, nn, pat]) => { const v = o[kk]; if (v < 1) return; const w = v / tot * bw; R(g, x, y, w, bh, { fill: S.fill(pat) }); L(g, x + w, y, x + w, y + bh, { stroke: S.c('--plate'), 'stroke-width': 3 * k });
      if (w > r * 6) { T(g, x + r * .6, y - r * .55, nn, r * .82, { cls: 't-mute' }); T(g, x + r * .6, y + bh + r * 1.6, money(v), r * 1.35, { cls: 't-rate' }); T(g, x + w - r * .4, y + bh + r * 1.6, Math.round(v / tot * 100) + '%', r * .8, { a: 'end', cls: 't-mute' }); }
      x += w; });
    return [g, lv, y]; });
  svg._tip = key => tipWays(key, rt, y0); const hits = G(g0); rows.forEach(([, lv, y]) => hit(hits, 0, y - r * 1.6, W, bh + r * 3.6, 'w' + lv)); bindTips(svg);
  rows.forEach(([g, lv]) => fade(g, prev >= lv, 0)); requestAnimationFrame(() => rows.forEach(([g, lv]) => fade(g, lev >= lv, 800)));
  return new Promise(res => setTimeout(res, prev === lev || RM ? 0 : 850));
}
function tipWays(key, rt, y0) {
  const q = Q; if (key === 'w1') return { k: 'Today', t: money(y0.pre + y0.roth + q.employer + q.otherSave) + ' a year', b: [`<b>Pre-tax:</b> ${money(y0.pre)} of deferrals plus ${money(q.employer)} from your employer.`, `<b>Roth:</b> ${money(y0.roth)} of deferrals.`, `<b>Taxable:</b> ${money(q.otherSave)} of other savings.`] };
  const y = rt.y, bits = [y.hsa && `<b>HSA:</b> ${money(y.hsa)}`, y.iraPre && `<b>Deductible IRAs:</b> ${money(y.iraPre)}`, y.iraRoth && `<b>Roth IRAs:</b> ${money(y.iraRoth)}`, y.iraBack && `<b>Backdoor Roth IRAs:</b> ${money(y.iraBack)}`, y.mega && `<b>After-tax 401(k), to Roth:</b> ${money(y.mega)}`].filter(Boolean);
  return { k: 'Based on your priorities', t: Math.round(rt.preShare * 100) + '% of deferrals pre-tax', b: [`The same total, saved differently: ${money(rt.pre)} pre-tax (employer money included), ${money(rt.roth)} Roth${rt.hsa > 1 ? `, ${money(rt.hsa)} HSA` : ''} and ${money(rt.taxable)} taxable.`, bits.length ? 'Other savings fill better accounts before taxable: ' + bits.join(' · ') + '.' : ''] };
}
function reasons() {
  const q = Q, z = Z, rt = route(z, q), y0 = saveYear(q, 0, 'today'), R2 = [], lr = rankOf('legacy'), er = rankOf('early'), cr = rankOf('charity'), hr = rankOf('hedge'), ret = q.retireAge, wt = lr ? ' (weighted toward your heirs\' rate)' : '';
  R2.push(rt.preShare >= .7 ? `You'd skip ${pct(z.rateIn)} going in and pay about ${pct(rt.outEff)} coming out${wt}, so deferrals lean pre-tax.` : rt.preShare > 0 ? `You'd skip ${pct(z.rateIn)} going in and pay about ${pct(rt.outEff)} coming out${wt}. That's close enough to split deferrals between pre-tax and Roth.` : `The rate coming out, about ${pct(rt.outEff)}${wt}, is at or above the ${pct(z.rateIn)} you'd skip today, so deferrals lean Roth.`);
  R2.push(z.pre < z.sweet ? `You're on pace for ${money(z.pre)} pre-tax against a ${money(z.sweet)} sweet spot, so more pre-tax still comes out at ${pct(q.target)} or less.` : `You're on pace for ${money(z.pre)} pre-tax, past the ${money(z.sweet)} sweet spot. Dollars above it come out above your ${pct(q.target)} line, starting with required withdrawals at ${z.rmdAge}.`);
  if (q.rothShare >= .5 && !lr && z.rateIn > z.outNext + .05) R2.push(`Legacy isn't in your top three, yet ${Math.round(q.rothShare * 100)}% of your deferrals go Roth. Pre-tax and Roth grow at the same rate; the only difference is the tax rate on the way in versus out.`);
  if (lr) R2.push(`Legacy is #${lr}: money you never spend is taxed at your heirs' ${pct(q.heirRate)}, which narrows the gap in Roth's favor.`);
  if (er || ret < 60) R2.push(`Retiring at ${ret} leaves ${Math.max(0, q.ssStart - ret)} years before Social Security to draw or convert pre-tax money at low rates. Taxable savings bridge the years before 59½ (or the 401(k) rule of 55).`);
  if (cr) { if (q.qcd > 0) { const z0 = sweetSpot({ ...q, qcd: 0 }); R2.push(`Giving ${money(q.qcd)} a year straight from the IRA from 70½ sends that money to charity with no tax at all, which lifts the sweet spot by ${money(z.sweet - z0.sweet)}.`); } else R2.push('Add yearly giving from the IRA (from 70½) under Your situation to see how it widens the sweet spot: those dollars leave the IRA with no tax at all.'); }
  if (hr) R2.push('Hedging against higher future rates keeps part of the deferrals in Roth even when today\'s math leans pre-tax.');
  if (y0.forced > 0) R2.push(`Catch-ups have to go Roth for anyone whose pay last year was over ${money(TAX[q.ty].rothCatch)}: ${money(y0.forced)} of this year's deferrals.`);
  return R2;
}
function panelWays() {
  const q = Q, rt = route(Z, q), y = rt.y, Y = TAX[q.ty], row = (n, v, s) => v > 1 ? `<div><small>${n}</small><b>${money(v)}</b>${s ? `<span>${s}</span>` : ''}</div>` : '';
  $('#d2wPanel').innerHTML = `
    <div><p class="pk">Pre-tax share of deferrals</p><p class="big">${Math.round(rt.preShare * 100)}%</p><p class="sub">based on your priorities, this year</p></div>
    <div class="facts">${row('Pre-tax, employer included', rt.pre)}${row('Roth', rt.roth)}${row('HSA', rt.hsa)}${row('Taxable', rt.taxable)}</div>
    <div class="rule"></div>
    <p class="note">This year's limits: ${usd(Y.k401)} a person in the 401(k), plus ${usd(Y.catchup)} from age 50 (${usd(Y.superCatch)} at 60 to 63); ${usd(Y.ira)} a person in an IRA; the HSA ${usd(Y.hsa.fam)} for a family. They update each December.</p>
    <p class="pfoot">${foot2()}</p>`;
}
const D2W = screen('d2', {
  name: 'Ways to save', id: 'd2w',
  page: `<div class="head"><div><p class="eyebrow">Your priorities</p><h2>What matters most decides where the next dollar goes.</h2><p class="lead">Pick up to three, in order. The same dollars are saved; only the accounts change.</p></div></div>
    <div class="prios" id="prios" role="group" aria-label="Your priorities"></div>
    <div class="art short"><svg id="d2wSvg" aria-label="This year's savings, today and based on your priorities"></svg></div>
    <div class="legend" id="d2wLegend"></div><ul class="reasons" id="d2wWhy"></ul><p class="foot" id="d2wFoot"></p>`,
  render(animate, replay) {
    $('#prios').innerHTML = PRIOS.map(([kk, n]) => { const r2 = rankOf(kk); return `<button class="prio${r2 ? ' on' : ''}" data-k="${kk}" aria-pressed="${!!r2}"><span class="rk">${r2 || ''}</span>${n}</button>`; }).join('');
    $$('#prios .prio').forEach(b => b.onclick = () => { const kk = b.dataset.k, i = H2.rank.indexOf(kk); if (i >= 0) H2.rank.splice(i, 1); else { if (H2.rank.length >= 3) H2.rank.pop(); H2.rank.push(kk); } compute(); D2W.render(false, true); });
    $('#d2wLegend').innerHTML = `<span>${patSw('g')}Pre-tax</span><span>${patSw('gd')}Roth</span>${route(Z, Q).hsa > 1 ? `<span>${patSw('gh')}HSA</span>` : ''}<span>${patSw('gl')}Taxable</span><span class="hint">Click a row to see what it means</span>`;
    $('#d2wWhy').innerHTML = reasons().map(x => `<li>${x}</li>`).join('');
    $('#d2wFoot').innerHTML = `${figLine()} Accounts allowed by income and by plan follow the ${ST.ty} limits. · ${LEGAL}`;
    panelWays();
    requestAnimationFrame(() => drawWays($('#d2wSvg'), 2, animate ? 0 : replay ? 2 : 2));
  },
  pic: drawWays,
  steps: [
    { rail: 'Today', t: () => `Today, ${money(saveYear(Q, 0, 'today').pre + Q.employer)} goes pre-tax <em>each year.</em>`, lev: 1 },
    { rail: 'By priority', t: () => { const rt = route(Z, Q); return rt.preShare >= .7 ? 'Based on your priorities, <em>deferrals lean pre-tax.</em>' : rt.preShare > 0 ? 'Based on your priorities, <em>deferrals split between pre-tax and Roth.</em>' : 'Based on your priorities, <em>deferrals lean Roth.</em>'; }, lev: 2, nums: () => { const rt = route(Z, Q); return [['Pre-tax share', Math.round(rt.preShare * 100) + '%', 'g'], ['Roth a year', money(rt.roth), '']]; } }]
});

/* ---------- sample households, in the drawer ---------- */
const PRESETS = {
  hi: ['$1M earner at 38', { married: true, age: 38, age2: 36, retireAge: 55, planAge: 95, wages: 1e6, stKey: 'IL', preBal: 150000, rothBal: 400000, taxBal: 300000, wages2: 0, defMode: 'max', defSet: 24500, hsa: true, hsaCov: 'fam', backdoor: true, mega: false, rothShare: 1, employer: 15000, otherSave: 100000, ss: 80000, ssStart: 67, target: .24, qcd: 0, givers: 1, growth: .07, infl: .025, heirRate: .37, offAge: null, rank: ['lowtax'] }],
  mid: ['Mid-career at 45', { married: true, age: 45, age2: 43, retireAge: 63, planAge: 95, wages: 300000, stKey: 'IL', preBal: 600000, rothBal: 50000, taxBal: 150000, wages2: 90000, defMode: 'max', defSet: 24500, hsa: false, hsaCov: 'fam', backdoor: false, mega: false, rothShare: 0, employer: 12000, otherSave: 20000, ss: 70000, ssStart: 67, target: .22, qcd: 0, givers: 1, growth: .07, infl: .025, heirRate: .32, offAge: null, rank: ['early', 'legacy'] }],
  late: ['$2M pre-tax at 50', { married: true, age: 50, age2: 52, retireAge: 62, planAge: 95, wages: 400000, stKey: 'IL', preBal: 2e6, rothBal: 100000, taxBal: 400000, wages2: 0, defMode: 'max', defSet: 32500, hsa: false, hsaCov: 'fam', backdoor: true, mega: true, rothShare: 0, employer: 15000, otherSave: 40000, ss: 75000, ssStart: 67, target: .22, qcd: 0, givers: 1, growth: .07, infl: .025, heirRate: .32, offAge: null, rank: ['lowtax', 'legacy'] }]
};
FORMS.d2.after = {
  html: () => `<fieldset class="presets"><legend>Start from a sample household</legend>${Object.entries(PRESETS).map(([kk, [n]]) => `<button type="button" class="line" data-preset="${kk}">${n}</button>`).join('')}</fieldset>`,
  bind: box => box.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { const o = PRESETS[b.dataset.preset][1]; Object.assign(H2, o, { rank: [...o.rank] }); compute(); redraw(false); if (PV.on) pvRefresh(); drawerRefresh(); })
};
