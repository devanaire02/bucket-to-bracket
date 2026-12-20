/* ===================== DOOR 1 · Drawing income ===================== */

/* one year's withdrawals, laid out the way the tax sees them */
function model(row, p) {
  const f = row.flows, t = row.tax, ded = row.ded, br = row.brTops, st = p.st;
  const ssT = Math.min(f.ss, t.ssT || 0), gains = f.gains || 0, basis = Math.max(0, (f.sale || 0) - gains);
  const free = [['Social Security, untaxed part', f.ss - ssT], ['Cost basis returned', basis], ['Annuity basis', f.annBasis || 0], ['From Roth', f.roth || 0]].filter(a => a[1] > 1);
  const freeSum = free.reduce((a, b) => a + b[1], 0);
  const src = [['Social Security', ssT, 'ss'], ['Pension', f.pension || 0, 'pen'], ['IRA', f.ira || 0, 'ira'], ['Annuity gains', f.annGain || 0, 'ann'], ['Converted to Roth', f.conv || 0, 'conv']].filter(a => a[1] > 1);
  const O = src.reduce((a, b) => a + b[1], 0);
  const edges = [0, ded, ...br, Infinity], rates = [0, ...RATES];
  const stG = gains > 0 ? Math.min(t.state, gains * st.cg) : 0, stO = Math.max(0, O - ded) > 0 ? Math.max(0, t.state - stG) / Math.max(1, O - ded) : 0;
  const bands = rates.map((r, i) => ({ lo: edges[i], hi: edges[i + 1], fed: r, st: i ? stO : 0, ded: i === 0 }));
  const li = RATES.indexOf(p.target), lineTop = li >= 0 && li < br.length ? br[li] : Infinity;
  const bandAt = x => bands.find(b => b.hi > x) || bands[bands.length - 1];
  const base = Math.max(O, isFinite(lineTop) ? lineTop : O), nb = bandAt(base + 1);
  let end = base + Math.min(nb.hi - base, .26 * Math.max(O, 2e5)); if (nb.hi - base < .06 * O) { const n2 = bandAt(nb.hi + 1); end = nb.hi + Math.min(n2.hi - nb.hi, .2 * O); }
  let at = 0; const layers = src.map(([n, v, k]) => { const L = { n, v, k, lo: at, hi: at + v }; at += v; return L; });
  const convLo = layers.find(l => l.k === 'conv')?.lo ?? O;
  const total = freeSum + O + gains;
  // gains stack on top of everything else: their own 0% / 15% / 20% steps, and the 3.8% tax only where income passes the line
  const filing = row.filing || (p.married ? 'MFJ' : 'S'), Tf = TAX[p.ty][filing], defl = Math.pow(1 + (p.infl || 0), row.t || 0);
  const before = (t.agi || O + gains) - gains, thr = LAW.niit[filing] / defl;
  const cuts = [...new Set([0, ded + Tf.cg0 - before, ded + Tf.cg15 - before, thr - before, gains].map(v => clamp(v, 0, gains)))].sort((a, b) => a - b);
  const gseg = []; for (let i = 0; i < cuts.length - 1; i++) { const lo = cuts[i], hi = cuts[i + 1]; if (hi - lo < .5) continue; const mid = (lo + hi) / 2, tp = before + mid - ded; gseg.push({ lo, hi, r: tp < Tf.cg0 ? 0 : tp < Tf.cg15 ? .15 : .20, n: before + mid > thr ? LAW.niit.rate : 0 }); }
  const niit = { thr, before, agi: before + gains, over: Math.max(0, before + gains - thr), base: gseg.filter(s => s.n).reduce((a, s) => a + s.hi - s.lo, 0), tax: t.niit || 0, filing, defl };
  return { gseg, niit, cgTax: t.cgTax || 0, stG, ded, filing, Tf, free, freeSum, src, layers, O, bands, gains, gFed: gains ? ((t.cgTax || 0) + (t.niit || 0)) / gains : 0, gSt: gains ? stG / gains : 0, lineTop, end, total, convLo,
    tax: t.total, fed: t.fed, state: t.state, yours: total - t.total, nextFed: bandAt(O + 1).fed, nextSt: st.retireExempt ? 0 : st.ord, target: p.target, row };
}


