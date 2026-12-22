/* ---------- Present: its own mode, the presenter sets the pace ----------
   Each screen with a picture offers steps: { rail, t(), lev, nums() }. Present walks a door's screens in order.
   → / Space / Page Down: forward. ← / Page Up: back. F or End: the whole screen at once. Home: first step. Esc: leave.
   Nothing runs on a timer; a step settles before the next one starts (one press waits its turn). */
const PV = { on: false, door: 'd1', list: [], i: 0, lev: 0, scr: null, busy: false, queue: null };
function pvList(door) { const out = []; SCR[door].forEach((o, si) => (o.steps || []).forEach((s, k) => out.push({ ...s, o, si, k, n: o.steps.length }))); return out; }
function pvOpen() {
  PV.door = ST.screen === 'd2' ? 'd2' : 'd1'; PV.list = pvList(PV.door); PV.on = true; PV.scr = null; PV.lev = 0;
  const here = cur(), start = Math.max(0, PV.list.findIndex(s => s.o === here));
  $('#pv').hidden = false; drawerClose(); tipHide(true);
  const groups = SCR[PV.door].filter(o => o.steps && o.steps.length);
  $('#pvRail').innerHTML = groups.map(o => `<li data-id="${o.id}"><span>${o.name}</span><i>${o.steps.map(() => '<b></b>').join('')}</i></li>`).join('');
  $$('#pvRail li').forEach(li => li.onclick = () => pvGo(PV.list.findIndex(s => s.o.id === li.dataset.id)));
  pvShow(start);
}
function pvExit() { PV.on = false; PV.queue = null; $('#pv').hidden = true; tipHide(true); drawerClose(); const s = PV.list[PV.i]; if (s && ST.screen !== 'cover') go(PV.door, s.si); else redraw(false); }
async function pvShow(i, still) {
  const s = PV.list[i]; if (!s) return; PV.busy = true;
  const same = PV.scr === s.o, prev = still ? s.lev : same ? PV.lev : 0;
  PV.i = i; PV.scr = s.o; PV.lev = s.lev;
  $('#pvEye').textContent = String(s.si + 1).padStart(2, '0') + ' · ' + s.o.name; $('#pvTitle').innerHTML = s.t();
  $$('#pvRail li').forEach(li => { const on = li.dataset.id === s.o.id, before = PV.list.findIndex(x => x.o.id === li.dataset.id) < i; li.className = on ? 'now' : before ? 'done' : ''; li.querySelectorAll('b').forEach((b, k) => b.className = on && k <= s.k ? 'on' : ''); });
  $('#pvBack').disabled = i === 0; const nx = PV.list[i + 1]; $('#pvNext').textContent = !nx ? 'Done' : nx.o === s.o ? 'Next' : 'Next: ' + nx.o.name;
  const nums = s.nums ? s.nums() : []; $('#pvNums').innerHTML = nums.map(([a, b, c]) => `<div><small>${a}</small><b class="${c || ''}">${b}</b></div>`).join('');
  const art = $('.pv-art'); art.classList.toggle('swap', !same && !still);
  const done = s.o.pic($('#pvSvg'), s.lev, prev);
  if (!same && !still && !RM) art.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.4,0,.2,1)' });
  setTimeout(() => $$('#pvNums div').forEach((d, j) => setTimeout(() => d.classList.add('in'), RM ? 0 : 250 + j * 160)), RM ? 0 : 500);
  await done; PV.busy = false; if (PV.queue != null) { const q = PV.queue; PV.queue = null; q(); }
}
function pvGo(i) { if (i < 0) return; if (i >= PV.list.length) return pvExit(); if (PV.busy) { PV.queue = () => pvGo(i); return; } pvShow(i); }
function pvAll() { PV.queue = null; PV.busy = false; const s = PV.list[PV.i]; const last = PV.list.findIndex(x => x.o === s.o && x.k === x.n - 1); pvShow(last); }
function pvRefresh() { if (!PV.on) return; PV.list = pvList(PV.door); pvShow(Math.min(PV.i, PV.list.length - 1), true); }
$('#present').onclick = () => { if (ST.screen === 'cover') go('d1'); requestAnimationFrame(pvOpen); };
$('#pvNext').onclick = () => pvGo(PV.i + 1); $('#pvBack').onclick = () => pvGo(PV.i - 1); $('#pvExit').onclick = pvExit; $('#pvHome').onclick = () => { pvExit(); go('cover'); window.scrollTo(0, 0); }; $('#pvAll').onclick = pvAll;
$('#pvHh').onclick = () => $('#drawer').hidden ? drawerOpen() : drawerClose();
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea,select')) { if (e.key === 'Escape') { e.target.blur(); drawerClose(); } return; }
  if (e.key === 'Escape' && !$('#tip').hidden) { e.preventDefault(); tipHide(true); return; }
  if (e.key === 'Escape' && !$('#drawer').hidden) { e.preventDefault(); drawerClose(); return; }
  if (e.key === 'Escape' && !$('#figPop').hidden) { e.preventDefault(); $('#figPop').hidden = true; return; }
  if (PV.on) {
    if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); pvGo(PV.i + 1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); pvGo(PV.i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); pvGo(0); }
    else if (e.key === 'End' || e.key === 'f' || e.key === 'F') { e.preventDefault(); pvAll(); }
    else if (e.key === 'Escape') { e.preventDefault(); pvExit(); }
  } else if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); $('#present').click(); }
});

/* ---------- start ---------- */
compute(); figs(); go('cover'); figPull();