/* ---------- picture A: the staircase ---------- */
function drawA(svg, m, lev = 4, prev = 4) {
  lev = Math.min(lev, 5); prev = Math.min(prev, 5);
  const S = stage(svg), { W, H, r } = S, g0 = G(svg);
  const mT = r * 3.4, mB = r * 6.6, yB = H - mB, Hp = yB - mT, gap = r * 1.6;
  const stairD = m.end, minPx = r * 5.2, Wp = W - r * .4;
  const s0 = Wp / (m.freeSum + m.gains + stairD + 1);
  const freePx = m.freeSum ? Math.max(m.freeSum * s0, minPx) : 0, gainPx = m.gains ? Math.max(m.gains * s0, minPx) : 0;
  const x0 = freePx ? freePx + gap : 0, stairPx = Wp - x0 - (gainPx ? gainPx + gap : 0), sx = stairPx / stairD, X = v => x0 + v * sx, xG = x0 + stairPx + gap;
  // the staircase outline, every bracket, in grey (room not used)
  const ghost = G(g0);
  const vis = m.bands.filter(b => b.lo < stairD);
  let path = `M${X(0)} ${yB}`; vis.forEach(b => { const a = X(b.lo), z = X(Math.min(b.hi, stairD)), y = yB - b.fed * Hp; path += `L${a} ${y}L${z} ${y}`; }); path += `L${X(stairD)} ${yB}`;
  el('path', { d: path, fill: 'none', stroke: S.c('--ghost'), 'stroke-width': 1.2 * S.k, 'stroke-dasharray': `${4 * S.k} ${3 * S.k}` }, ghost);
  R(ghost, X(0), mT, X(stairD) - X(0), Hp, { fill: 'none', stroke: S.c('--line'), 'stroke-width': S.k });
  vis.filter(b => b.lo >= m.O).forEach(b => { const a = X(b.lo), z = X(Math.min(b.hi, stairD)); if (z - a > r * 2.6) T(ghost, (a + z) / 2, yB - b.fed * Hp - r * .7, pct(b.fed), r * 1.5, { a: 'middle', cls: 't-rate t-ghost' }); });
  if (isFinite(m.lineTop) && m.lineTop > m.O + 1) { const a = X(m.O), z = X(Math.min(m.lineTop, stairD)); R(ghost, a, mT, z - a, Hp, { fill: S.fill('x'), opacity: .55 }); T(ghost, (a + z) / 2, mT + Hp * .42, 'Room under your line', r * .95, { a: 'middle', cls: 't-mute' }); T(ghost, (a + z) / 2, mT + Hp * .42 + r * 1.6, money(m.lineTop - m.O), r * 1.5, { a: 'middle', cls: 't-rate' }); }
  // filled steps, revealed left to right
  const fillG = G(g0, { 'clip-path': S.clip('fill', 0, 0, 0, H) });
  vis.forEach(b => { const lo = b.lo, hi = Math.min(b.hi, m.O); if (hi <= lo) return; splitCol(fillG, S, X(lo), X(hi) - X(lo), yB, Hp, b.fed, b.st); });
  let top = `M${X(0)} ${yB}`; vis.forEach(b => { const lo = b.lo, hi = Math.min(b.hi, m.O); if (hi <= lo) return; const y = yB - (b.fed + b.st) * Hp; top += `L${X(lo)} ${y}L${X(hi)} ${y}`; });
  el('path', { d: top, fill: 'none', stroke: S.c('--fe'), 'stroke-width': 1.6 * S.k }, fillG);
  const rateG = G(g0);
  vis.forEach(b => { const lo = b.lo, hi = Math.min(b.hi, m.O); if (hi - lo <= 0) return; const a = X(lo), z = X(hi), wd = z - a; if (wd < r * 1.9) return; const y = yB - (b.fed + b.st) * Hp, fs = Math.min(r * 1.9, (wd - r * .5) / 1.75); const lg = G(rateG); lg.dataset.x = z; T(lg, (a + z) / 2, y - r * .7, pct(b.fed), fs, { a: 'middle', cls: 't-rate' }); if (b.ded) T(lg, (a + z) / 2, y - r * .7 - fs - r * .2, 'deduction', Math.min(r * .78, (wd - r * .3) / 5), { a: 'middle', cls: 't-mute' }); });
  // bracket tops along the floor
  const ticks = G(g0); let lastX = -1e9;
  m.bands.slice(1).forEach(b => { if (b.lo > stairD || b.lo <= 0) return; const x = X(b.lo); L(ticks, x, yB, x, yB + r * .5, { stroke: S.c('--ghost'), 'stroke-width': S.k }); if (x - lastX > r * 4.2) { T(ticks, x, yB + r * 1.5, money(b.lo), r * .8, { a: 'middle', cls: 't-mute' }); lastX = x; } });
  L(g0, 0, yB, W, yB, { stroke: S.c('--ink'), 'stroke-width': 1.1 * S.k });
  // side columns: not taxed, and gains taxed at gains rates
  const freeG = G(g0), gainG = G(g0);
  if (freePx) { splitCol(freeG, S, 0, freePx, yB, Hp, 0, 0); T(freeG, freePx / 2, mT - r * .8, 'Not taxed', r * .95, { a: 'middle' }); }
  if (gainPx) {
    const gx = v => xG + v / m.gains * gainPx, cx = xG + gainPx / 2, nb = m.niit; let top = '', yTop = yB;
    m.gseg.forEach((sg, i) => {
      const a = gx(sg.lo), z = gx(sg.hi), { yS } = splitCol(gainG, S, a, z - a, yB, Hp, sg.r + sg.n, m.gSt);
      if (sg.n) { const y1 = yB - (sg.r + sg.n) * Hp, y0 = yB - sg.r * Hp; R(gainG, a, y1, z - a, y0 - y1, { fill: S.c('--plate') }); R(gainG, a, y1, z - a, y0 - y1, { fill: S.fill('o') }); L(gainG, a, y0, z, y0, { stroke: S.c('--fe'), 'stroke-width': .9 * S.k }); }
      top += `${i ? 'L' : 'M'}${a} ${yS}L${z} ${yS}`; yTop = Math.min(yTop, yS);
    });
    el('path', { d: top, fill: 'none', stroke: S.c('--fe'), 'stroke-width': 1.6 * S.k }, gainG);
    if (nb.base > 1 && nb.base < m.gains - 1) { const x = gx(m.gains - nb.base); L(gainG, x, mT, x, yB, { stroke: S.c('--irs'), 'stroke-width': 1.2 * S.k, 'stroke-dasharray': `${2.2 * S.k} ${2.6 * S.k}` }); T(gainG, clamp(x, xG + r * 1.4, xG + gainPx - r * 1.4), mT + r * 1.2, money(nb.thr), r * .72, { a: 'middle', cls: 't-irs', w: 600 }); }
    T(gainG, cx, mT - r * .8, 'Gains', r * .95, { a: 'middle' });
    T(gainG, cx, yTop - r * .75, pct(m.gFed), r * 1.5, { a: 'middle', cls: 't-rate' });
    const notes = [nb.base > 1 ? [nb.base >= m.gains - 1 ? 'incl. 3.8%' : '3.8% on ' + money(nb.base), 't-irs'] : null, m.gSt ? ['+' + pct(m.gSt) + ' ' + stAb(H1), 't-mute'] : null].filter(Boolean);
    const room = Math.floor((yTop - r * 2.4 - (mT + r * .4)) / (r * 1.05)) + 1;
    notes.slice(0, Math.max(0, room)).forEach(([t, c], j) => T(gainG, cx, yTop - r * 2.4 - j * r * 1.05, t, r * .8, { a: 'middle', cls: c, w: c === 't-irs' ? 600 : null }));
  }
  // your line
  const lineG = G(g0);
  if (isFinite(m.lineTop) && m.lineTop <= stairD) { const x = X(m.lineTop); L(lineG, x, mT - r * 2.6, x, yB, { stroke: S.c('--ink'), 'stroke-width': 1.8 * S.k }); T(lineG, x + r * .5, mT - r * 1.6, 'Your line', r * 1, { w: 600 }); T(lineG, x + r * .5, mT - r * .4, 'top of ' + pct(m.target), r * .85, { cls: 't-mute' }); }
  // what came from where, under the floor
  const dims = G(g0), rowY = [yB + r * 3.4, yB + r * 5.6];
  const dim = (a, z, name, v, row = 0) => { const y = rowY[row] - r * 1.1; L(dims, a + S.k, y, z - S.k, y, { stroke: S.c('--hair'), 'stroke-width': S.k }); [a + S.k, z - S.k].forEach(x => L(dims, x, y - r * .3, x, y + r * .3, { stroke: S.c('--hair'), 'stroke-width': S.k })); const n1 = tw(name, r * .84), tot = n1 + r * .4 + tw(money(v), r * .84, .58), x1 = clamp((a + z) / 2 - tot / 2, 0, W - tot); T(dims, x1, rowY[row], name, r * .84); T(dims, x1 + n1 + r * .4, rowY[row], money(v), r * .84, { cls: 't-gold', w: 600 }); };
  if (freePx) dim(0, freePx, 'Not taxed', m.freeSum);
  const ends = [freePx ? freePx / 2 + tw('Not taxed ' + money(m.freeSum), r * .84) / 2 : -1e9, -1e9];
  const place = (a, z, n, v) => { const w = tw(n + ' ' + money(v), r * .84) + r * .6, c = (a + z) / 2; let rr = c - w / 2 < ends[0] + r * .8 ? 1 : 0; if (rr && c - w / 2 < ends[1] + r * .8) rr = 0; ends[rr] = c + w / 2; dim(a, z, n, v, rr); };
  m.layers.forEach(l => place(X(l.lo), X(l.hi), l.n, l.v));
  if (gainPx) place(xG, xG + gainPx, 'Gains', m.gains);
  // hover or click any part to see what it means
  svg._tip = key => tipFor(key, m); const hitG = G(null); g0.insertBefore(hitG, freeG);
  vis.forEach(b => { const a = X(b.lo), z = X(Math.min(b.hi, stairD)); hit(hitG, a, mT, z - a, Hp, b.ded ? 'ded' : 'b' + m.bands.indexOf(b)); });
  if (freePx) hit(freeG, 0, mT - r * 1.8, freePx, Hp + r * 1.8, 'free');
  if (gainPx) hit(gainG, xG, mT - r * 1.8, gainPx, Hp + r * 1.8, 'gains');
  if (isFinite(m.lineTop) && m.lineTop <= stairD) { const x = X(m.lineTop); hit(lineG, x - r * .6, mT - r * 2.7, r * 1.1 + tw('top of ' + pct(m.target), r * .9), r * 2.7, 'line'); hit(lineG, x - r * .6, mT, r * 1.2, Hp, 'line'); }
  bindTips(svg);
  // stages: 1 outline, 2 spending, 3 conversion to the line, 4 gains, 5 everything
  const xSpend = X(m.convLo), xAll = X(m.O);
  const at = l => l <= 1 ? X(0) : l === 2 ? xSpend : xAll;
  const setW = w => { S.clips.fill.setAttribute('width', w); [...rateG.children].forEach(l => { const on = w >= +l.dataset.x - 1; if (l._on !== on) { l._on = on; l.style.transition = RM ? 'none' : 'opacity .5s'; l.style.opacity = on ? 1 : 0; } }); };
  setW(at(prev));
  const shows = [[freeG, 2], [lineG, 3], [gainG, 4], [dims, 5]];
  shows.forEach(([g, n]) => fade(g, prev >= n, 0));
  if (prev !== lev) requestAnimationFrame(() => shows.forEach(([g, n]) => fade(g, lev >= n)));
  const from = at(prev), to = at(lev);
  return tween(from === to ? 0 : 1300, t => setW(from + (to - from) * t));
}

/* ---------- what each part means: hover to read, click to keep it open ---------- */
const FIL = { MFJ: 'a married couple filing jointly', S: 'a single filer' };
function tipFor(key, m) {
  const Tf = m.Tf, yr = P.ty, fil = m.filing, st = P.st, row = m.row, ded = m.ded;
  const n65 = (row.ageA >= 65 ? 1 : 0) + (fil === 'MFJ' && row.ageB >= 65 ? 1 : 0), sen = Math.max(0, ded - Tf.std - Tf.add * n65);
  const sy = TAX[yr].senior, senOn = sy && (yr + (row.t || 0)) <= LAW.seniorYears[1] && n65 > 0;
  if (key === 'ded') return { k: 'The first step · 0%', t: usd(ded) + ' not taxed', b: [
    `The first ${usd(ded)} of income each year isn't taxed. That's the standard deduction: ${usd(Tf.std)} for ${FIL[fil]} in ${yr}${n65 ? `, plus ${usd(Tf.add)} for ${n65 > 1 ? 'each of you' : 'someone'} 65 or older` : ''}${sen > 1 ? `, plus ${usd(sen)} of the extra senior deduction` : ''}.`,
    senOn ? `The extra senior deduction (${usd(sy.amt)} a person, 2025 to 2028) shrinks once income passes ${usd(sy.thr[fil])}${sen > 1 ? '.' : `, and at ${money(m.niit.agi)} of income it's gone.`}` : '',
    'Income fills the steps from the bottom up: this one first, then 10%, 12% and so on.'] };
  if (key[0] === 'b') {
    const b = m.bands[+key.slice(1)], filled = Math.max(0, Math.min(b.hi, m.O) - b.lo), room = isFinite(m.lineTop) ? Math.max(0, Math.min(b.hi, m.lineTop) - Math.max(b.lo, m.O)) : 0, next = b.lo <= m.O + 1 && b.hi > m.O + 1;
    const range = isFinite(b.hi) ? `from ${usd(b.lo - ded)} to ${usd(b.hi - ded)}` : `above ${usd(b.lo - ded)}`, gross = isFinite(b.hi) ? `${money(b.lo)} to ${money(b.hi)}` : `above ${money(b.lo)}`;
    return { k: `The ${pct(b.fed)} step` + (filled > 1 ? '' : ' · not used this year'), t: pct(b.fed), b: [
      `Each dollar of taxable income ${range} pays ${pct(b.fed)} federal (${FIL[fil]}, ${yr}). With the deduction counted first, that's ${gross} of income.`,
      filled > 1 ? `This year ${money(filled)} lands on this step: ${usd(filled * b.fed)} of federal tax.` : 'This year no income reaches this step.',
      room > 1 ? `${money(room)} of it is still open below your line. IRA money converted here would pay ${pct(b.fed)}.` : '',
      next ? `The next dollar ${H1.ira > 0 ? 'from the IRA' : 'of taxable income'} would land here, at ${pct(b.fed)}.` : '',
      !isFinite(m.lineTop) || b.lo < m.lineTop ? '' : 'This step is above your line.',
      filled > 1 ? st.note : ''] };
  }
  if (key === 'free') {
    const why = {
      'Social Security, untaxed part': v => `<b>Social Security, untaxed part: ${money(v)}.</b> At most 85% of Social Security is ever taxed, so at least 15% never is. With less other income, less is taxed: none while income (counting half of Social Security) stays under ${usd(LAW.ss[fil][0])} for ${FIL[fil]}, and at most half under ${usd(LAW.ss[fil][1])}.`,
      'Cost basis returned': v => `<b>Cost basis: ${money(v)}.</b> The part of a sale from the taxable account that's your own money coming back. It was taxed when you earned it, so only the gain on top is taxed.`,
      'Annuity basis': v => `<b>Annuity basis: ${money(v)}.</b> The part of each annuity payment that returns what you paid in. Only the growth is taxed.`,
      'From Roth': v => `<b>From the Roth: ${money(v)}.</b> Qualified Roth withdrawals aren't taxed. The tax was paid on the way in.` };
    return { k: 'Not taxed', t: money(m.freeSum), b: m.free.map(([n, v]) => why[n] ? why[n](v) : `<b>${n}: ${money(v)}.</b>`) };
  }
  if (key === 'gains') {
    const nb = m.niit, by = r => m.gseg.filter(g => g.r === r).reduce((a, g) => a + g.hi - g.lo, 0), parts = [0, .15, .20].map(r => [r, by(r)]).filter(x => x[1] > 1);
    const rateTxt = parts.length === 1 ? `All ${money(m.gains)} falls on the ${pct(parts[0][0])} step` : parts.map(([r, v]) => `${money(v)} at ${pct(r)}`).join(', ');
    const thrNow = usd(LAW.niit[fil]) + (nb.defl > 1.001 ? ` (${money(nb.thr)} in today's dollars)` : '');
    return { k: 'Gains from the taxable account', t: money(m.gains), b: [
      `<b>Gains rate.</b> Gains sit on top of all other income and have their own steps: 0%, 15% and 20%. ${rateTxt}: ${usd(m.cgTax)} federal.`,
      `<b>Investment income tax, 3.8%.</b> It applies only to the part of income above ${thrNow} for ${FIL[fil]}, or ${usd(LAW.niit[fil === 'MFJ' ? 'S' : 'MFJ'])} for ${FIL[fil === 'MFJ' ? 'S' : 'MFJ']}. More exactly, to whichever is smaller: the investment income (here, the ${money(m.gains)} of gains) or how far income goes past that line.`,
      nb.base >= m.gains - 1 && nb.base > 1 ? `Income before gains is already ${money(nb.before)}, past the line, so all ${money(m.gains)} of gains pay it: ${usd(nb.tax)}.`
        : nb.base > 1 ? `Income before gains is ${money(nb.before)}. The gains carry it to ${money(nb.agi)}, so the ${money(nb.base)} above the line pays it (${usd(nb.tax)}) and the ${money(m.gains - nb.base)} below doesn't.`
        : `Income with the gains is ${money(nb.agi)}, under the line, so none of it applies this year.`,
      'Those lines are set in law and don\'t rise with inflation.',
      st.cg > 0 ? `${st.name} taxes gains at ${pct(st.cg)}: ${usd(m.stG)}.` : `${st.name} doesn't tax the gains.`] };
  }
  if (key === 'line') {
    const s = STRATS.find(x => x.k === ST.plan), nxt = m.bands.find(b => b.lo >= m.lineTop);
    return { k: 'Your line', t: 'Top of ' + pct(m.target), b: [
      `The top of the ${pct(m.target)} bracket: ${usd(m.lineTop - ded)} of taxable income for ${FIL[fil]} in ${yr}, or ${money(m.lineTop)} of income with the ${usd(ded)} deduction counted first.`,
      nxt ? `Past it, each dollar pays ${pct(nxt.fed)}.` : '',
      `<b>${s.name}.</b> ${s.short}`] };
  }
  return null;
}

/* ---------- shared by the door 1 screens ---------- */
const plan = () => R1[ST.plan], planName = () => STRATS.find(x => x.k === ST.plan).name;
const year0 = () => model(R1[ST.plan].years[0], P);
const stName = () => P.st.name;
function payers(m) {
  const f = m.row.flows, src = [f.ss > 1 && 'Social Security', (f.pension || 0) > 1 && 'the pension', (f.ira || 0) > 1 && 'the IRA', (f.sale || 0) > 1 && 'the taxable account', (f.roth || 0) > 1 && 'the Roth', ((f.annGain || 0) + (f.annBasis || 0)) > 1 && 'the annuity'].filter(Boolean);
  const list = andJoin(src); if (!list) return `Nothing is drawn this year`;
  return `${list.charAt(0).toUpperCase() + list.slice(1)} ${src.length > 1 ? 'cover' : 'covers'} the ${money(P.need)} you spend`;
}
/* the 3.8% tax on gains, in one sentence */
function niitLine(m) {
  const nb = m.niit; if (m.gains < 1) return '';
  const rs = [...new Set(m.gseg.map(g => g.r))], head = `Gains pay ${rs.length === 1 ? 'the ' + pct(rs[0]) + ' gains rate' : 'gains rates of ' + rs.map(pct).join(' and ')}, plus a 3.8% investment income tax only on the part of income above ${usd(LAW.niit[m.filing])} (${m.filing === 'MFJ' ? 'married filing jointly; ' + usd(LAW.niit.S) + ' single' : 'single; ' + usd(LAW.niit.MFJ) + ' married filing jointly'}).`;
  const tail = nb.base >= m.gains - 1 ? ` This year income before gains is already ${money(nb.before)}, so all ${money(m.gains)} of gains pay it: ${usd(nb.tax)}.` : nb.base > 1 ? ` This year ${money(nb.base)} of the ${money(m.gains)} in gains sits above it: ${usd(nb.tax)}.` : ` This year income stays under it, so the gains don't pay it.`;
  return head + tail;
}
/* the plan picker, shared by the door 1 panels */
function plansHTML(val = r => money(r.lifeTax), label = 'The plan · lifetime tax') { return `<div class="plans"><p class="pk">${label}</p>${STRATS.map(x => `<button class="plan" data-plan="${x.k}" aria-pressed="${x.k === ST.plan}"><b>${x.name}</b><span>${val(R1[x.k])}</span></button>`).join('')}</div>`; }
function bindPlans(box, after) { box.querySelectorAll('.plan').forEach(b => b.onclick = () => { if (ST.plan === b.dataset.plan) return; ST.plan = b.dataset.plan; after(); }); }
const spanTxt = r => { const ys = r.years, a = ys[0], z = ys[ys.length - 1]; return `${ys.length} years, to age ${P.married && z.filing === 'S' && (z.ageB > P.leA || z.ageA > P.leA) ? z.ageB : z.ageA}`; };
const foot1 = () => `${STRATS.find(x => x.k === ST.plan).short}<br>${who1()}`;

/* ---------- This year ---------- */
function bucketsStrip(m) {
  const row = m.row, sb = row.startBal, f = row.flows, maxB = Math.max(sb.V, sb.I, sb.R, sb.A, 1);
  const items = [['Taxable', sb.V, f.sale || 0], ['IRA and 401(k)', sb.I, (f.ira || 0) + (f.conv || 0)], ['Roth and HSA', sb.R, f.roth || 0], ['Annuity', sb.A, (f.annGain || 0) + (f.annBasis || 0)]];
  const vessel = b => { const h = 44 * b / maxB; let s = '<svg viewBox="0 0 40 52" aria-hidden="true">'; for (let y = 50; y > 50 - h; y -= 2.6) s += `<line x1="1.5" x2="38.5" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--mi)" stroke-width=".7"/>`; return s + '<path d="M1 4V51H39V4" fill="none" stroke="var(--ink)" stroke-width="1.1"/></svg>'; };
  $('#buckets').innerHTML = items.map(([n, b, d]) => `<div class="bk${b < 1 ? ' idle' : ''}">${vessel(b)}<span class="n">${n}</span><span class="v">${money(b)}</span><span class="d">${d > 1 ? 'draws ' + money(d) : b < 1 ? 'empty' : 'left alone this year'}</span></div>`).join('')
    + `<div class="bk ss"><svg viewBox="0 0 40 52" aria-hidden="true"><path d="M2 20q9-5 18 0t18 0M2 28q9-5 18 0t18 0M2 36q9-5 18 0t18 0" fill="none" stroke="var(--mi)" stroke-width="1.1"/></svg><span class="n">Social Security</span><span class="v">${money(f.ss)}</span><span class="d">${f.ss > 1 ? 'paid this year' : 'not started yet'}</span></div>`;
}
function panelYear(m) {
  const res = plan(), tot = m.total || 1, st = P.st;
  const part = (v, cls) => `<i class="${cls}" style="flex:${Math.max(v / tot, .006)}"></i>`;
  const nextSt = m.nextSt ? ` and ${pct(m.nextSt)} to ${st.name}` : st.ord === 0 ? ' and no state tax' : ` and nothing to ${st.name}, which leaves IRA withdrawals, conversions and Social Security untaxed`;
  const box = $('#d1yPanel'); box.innerHTML = `
    <div><p class="pk">This year, tax takes</p><p class="big">${money(m.tax)}</p><p class="sub">of ${money(m.total)} drawn, ${pct(m.tax / tot)} overall</p></div>
    <div class="split"><div class="bar">${part(m.yours, 'hatch-gold')}${part(m.state, 'hatch-st')}${part(m.fed, 'hatch-fed')}</div>
      <div class="keys"><div><small>yours</small><b style="color:var(--gold)">${money(m.yours)}</b></div><div><small>${st.name}</small><b>${money(m.state)}</b></div><div><small>the IRS</small><b style="color:var(--irs)">${money(m.fed)}</b></div></div></div>
    <p class="note">The next dollar ${H1.ira > 0 ? 'from the IRA' : 'of taxable income'} would pay ${pct(m.nextFed)} federal${nextSt}.</p>
    <div class="rule"></div>
    ${plansHTML()}
    <div class="pair"><div><p class="pk">Lifetime tax</p><p class="big mid">${money(res.lifeTax)}</p><p class="sub">${spanTxt(res)}</p></div><div><p class="pk">Heirs keep</p><p class="big mid" style="color:var(--gold)">${money(res.legacy.total)}</p><p class="sub">after their own tax</p></div></div>
    <p class="pfoot">${foot1()}</p>`;
  bindPlans(box, () => DY.render(false, true));
}
function legendYear(m) {
  const pg = $('#d1y .page');
  $('#d1Legend').innerHTML = `<span>${swatch(css(pg, '--mi'))}Yours</span><span>${swatch(css(pg, '--fe'))}Federal tax</span>${P.st.ord > 0 || P.st.cg > 0 ? `<span>${swatch(css(pg, '--st'))}${stName()} tax</span>` : ''}<span>${swatch(css(pg, '--ghost'))}Room not used</span>${m.niit.tax > 1 ? `<span>${hatchSw(css(pg, '--fe'))}3.8% investment income tax</span>` : ''}<span>${swatch(0, css(pg, '--ink'))}Your line</span><span class="hint">Click any part to see what it means</span>`;
}
const DY = screen('d1', {
  name: 'This year', id: 'd1y',
  page: `<div class="head"><div><p class="eyebrow">This year</p><h2>Every dollar you draw splits three ways.</h2><p class="lead" id="d1Lead"></p></div></div>
    <div class="buckets" id="buckets"></div>
    <div class="art"><svg id="d1Svg" aria-label="This year's withdrawals by tax bracket"></svg></div>
    <div class="legend" id="d1Legend"></div><p class="foot" id="d1Foot"></p>`,
  render(animate, replay) {
    const m = year0();
    $('#d1Lead').textContent = `${payers(m)}. ${m.convLo < m.O - 1 ? 'A Roth conversion fills the rest of the brackets up to your line at the top of ' + pct(m.target) + '.' : 'Nothing is converted this year.'} Each column shows what one dollar keeps.`;
    bucketsStrip(m); panelYear(m); legendYear(m);
    $('#d1Foot').innerHTML = `${niitLine(m)}${m.gains > 1 ? '<br>' : ''}First year of the plan, ${ST.ty} tax figures, checked ${fmtDate(TAX[ST.ty].lastVerified)}. · ${LEGAL}`;
    requestAnimationFrame(() => drawA($('#d1Svg'), m, 5, animate ? 1 : replay ? 2 : 5));
  },
  pic: (svg, lev, prev) => drawA(svg, year0(), lev, prev),
  steps: [
    { rail: 'The steps', t: () => 'Each bracket is a step. <em>The higher you climb, the more each dollar pays.</em>', lev: 1 },
    { rail: 'Spending', t: () => { const m = year0(); return `${payers(m)}, <em>filling the low steps first.</em>`; }, lev: 2, nums: () => { const f = plan().years[0].flows; return [['Spending', money(P.need), ''], ...(f.ira > 1 ? [['From the IRA', money(f.ira), 'g']] : [])]; } },
    { rail: 'Your line', t: () => { const m = year0(); return m.convLo < m.O - 1 ? `Then convert to Roth, <em>up to your line at the top of ${pct(m.target)}.</em>` : `Your line is the top of ${pct(m.target)}. <em>This plan converts nothing this year.</em>`; }, lev: 3, nums: () => { const m = year0(); return [...(m.row.flows.conv > 1 ? [['Converted to Roth', money(m.row.flows.conv), 'g']] : isFinite(m.lineTop) && m.lineTop > m.O ? [['Room under your line', money(m.lineTop - m.O), '']] : []), ['The next IRA dollar', pct(m.nextFed), 'c']]; } },
    { rail: 'Taxable account', t: () => { const m = year0(); return (m.row.flows.sale || 0) > 1 ? (m.niit.base > 1 ? `Only the taxable account's gains are taxed, at gains rates, <em>plus 3.8% on ${m.niit.base >= m.gains - 1 ? 'all of them, since income is past ' + money(LAW.niit[m.filing]) : 'the part past ' + money(LAW.niit[m.filing])}.</em>` : 'The taxable account covers the rest. <em>Only its gains are taxed, at gains rates.</em>') : 'Nothing comes from the taxable account this year.'; }, lev: 4, nums: () => { const m = year0(); return (m.row.flows.sale || 0) > 1 ? [['From the taxable account', money(m.row.flows.sale), 'g'], ['Taxed as gains', money(m.gains), ''], ...(m.niit.base > 1 ? [['3.8% tax on', money(m.niit.base), 'c']] : [])] : []; } },
    { rail: 'The tax', t: () => { const m = year0(); return `This year's tax: ${money(m.tax)}, <em>${pct(m.tax / (m.total || 1))} of everything drawn.</em>`; }, lev: 5, nums: () => { const m = year0(); return [['Yours', money(m.yours), 'g'], ['Federal tax', money(m.fed), 'c'], [stName() + ' tax', money(m.state), '']]; } }]
});

/* ---------- Years ahead: the brackets as terraces, each year's income climbing them ---------- */
const YA = { view: 'inc' };
const INC_PARTS = [['ss', 'Social Security and pension', 'gl'], ['ira', 'From the IRA, including required withdrawals', 'g'], ['ann', 'Annuity and capital gains', 'gv'], ['conv', 'Converted to Roth', 'gd']];
const BAL_PARTS = [['I', 'IRA and 401(k)', 'g'], ['A', 'Annuity', 'gv'], ['V', 'Taxable', 'gl'], ['R', 'Roth and HSA', 'gd']];
const niceMax = v => { const e = Math.pow(10, Math.floor(Math.log10(v || 1))), m = v / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e; };
const incOf = y => { const f = y.flows; return { ss: (y.tax.ssT || 0) + (f.pension || 0), ira: f.ira || 0, ann: (f.annGain || 0) + (f.gains || 0), conv: f.conv || 0 }; };
function drawYears(svg, lev = 4, prev = 4) {
  const S = stage(svg), { W, H, r } = S, g0 = G(svg), res = plan(), ys = res.years, n = ys.length, tIdx = RATES.indexOf(P.target);
  const mL = r * 4.2, mR = r * 5.4, mT = r * 2.2, mB = r * 2.6, Wp = W - mL - mR, bw = Wp / n, X = i => mL + bw * i;
  const inc = YA.view === 'inc';
  // one scale for all four plans, so switching plans compares fairly
  let mx = 0, mxT = 0; STRATS.forEach(s => R1[s.k].years.forEach((y, i) => { const o = incOf(y); mx = Math.max(mx, inc ? o.ss + o.ira + o.ann + o.conv : 0, inc ? y.top + y.ded : 0); mxT = Math.max(mxT, y.tax.total); }));
  if (!inc) STRATS.forEach(s => { const r2 = R1[s.k]; r2.years.forEach(y => mx = Math.max(mx, y.startBal.V + y.startBal.I + y.startBal.R + y.startBal.A)); });
  mx = niceMax(mx * 1.04); mxT = inc ? niceMax(mxT * 1.1) : 0;
  const Hp = H - mT - mB, k = Hp / (mx + mxT), yF = mT + mx * k, Y = v => yF - v * k, YT = v => yF + v * k;
  // grid and the age axis
  const grid = G(g0);
  for (let i = 0; i <= 4; i++) { const v = mx * i / 4, y = Y(v); L(grid, mL, y, W - mR, y, { stroke: S.c('--line'), 'stroke-width': S.k }); T(grid, mL - r * .6, y + r * .3, money(v), r * .78, { a: 'end', cls: 't-mute' }); }
  ys.forEach((y, i) => { if (y.ageA % 5 === 0) T(grid, X(i) + bw / 2, (inc ? YT(mxT) : yF) + r * 1.5, y.ageA, r * .8, { a: 'middle', cls: 't-mute' }); });
  T(grid, mL - r * .6, (inc ? YT(mxT) : yF) + r * 1.5, 'age', r * .78, { a: 'end', cls: 't-mute' });
  L(g0, mL, yF, W - mR, yF, { stroke: S.c('--ink'), 'stroke-width': 1.1 * S.k });
  const terr = G(g0), bars = G(g0), taxG = G(g0), lineG = G(g0), survG = G(g0);
  if (inc) {
    // bracket tops as terraces across the years (they drop when a survivor files single)
    const labs = [];
    (ys[0].brTops || []).forEach((_, j) => {
      let d = ''; ys.forEach((y, i) => { const v = y.brTops[j]; if (v > mx) return; d += `${d && ys[i - 1] && ys[i - 1].brTops[j] <= mx ? 'L' : 'M'}${X(i)} ${Y(v)}L${X(i) + bw} ${Y(v)}`; });
      if (!d) return; const on = j === tIdx;
      el('path', { d, fill: 'none', stroke: on ? S.c('--ink') : S.c('--ghost'), 'stroke-width': (on ? 2 : 1) * S.k, 'stroke-dasharray': on ? null : `${3 * S.k} ${3 * S.k}` }, on ? lineG : terr);
      const last = ys[n - 1].brTops[j]; if (last <= mx) labs.push({ y: Y(last), t: on ? 'Your line' : pct(RATES[j]), on, sub: on ? 'top of ' + pct(RATES[j]) : '' });
      if (j < RATES.length - 1) { const nxt = RATES[j + 1], top = ys[0].brTops[j], lo = j ? ys[0].brTops[j - 1] : ys[0].ded; if (top <= mx && Y(lo) - Y(top) > r * 1.6) { const tl = T(lineG, mL + r * .5, Y(top) + r * 1.2, pct(RATES[j]), r * .95, { cls: 't-rate t-mute' }); tl.setAttribute('stroke', S.c('--plate')); tl.setAttribute('stroke-width', 4 * S.k); tl.setAttribute('paint-order', 'stroke'); } }
    });
    labs.sort((a, b) => a.y - b.y); for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < r * 1.2) labs[i].y = labs[i - 1].y + r * 1.2;
    labs.forEach(o => { T(o.on ? lineG : terr, W - mR + r * .5, o.y + r * .3, o.t, r * (o.on ? .85 : .8), { cls: o.on ? null : 't-mute', w: o.on ? 600 : null }); if (o.sub) T(lineG, W - mR + r * .5, o.y + r * 1.35, o.sub, r * .72, { cls: 't-mute' }); });
    // each year's income, by where it came from
    ys.forEach((y, i) => { const o = incOf(y); let acc = 0; const col = G(bars); col.dataset.i = i;
      INC_PARTS.forEach(([key, , pat]) => { const v = o[key]; if (v < 1) return; R(col, X(i) + bw * .14, Y(acc + v), bw * .72, (acc + v - acc) * k, { fill: S.fill(pat) }); acc += v; });
      L(col, X(i) + bw * .14, Y(acc), X(i) + bw * .86, Y(acc), { stroke: S.c('--mi'), 'stroke-width': 1.1 * S.k }); });
    // the tax each year, hanging below the floor: copper federal, then state
    T(taxG, mL - r * .6, yF + r * 1.1, 'tax', r * .78, { a: 'end', cls: 't-irs' });
    ys.forEach((y, i) => { const f = y.tax.total - y.tax.state, s = y.tax.state; R(taxG, X(i) + bw * .14, yF, bw * .72, f * k, { fill: S.fill('f') }); if (s > 1) R(taxG, X(i) + bw * .14, yF + f * k, bw * .72, s * k, { fill: S.fill('s') }); });
  } else {
    // balances: the buckets stacked, labeled at the right
    const pts = ys.map(y => y.startBal).concat([ys[n - 1].growBal]), XA = i => mL + Wp * i / n; let base = pts.map(() => 0);
    BAL_PARTS.forEach(([key, name, pat]) => { const top = pts.map((p, i) => base[i] + p[key]); if (Math.max(...pts.map(p => p[key])) < 1) { base = top; return; }
      let d = `M${XA(0)} ${Y(top[0])}`; for (let i = 1; i < pts.length; i++) d += `L${XA(i)} ${Y(top[i])}`; for (let i = pts.length - 1; i >= 0; i--) d += `L${XA(i)} ${Y(base[i])}`;
      el('path', { d: d + 'Z', fill: S.fill(pat) }, bars); let t2 = `M${XA(0)} ${Y(top[0])}`; for (let i = 1; i < pts.length; i++) t2 += `L${XA(i)} ${Y(top[i])}`; el('path', { d: t2, fill: 'none', stroke: S.c('--mi'), 'stroke-width': S.k }, bars);
      const end = pts[pts.length - 1][key]; if (end > mx * .03) { const ym = Y(base[pts.length - 1] + end / 2); T(lineG, W - mR + r * .5, ym - r * .1, name, r * .78, { cls: 't-mute' }); T(lineG, W - mR + r * .5, ym + r * 1, money(end), r * .9, { cls: 't-gold', w: 600 }); }
      base = top; });
  }
  // the survivor switch
  const fd = res.firstDeathAge; if (fd && P.married) { const i = ys.findIndex(y => y.ageA === fd); if (i > 0) { const x = X(i); L(survG, x, mT - r * .4, x, yF, { stroke: S.c('--ink'), 'stroke-width': S.k, 'stroke-dasharray': `${4 * S.k} ${4 * S.k}` }); const t1 = 'One spouse alone from here', t2 = 'single brackets: each step is about half as wide', far = x + r * .45 + tw(inc ? t2 : t1, r * .8) > W, sx = far ? x - r * .45 : x + r * .45, an = far ? 'end' : 'start'; T(survG, sx, mT + r * .5, t1, r * .8, { a: an, cls: 't-mute' }); if (inc) T(survG, sx, mT + r * 1.6, t2, r * .72, { a: an, cls: 't-mute' }); } }
  // hover or click a year
  svg._tip = key => tipYear(+key.slice(1)); const hits = G(g0);
  ys.forEach((y, i) => hit(hits, X(i), mT, bw, (inc ? YT(mxT) : yF) - mT, 'y' + i));
  bindTips(svg);
  // steps: 1 terraces, 2 income, 3 tax, 4 the survivor
  const shows = [[bars, 2], [taxG, 3], [survG, inc ? 4 : 2]];
  shows.forEach(([g, nn]) => fade(g, prev >= nn, 0));
  const cl = S.clip('bars', 0, 0, prev >= 2 ? W : mL, H); bars.setAttribute('clip-path', cl);
  if (prev !== lev) requestAnimationFrame(() => shows.forEach(([g, nn]) => g === bars ? fade(g, lev >= nn, 0) : fade(g, lev >= nn)));
  const from = prev >= 2 ? W : mL, to = lev >= 2 ? W : mL;
  return tween(from === to ? 0 : 1500, t => S.clips.bars.setAttribute('width', from + (to - from) * t)).then(() => new Promise(res2 => setTimeout(res2, prev !== lev && from === to ? 700 : 0)));
}
function tipYear(i) {
  const res = plan(), y = res.years[i], f = y.flows, o = incOf(y), surv = P.married && y.filing === 'S';
  const who = P.married ? (surv ? `${y.ageA > P.leA ? 'Spouse' : 'You'} alone` : `Ages ${y.ageA} and ${y.ageB}`) : `Age ${y.ageA}`;
  if (YA.view === 'bal') { const b = y.startBal; return { k: `Age ${y.ageA} · start of the year`, t: money(b.V + b.I + b.R + b.A), b: [`<b>IRA and 401(k):</b> ${money(b.I)}`, `<b>Taxable:</b> ${money(b.V)}`, `<b>Roth and HSA:</b> ${money(b.R)}`, b.A > 1 ? `<b>Annuity:</b> ${money(b.A)}` : '', `Tax that year: ${money(y.tax.total)}.`] }; }
  return { k: P.married && !surv ? who : `Age ${y.ageA} · ${who}`, t: money(y.tax.agi) + ' of income', b: [
    o.ss > 1 ? `<b>Social Security and pension, taxed part:</b> ${money(o.ss)}` : '',
    o.ira > 1 ? `<b>From the IRA:</b> ${money(o.ira)}${y.rmd > 1 ? ` (required withdrawal ${money(y.rmd)})` : ''}` : '',
    o.conv > 1 ? `<b>Converted to Roth:</b> ${money(o.conv)}` : '',
    o.ann > 1 ? `<b>Annuity and capital gains:</b> ${money(o.ann)}` : '',
    `<b>Tax:</b> ${money(y.tax.total)} (${money(y.tax.total - y.tax.state)} federal${y.tax.state > 1 ? `, ${money(y.tax.state)} ${stName()}` : ''}). Top bracket ${pct(y.tax.marginal)}.`,
    surv ? 'One spouse files alone this year, so the brackets are the single ones: each step is about half as wide.' : ''] };
}
function panelYears() {
  const res = plan(), ys = res.years, top = ys.reduce((a, y) => y.tax.marginal > a.r ? { r: y.tax.marginal, age: y.ageA } : a, { r: 0, age: ys[0].ageA });
  const over = ys.filter(y => y.tax.marginal > P.target + 1e-9).length, box = $('#d1aPanel');
  box.innerHTML = `
    <div><p class="pk">Lifetime tax, ${planName().toLowerCase()}</p><p class="big">${money(res.lifeTax)}</p><p class="sub">${spanTxt(res)}, in today's dollars</p></div>
    <div class="facts">
      <div><small>Highest bracket reached</small><b style="color:var(--irs)">${pct(top.r)}</b><span>${top.r > 0 ? 'first at age ' + top.age : ''}</span></div>
      <div><small>Years above your line</small><b>${over}</b><span>of ${ys.length}</span></div>
      <div><small>IRA at the end</small><b>${money(res.end.I)}</b></div>
      <div><small>Roth at the end</small><b style="color:var(--gold)">${money(res.end.R)}</b></div>
    </div>
    <div class="rule"></div>
    ${plansHTML()}
    <p class="pfoot">${foot1()}</p>`;
  bindPlans(box, () => DA.render(false, true));
}
function legendYears() {
  const pg = $('#d1a .page'), parts = YA.view === 'inc' ? INC_PARTS : BAL_PARTS.slice().reverse();
  $('#d1aLegend').innerHTML = parts.filter(([key]) => YA.view === 'inc' || plan().years.some(y => y.startBal[key] > 1)).map(([, name, p]) => `<span>${patSw(p)}${name}</span>`).join('') + (YA.view === 'inc' ? `<span>${patSw('f')}Federal tax</span>${P.st.ord > 0 || P.st.cg > 0 ? `<span>${patSw('s')}${stName()} tax</span>` : ''}<span>${lineSw(css(pg, '--ink'))}Your line</span><span>${lineSw(css(pg, '--ghost'), 1.2, '3 3')}Top of each bracket</span>` : '') + '<span class="hint">Click a year for its numbers</span>';
}
const DA = screen('d1', {
  name: 'Years ahead', id: 'd1a',
  page: `<div class="head"><div><h2 id="d1aTitle"></h2><p class="lead" id="d1aLead"></p></div>
      <div class="choice"><span class="choice-k">Show</span><div class="seg" id="yaView"><button data-v="inc" aria-pressed="true">Income and brackets</button><button data-v="bal" aria-pressed="false">What's in each bucket</button></div></div></div>
    <div class="art"><svg id="d1aSvg" aria-label="The years ahead"></svg></div>
    <div class="legend" id="d1aLegend"></div><p class="foot" id="d1aFoot"></p>`,
  render(animate, replay) {
    const res = plan(), ys = res.years, inc = YA.view === 'inc', over = ys.filter(y => y.tax.marginal > P.target + 1e-9).length;
    $('#d1aTitle').innerHTML = inc ? `Year by year, income climbs the same steps. <em>Your line holds it down.</em>` : `The buckets over time: <em>what's left, and where.</em>`;
    $('#d1aLead').textContent = inc ? `Each column is one year's income that counts for tax, stacked by where it came from; the tax hangs below the floor. ${over ? `Under ${planName().toLowerCase()}, ${over} of ${ys.length} years climb above your line.` : `Under ${planName().toLowerCase()}, income stays at or below your line every year.`}`
      : `The start of each year's balance in each bucket, in today's dollars. Under ${planName().toLowerCase()} the IRA ends at ${money(res.end.I)} and the Roth at ${money(res.end.R)}.`;
    $$('#yaView button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === YA.view); b.onclick = () => { if (YA.view === b.dataset.v) return; YA.view = b.dataset.v; DA.render(false, true); }; });
    panelYears(); legendYears();
    $('#d1aFoot').innerHTML = `${ST.ty} tax figures, checked ${fmtDate(TAX[ST.ty].lastVerified)}, kept level in today's dollars. Growth ${pct(P.growth)} a year, inflation ${pct(P.infl)}. · ${LEGAL}`;
    requestAnimationFrame(() => drawYears($('#d1aSvg'), 4, animate || replay ? 1 : 4));
  },
  pic: (svg, lev, prev) => { const v = YA.view; YA.view = 'inc'; const p = drawYears(svg, lev, prev); YA.view = v; return p; },
  steps: [
    { rail: 'The steps, every year', t: () => `The same steps, every year. <em>Your line is the top of ${pct(P.target)}.</em>`, lev: 1 },
    { rail: 'Income', t: () => { const ys = plan().years, over = ys.filter(y => y.tax.marginal > P.target + 1e-9).length; return over ? `Each year's income climbs the steps. <em>${over} of ${ys.length} years go past your line.</em>` : `Each year's income climbs the steps, <em>and stays at or under your line.</em>`; }, lev: 2, nums: () => { const ys = plan().years; return [['Highest bracket', pct(Math.max(...ys.map(y => y.tax.marginal))), 'c'], ['Converted, in all', money(ys.reduce((a, y) => a + (y.flows.conv || 0), 0)), 'g']]; } },
    { rail: 'Tax', t: () => `The tax each year hangs below the floor: <em>${money(plan().lifeTax)} in all.</em>`, lev: 3, nums: () => [['Lifetime tax', money(plan().lifeTax), 'c'], ['Heirs keep', money(plan().legacy.total), 'g']] },
    { rail: 'One alone', t: () => P.married && plan().firstDeathAge ? `When one spouse is alone, <em>the steps get narrower.</em>` : `The plan runs ${spanTxt(plan())}. <em>Every year at today's brackets.</em>`, lev: 4, nums: () => P.married && plan().firstDeathAge ? [['Alone from age', String(plan().firstDeathAge), ''], ['Spending then', pct(P.survPct) + ' of today', '']] : [] }]
});

/* ---------- What heirs keep ---------- */
const HK = { to: 'kids' };
const perDollar = () => { const h = P.heirRate, kids = HK.to === 'kids', ab = P.annBasisPct;
  return [['Taxable', 1, 'The step-up in basis wipes out the gain.'], ['Roth and HSA', 1, 'Comes out tax-free.'], ['IRA and 401(k)', kids ? 1 - h : 1, kids ? `Taxed at your heirs' ${pct(h)}, usually within 10 years.` : 'A charity pays no income tax.'], ['Annuity', kids ? ab + (1 - ab) * (1 - h) : 1, kids ? `The gain is taxed at ${pct(h)}, with no step-up.` : 'A charity pays no income tax.']]; };
const HEIR_PARTS = [['taxable', 'Taxable', 'gl'], ['roth', 'Roth', 'gd'], ['ira', 'IRA, after their tax', 'g'], ['annuity', 'Annuity, after their tax', 'gv']];
const heirTax = L => (L.iraGross - L.ira) + (L.annGross - L.annuity);
function drawHeirs(svg, lev = 2, prev = 2) {
  const S = stage(svg), { W, H, r, k } = S, g0 = G(svg), per = perDollar(), kids = HK.to === 'kids';
  const lab = r * 12.5, vx = W - r * 8.2, bw = vx - lab - r * 1.2;
  // part 1: a dollar left in each bucket
  const g1 = G(g0), rowH = Math.min(r * 2.1, H * .06), y1 = r * 1.6;
  T(g1, 0, y1, kids ? 'A dollar left in each bucket, to your children' : 'A dollar left in each bucket, to a charity', r * 1.05, { w: 600 });
  per.forEach(([n, v, d], i) => { const y = y1 + r * 1.3 + i * (rowH + r * .6);
    T(g1, 0, y + rowH * .62, n, r * .95, { cls: 't-mute' });
    R(g1, lab, y, bw * v, rowH, { fill: S.fill('g') });
    if (v < 1) R(g1, lab + bw * v, y, bw * (1 - v), rowH, { fill: S.fill('o') });
    L(g1, lab + bw, y - r * .2, lab + bw, y + rowH + r * .2, { stroke: S.c('--ink'), 'stroke-width': k });
    T(g1, vx, y + rowH * .78, '$' + v.toFixed(2), r * 1.6, { cls: 't-rate' + (v < 1 ? ' t-irs' : ' t-gold') });
  });
  const y1b = y1 + r * 1.3 + 4 * (rowH + r * .6);
  // part 2: what heirs keep under each plan
  const g2 = G(g0), y2 = y1b + r * 3.4, avail = H - y2 - r * 1.6, ph = Math.min(r * 3.2, (avail - r * 1.6) / 4 - r * .9);
  let mx = 0; STRATS.forEach(s => { const L2 = R1[s.k].legacy; mx = Math.max(mx, L2.taxable + L2.roth + L2.iraGross + L2.annGross); });
  T(g2, 0, y2, 'What your heirs keep, under each plan', r * 1.05, { w: 600 });
  STRATS.forEach((s, i) => { const L2 = R1[s.k].legacy, y = y2 + r * 1.4 + i * (ph + r * .9), on = s.k === ST.plan; let x = lab;
    T(g2, 0, y + ph * .45, s.name, r * .95, { w: on ? 600 : null, cls: on ? null : 't-mute' });
    HEIR_PARTS.forEach(([key, , pat]) => { const v = L2[key]; if (v < 1) return; const w = v / mx * bw; R(g2, x, y, w, ph, { fill: S.fill(pat) }); x += w; });
    const tx = heirTax(L2); if (tx > 1) R(g2, x, y, tx / mx * bw, ph, { fill: S.fill('o') });
    if (on) R(g2, lab - r * .5, y - r * .3, bw + r * 1, ph + r * .6, { fill: 'none', stroke: S.c('--ink'), 'stroke-width': 1.2 * k });
    T(g2, vx, y + ph * .55, money(L2.taxable + L2.roth + L2.ira + L2.annuity), r * 1.5, { cls: 't-rate' + (on ? ' t-gold' : '') });
    T(g2, vx, y + ph * .55 + r * 1.1, 'their tax ' + money(tx), r * .78, { cls: 't-irs' });
  });
  svg._tip = key => tipHeirs(key); const hits = G(g0);
  per.forEach((_, i) => hit(hits, 0, y1 + r * 1.3 + i * (rowH + r * .6) - r * .3, W, rowH + r * .6, 'p' + i));
  STRATS.forEach((s, i) => hit(hits, 0, y2 + r * 1.4 + i * (ph + r * .9) - r * .4, W, ph + r * .8, 'h' + i));
  bindTips(svg);
  // steps: 1 the dollar, 2 the plans
  const c1 = S.clip('a', 0, 0, prev >= 1 ? W : lab, H), c2 = S.clip('b', 0, 0, prev >= 2 ? W : lab, H);
  [...g1.querySelectorAll('rect')].forEach(e => e.setAttribute('clip-path', c1)); [...g2.querySelectorAll('rect')].forEach(e => e.setAttribute('clip-path', c2));
  fade(g1, prev >= 1, 0); fade(g2, prev >= 2, 0);
  const grow = (n, clip) => { const a = prev >= n ? W : lab, z = lev >= n ? W : lab; if (a === z) return Promise.resolve(); return tween(1300, t => S.clips[clip].setAttribute('width', a + (z - a) * t)); };
  requestAnimationFrame(() => { fade(g1, lev >= 1, 600); fade(g2, lev >= 2, 600); });
  return Promise.all([grow(1, 'a'), grow(2, 'b')]);
}
function tipHeirs(key) {
  const h = P.heirRate;
  if (key[0] === 'p') { const [n, v, d] = perDollar()[+key.slice(1)]; return { k: n + ' · per dollar left', t: '$' + v.toFixed(2), b: [d, HK.to === 'kids' ? (v < 1 ? `The copper part is their income tax at ${pct(h)}, the rate you set for your heirs. An inherited IRA generally has to be emptied within 10 years, often in their peak earning years.` : 'This bucket arrives whole.') : 'Every bucket is worth a full dollar to a charity, so the IRA, worth the least to your children, is the natural one to give. Before then, gifts straight from the IRA from age 70½ do the same.'] }; }
  const s = STRATS[+key.slice(1)], L2 = R1[s.k].legacy, tx = heirTax(L2);
  return { k: s.name, t: money(L2.taxable + L2.roth + L2.ira + L2.annuity) + ' kept', b: [s.short, `<b>Taxable:</b> ${money(L2.taxable)} · <b>Roth:</b> ${money(L2.roth)} · <b>IRA after their tax:</b> ${money(L2.ira)}${L2.annGross > 1 ? ` · <b>Annuity after their tax:</b> ${money(L2.annuity)}` : ''}`, `Their income tax on what's left: ${money(tx)}. Your own tax along the way: ${money(R1[s.k].lifeTax)}.`] };
}
function notesHeirs() {
  const p = P, r = plan(), y = r.years[0], T2 = TAX[p.ty], n = [];
  if (p.married && r.firstDeathAge) { const tIdx = RATES.indexOf(p.target); n.push(['The survivor years', `In this plan one spouse is alone from about age ${r.firstDeathAge} and files single. The top of ${pct(p.target)} drops from ${usd(T2.MFJ.br[tIdx])} to ${usd(T2.S.br[tIdx])} of taxable income while the IRA is still there. Converting while both are alive uses the wider brackets.`]); }
  const thr = T2.irmaa[p.married ? 'MFJ' : 'S']; n.push(['Medicare premiums, worth a look', `This year's income under ${planName().toLowerCase()} is about ${money(y.tax.magi)}. Medicare looks back two years, and surcharges start above ${money(thr)} for ${p.married ? 'joint filers' : 'single filers'}; this year would ${y.tax.magi > thr ? 'land above' : 'stay under'} that line.`]);
  n.push(['Annuities and trusts', 'Heirs get no step-up on annuity gains and pay ordinary income tax on them. A trust named as beneficiary generally has to take the money out within five years.']);
  n.push(['Estate tax', p.stKey === 'IL' ? `Tax paid on conversions also leaves the estate. That matters most above the Illinois exemption (${usd(T2.estate.IL)} a person, not portable) or the federal one (${usd(T2.estate.fed)} a person in ${p.ty}). Not modeled here.` : `Tax paid on conversions also leaves the estate, which matters above the federal exemption (${usd(T2.estate.fed)} a person in ${p.ty}) or a state estate tax. Not modeled here.`]);
  $('#d1hNotes').innerHTML = `<p class="nk">Worth considering with your advisor team, your CPA and your estate attorney</p><div class="ngrid">${n.map(([h, t]) => `<div><h4>${h}</h4><p>${t}</p></div>`).join('')}</div>`;
}
function panelHeirs() {
  const res = plan(), L2 = res.legacy, box = $('#d1hPanel'), best = STRATS.reduce((a, s) => R1[s.k].legacy.total > R1[a].legacy.total ? s.k : a, STRATS[0].k);
  box.innerHTML = `
    <div><p class="pk">Heirs keep, ${planName().toLowerCase()}</p><p class="big" style="color:var(--gold)">${money(L2.total)}</p><p class="sub">after their own income tax, in today's dollars</p></div>
    <div class="facts">
      <div><small>Their tax</small><b style="color:var(--irs)">${money(heirTax(L2))}</b><span>at ${pct(P.heirRate)}</span></div>
      <div><small>Your lifetime tax</small><b>${money(res.lifeTax)}</b></div>
      <div><small>Left in the IRA</small><b>${money(L2.iraGross)}</b></div>
      <div><small>Left in the Roth</small><b style="color:var(--gold)">${money(L2.roth)}</b></div>
    </div>
    <div class="rule"></div>
    ${plansHTML(r => money(r.legacy.total), 'The plan · heirs keep')}
    <p class="note">${R1[best].legacy.total - L2.total < 1000 ? (best === ST.plan || STRATS.every(s => Math.abs(R1[s.k].legacy.total - L2.total) < 1000) ? 'Every plan leaves your heirs about the same here.' : 'This plan leaves your heirs the most.') : best === ST.plan ? 'This plan leaves your heirs the most.' : `${STRATS.find(s => s.k === best).name} leaves them ${money(R1[best].legacy.total - L2.total)} more.`}</p>
    <p class="pfoot">${foot1()}</p>`;
  bindPlans(box, () => DH.render(false, true));
}
const DH = screen('d1', {
  name: 'What heirs keep', id: 'd1h',
  page: `<div class="head"><div><p class="eyebrow">What your heirs keep</p><h2>Not every dollar arrives whole.</h2><p class="lead" id="d1hLead"></p></div>
      <div class="choice"><span class="choice-k">Left to</span><div class="seg" id="hkTo"><button data-v="kids" aria-pressed="true">Your children</button><button data-v="charity" aria-pressed="false">A charity</button></div></div></div>
    <div class="art mid"><svg id="d1hSvg" aria-label="What heirs keep"></svg></div>
    <div class="legend" id="d1hLegend"></div><div class="notes" id="d1hNotes"></div><p class="foot" id="d1hFoot"></p>`,
  render(animate, replay) {
    const h = P.heirRate;
    $('#d1hLead').textContent = HK.to === 'kids' ? `Taxable and Roth dollars arrive whole. An inherited IRA is taxed at your heirs' rate, set here at ${pct(h)}. So a dollar left in the IRA is worth less to them than a dollar converted or spent.` : 'A charity pays no income tax, so every bucket is worth a full dollar to it. That makes the IRA, worth the least to your children, the natural bucket to give.';
    $$('#hkTo button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === HK.to); b.onclick = () => { if (HK.to === b.dataset.v) return; HK.to = b.dataset.v; DH.render(false, true); }; });
    $('#d1hLegend').innerHTML = HEIR_PARTS.filter(([key]) => key !== 'annuity' || P.annuity > 0).map(([, n, p]) => `<span>${patSw(p)}${n}</span>`).join('') + `<span>${patSw('o')}Heirs' income tax</span><span class="hint">Click a row for its numbers</span>`;
    panelHeirs(); notesHeirs();
    $('#d1hFoot').innerHTML = `At the end of the plan, in today's dollars. Taxable money gets a step-up in basis; Roth passes whole; IRA money is reduced by the heirs' rate; annuity gains are taxed at it. · ${LEGAL}`;
    requestAnimationFrame(() => drawHeirs($('#d1hSvg'), 2, animate ? 0 : replay ? 1 : 2));
  },
  pic: (svg, lev, prev) => { const v = HK.to; HK.to = 'kids'; const p = drawHeirs(svg, lev, prev); HK.to = v; return p; },
  steps: [
    { rail: 'A dollar left', t: () => `A dollar left in the IRA <em>reaches your children as $${(1 - P.heirRate).toFixed(2)}.</em>`, lev: 1, nums: () => [['Their tax rate', pct(P.heirRate), 'c']] },
    { rail: 'By plan', t: () => { const best = STRATS.reduce((a, s) => R1[s.k].legacy.total > R1[a].legacy.total ? s.k : a, STRATS[0].k); return `Under each plan, what they keep. <em>${STRATS.find(s => s.k === best).name} leaves them the most.</em>`; }, lev: 2, nums: () => [['Heirs keep', money(plan().legacy.total), 'g'], ['Their tax', money(heirTax(plan().legacy)), 'c']] }]
});
