/* Graph widgets for the ADM písomka 2 blocks (tg8–tga): two-column Hamilton sheet,
 * Fermat point / Steiner network, matching (lecture 12), the fixed test data and the
 * self-generating 90-minute exam. Needs graphs.js (window.TG) loaded first. */
(function () {
'use strict';
const TG = window.TG;
if (!TG) return;
const { G, wspec, stepper, L2, num, fbShow, clearMarks, BTN } = TG;
const T2 = (k, v) => window.FT.T(k, v);
const $id = id => document.getElementById(id);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dc = x => (Math.round(x * 100) / 100).toFixed(2).replace('.', ',');
const fmtV = x => Number.isInteger(x) ? String(x) : dc(x);

/* seeded random: the same seed gives the same exam after a reload */
function prng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seeded(seed, fn) { const o = Math.random; Math.random = prng(seed); try { return fn(); } finally { Math.random = o; } }

/* ================= Hamiltonian cycle: steps of NN / cheapest link / nearest insertion ================= */
const ek = (a, b) => a < b ? a + b : b + a;
const cycSet = c => new Set(c.map((v, i) => ek(v, c[(i + 1) % c.length])));
const HAMA = {
  nn: T2('tg2.s001'),
  cl: T2('tg2.s002'),
  ni: T2('tg2.s003')
};
function kW(V, s) { const W = {}; V.forEach(v => W[v] = {}); s.split(' ').forEach(t => { W[t[0]][t[1]] = W[t[1]][t[0]] = +t.slice(2); }); return W; }
function hamSteps(V, W, alg, start) {
  const n = V.length, w = (a, b) => W[a][b], st = [], push = (set, cap) => st.push({ set: new Set(set), cap });
  if (alg === 'nn') {
    const r = [start], set = new Set();
    while (r.length < n) {
      const u = r[r.length - 1], cand = V.filter(x => !r.includes(x)), v = cand.reduce((a, b) => w(u, b) < w(u, a) ? b : a);
      set.add(ek(u, v)); r.push(v);
      push(set, T2('tg2.s004', { p0: u }) + cand.map(x => `${u}${x} = ${w(u, x)}`).join(', ') + ` → <b>${u}${v} (${w(u, v)})</b>`);
    }
    const z = r[n - 1]; set.add(ek(z, start));
    push(set, T2('tg2.s005', { p0: z, p1: start, p2: w(z, start) }));
    return st;
  }
  if (alg === 'cl') {
    const E = []; V.forEach(a => V.forEach(b => { if (a < b) E.push([a, b, w(a, b)]); }));
    E.sort((x, y) => x[2] - y[2]);
    const deg = {}, par = {}; V.forEach(v => { deg[v] = 0; par[v] = v; });
    const f = x => par[x] === x ? x : (par[x] = f(par[x])), set = new Set();
    let rej = [];
    for (const [a, b, x] of E) {
      if (set.size === n) break;
      if (deg[a] === 2 || deg[b] === 2) { rej.push(`${a}${b} (${x}) ✗ ` + T2('tg2.s006')); continue; }
      if (f(a) === f(b) && set.size < n - 1) { rej.push(`${a}${b} (${x}) ✗ ` + T2('tg2.s007')); continue; }
      set.add(ek(a, b)); deg[a]++; deg[b]++; par[f(a)] = f(b);
      push(set, (rej.length ? rej.join('; ') + '; ' : '') + `<b>${a}${b} (${x}) ✓</b>` +
        (set.size === n - 1 ? T2('tg2.s008') : set.size === n ? T2('tg2.s009') : ''));
      rej = [];
    }
    return st;
  }
  let best = null;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!best || w(V[i], V[j]) < best[2]) best = [V[i], V[j], w(V[i], V[j])];
  const [u, v] = best; let t = [u, v];
  push(new Set([ek(u, v)]), T2('tg2.s010', { p0: u, p1: v, p2: best[2] }));
  const rest = V.filter(x => !t.includes(x)), x1 = rest.reduce((a, b) => w(u, b) + w(v, b) < w(u, a) + w(v, a) ? b : a);
  t = [u, v, x1];
  push(cycSet(t), rest.map(x => `${x}: ${w(u, x)} + ${w(v, x)} = ${w(u, x) + w(v, x)}`).join(', ') + T2('tg2.s011', { p0: u, p1: v, p2: x1 }));
  while (t.length < n) {
    const opts = [];
    V.filter(x => !t.includes(x)).forEach(x => t.forEach((a, i) => { const b = t[(i + 1) % t.length]; opts.push({ x, i, a, b, inc: w(a, x) + w(x, b) - w(a, b) }); }));
    const o = opts.reduce((p, q) => q.inc < p.inc ? q : p);
    t.splice(o.i + 1, 0, o.x);
    push(cycSet(t), T2('tg2.s012', { p0: o.a, p1: o.x, p2: o.b, p3: w(o.a, o.x), p4: w(o.x, o.b), p5: w(o.a, o.b), p6: o.inc }));
  }
  return st;
}

/* the sheet: two columns, one copy of the graph per iteration, a new pen colour in every copy */
const PENS = 8;
const cycTxt = c => c.concat(c[0]).join('-');
const hamGraph = (V, W) => TG.kgraph(V, W, false);   // the weight layout lives in graphs.js
function hamSheet(el, cfg) {
  // a redraw into the same element must not keep the listeners of the previous sheet (they would redraw old graphs)
  const fresh = el.cloneNode(false); el.replaceWith(fresh); el = fresh;
  const g = hamGraph(cfg.V, cfg.W), mode = cfg.mode || 'practice', edit = mode !== 'demo';
  const keyOf = i => ek(g.edges[i][0], g.edges[i][1]), wOf = k => cfg.W[k[0]][k[1]];
  const idxOf = {}; g.edges.forEach((e, i) => idxOf[keyOf(i)] = i);
  const cols = cfg.cols.map(c => {
    const steps = hamSteps(cfg.V, cfg.W, c.alg, c.start), sol = TG.tspSolve(cfg.V, cfg.W, c.alg, c.start, false);
    return Object.assign({}, c, { steps, sol, add: steps.map(() => new Set()), del: steps.map(() => new Set()), xx: steps.map(() => new Set()) });
  });
  let xmode = false;
  const stateAt = (c, k) => { const m = new Map(); for (let j = 0; j <= k; j++) { c.del[j].forEach(e => m.delete(e)); c.add[j].forEach(e => { if (!m.has(e)) m.set(e, j); }); } return m; };
  const btns = mode === 'demo' ? '' : `<div class="ctl"><button type="button" class="btn xm">✗ ${T2('tg2.s013')}</button><button type="button" class="btn clr">${T2('tg2.s014')}</button>` +
    (mode === 'practice' ? `<button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button>` : '') + '</div>';
  const ansRow = ci => mode !== 'practice' ? '' : `<div class="ctl"><label>${T2('tg2.s015')}: <input class="tx cyc" data-c="${ci}" placeholder="A-…-A" autocomplete="off"></label><label>${T2('tg2.s016')}: <input class="ci cw" data-c="${ci}" autocomplete="off"></label></div>` +
    (cfg.path ? `<div class="ctl"><label>${T2('tg2.s017')}: <input class="tx pth" data-c="${ci}" placeholder="A-…" autocomplete="off"></label><label>${T2('tg2.s016')}: <input class="ci pw" data-c="${ci}" autocomplete="off"></label></div>` : '');
  const mx = `<details class="hs-mx" open><summary>${T2('tg2.s018')}</summary><div class="scroll">${TG.matrixHTML(g)}</div></details>`;
  el.innerHTML = btns + mx + `<div class="hs">${cols.map((c, ci) => `<div class="hs-col"><h4>${HAMA[c.alg]}${c.alg === 'nn' ? ` · ${T2('tg2.s019')} <b>${c.start}</b>` : ''}</h4>
    ${c.steps.map((_, k) => `<div class="hs-cp" data-c="${ci}" data-k="${k}"><div class="hs-lbl"><span class="pen p${k % PENS + 1}"></span>${k + 1}. ${T2('tg2.s020')}<span class="hs-sum"></span></div><div class="hs-svg"></div></div>`).join('')}
    ${ansRow(ci)}<ol class="log hs-log"></ol></div>`).join('')}</div><div class="fb" hidden></div>`;
  const $ = q => el.querySelector(q);
  function drawCopy(ci, k) {
    const c = cols[ci], cur = stateAt(c, k), ec = {};
    cur.forEach((j, e) => { ec[idxOf[e]] = { c: 'p' + (j % PENS + 1) + (j === k ? ' now' : '') }; });
    c.del[k].forEach(e => { ec[idxOf[e]] = { c: 'del' }; });
    c.xx[k].forEach(e => { if (!cur.has(e)) ec[idxOf[e]] = { c: 'xx' }; });
    const extra = [...c.xx[k]].filter(e => !cur.has(e)).map(e => { const [a, b] = [g.nodes[e[0]], g.nodes[e[1]]]; return `<text class="xmk" x="${(a[0] + b[0]) / 2}" y="${(a[1] + b[1]) / 2}" text-anchor="middle" dominant-baseline="central">✗</text>`; }).join('');
    const box = el.querySelector(`.hs-cp[data-c="${ci}"][data-k="${k}"]`);
    box.querySelector('.hs-svg').innerHTML = G(Object.assign(wspec(g, { ec, click: edit, hl: c.alg === 'nn' ? [c.start] : [] }), { extra }));
    const sum = [...cur.keys()].reduce((s, e) => s + wOf(e), 0);
    box.querySelector('.hs-sum').textContent = cur.size ? ` · Σ = ${sum}` : '';
  }
  const drawAll = () => cols.forEach((c, ci) => c.steps.forEach((_, k) => drawCopy(ci, k)));
  function solveCol(ci) {
    const c = cols[ci];
    c.steps.forEach((s, k) => {
      const prev = k ? c.steps[k - 1].set : new Set();
      c.add[k] = new Set([...s.set].filter(e => !prev.has(e))); c.del[k] = new Set([...prev].filter(e => !s.set.has(e))); c.xx[k] = new Set();
    });
    const sol = c.sol, path = sol.path;
    el.querySelectorAll('.hs-log')[ci].innerHTML = c.steps.map((s, k) => `<li>${s.cap}</li>`).join('') +
      `<li>${T2('tg2.s021')} <b>${cycTxt(sol.cyc)}</b>, ${T2('tg2.s016')} = ${sol.cyc.map((v, i) => cfg.W[v][sol.cyc[(i + 1) % sol.cyc.length]]).join(' + ')} = <b>${sol.weight}</b></li>` +
      `<li>${T2('tg2.s022')} <b>${path.join('-')}</b> = ${sol.pweight}</li>`;
    const cy = el.querySelector(`.cyc[data-c="${ci}"]`); if (cy) { cy.value = cycTxt(sol.cyc); el.querySelector(`.cw[data-c="${ci}"]`).value = sol.weight; }
    const pt = el.querySelector(`.pth[data-c="${ci}"]`); if (pt) { pt.value = path.join('-'); el.querySelector(`.pw[data-c="${ci}"]`).value = sol.pweight; }
  }
  function check() {
    clearMarks(el); const errs = [];
    cols.forEach((c, ci) => {
      let bad = 0;
      c.steps.forEach((s, k) => {
        const cur = new Set(stateAt(c, k).keys()), ok = cur.size === s.set.size && [...cur].every(e => s.set.has(e));
        const box = el.querySelector(`.hs-cp[data-c="${ci}"][data-k="${k}"]`); box.classList.toggle('ok', ok); box.classList.toggle('bad', !ok); if (!ok) bad++;
      });
      if (bad) errs.push(T2('tg2.s023', { p0: HAMA[c.alg], p1: bad, p2: c.steps.length }));
      const cy = el.querySelector(`.cyc[data-c="${ci}"]`), cw = el.querySelector(`.cw[data-c="${ci}"]`);
      const L = (cy.value.toUpperCase().match(/[A-Z]/g) || []); if (L.length > 1 && L[0] === L[L.length - 1]) L.pop();
      const okC = L.length === cfg.V.length && new Set(L).size === L.length && [...cycSet(L)].every(e => cycSet(c.sol.cyc).has(e));
      const okW = num(cw.value) === c.sol.weight;
      cy.classList.add(okC ? 'ok-c' : 'bad-c'); cw.classList.add(okW ? 'ok-c' : 'bad-c');
      if (!okC) errs.push(T2('tg2.s024', { p0: HAMA[c.alg] }));
      if (!okW) errs.push(T2('tg2.s025', { p0: HAMA[c.alg] }));
      const pt = el.querySelector(`.pth[data-c="${ci}"]`), pw = el.querySelector(`.pw[data-c="${ci}"]`);
      if (pt) {
        const P = pt.value.toUpperCase().match(/[A-Z]/g) || [], sp = c.sol.path.join(''), okP = P.join('') === sp || P.slice().reverse().join('') === sp, okPW = num(pw.value) === c.sol.pweight;
        pt.classList.add(okP ? 'ok-c' : 'bad-c'); pw.classList.add(okPW ? 'ok-c' : 'bad-c');
        if (!okP) errs.push(T2('tg2.s026', { p0: HAMA[c.alg] }));
        if (!okPW) errs.push(T2('tg2.s027', { p0: HAMA[c.alg] }));
      }
    });
    fbShow($('.fb'), !errs.length, errs);
  }
  // hover: the edge, its weight and its table cells light up in every copy
  let hovI = -1;
  const setHov = i => {
    if (i === hovI) return; hovI = i;
    el.querySelectorAll('.hov').forEach(x => x.classList.remove('hov'));
    if (i < 0) return;
    el.querySelectorAll('.hs-svg svg').forEach(sv => { const pe = sv.querySelectorAll('path.ed')[i], te = sv.querySelectorAll('text.el')[i]; if (pe) pe.classList.add('hov'); if (te) te.classList.add('hov'); });
    el.querySelectorAll(`td.mc[data-e="${i}"]`).forEach(td => td.classList.add('hov'));
  };
  el.addEventListener('mouseover', e => {
    const h = e.target.closest('.hit, td.mc'), t = e.target.closest('text.el');
    if (h) setHov(+h.dataset.e);
    else if (t) setHov([...t.ownerSVGElement.querySelectorAll('text.el')].indexOf(t));
    else setHov(-1);
  });
  el.addEventListener('mouseleave', () => setHov(-1));
  el.addEventListener('click', e => {
    const h = e.target.closest('.hit');
    if (h && edit) {
      const box = h.closest('.hs-cp'), ci = +box.dataset.c, k = +box.dataset.k, c = cols[ci], key = keyOf(+h.dataset.e);
      if (xmode) { c.xx[k].has(key) ? c.xx[k].delete(key) : c.xx[k].add(key); }
      else {
        const before = stateAt(c, k - 1);
        if (c.add[k].has(key)) c.add[k].delete(key);
        else if (c.del[k].has(key)) c.del[k].delete(key);
        else if (before.has(key)) c.del[k].add(key);
        else c.add[k].add(key);
      }
      for (let j = k; j < c.steps.length; j++) drawCopy(ci, j);
      box.classList.remove('ok', 'bad'); return;
    }
    if (e.target.closest('.xm')) { xmode = !xmode; e.target.closest('.xm').classList.toggle('pri', xmode); }
    if (e.target.closest('.clr')) { cols.forEach(c => c.steps.forEach((_, k) => { c.add[k].clear(); c.del[k].clear(); c.xx[k].clear(); })); el.querySelectorAll('.hs-log').forEach(x => x.innerHTML = ''); el.querySelectorAll('.hs-cp').forEach(b => b.classList.remove('ok', 'bad')); $('.fb').hidden = true; drawAll(); }
    if (e.target.closest('.chk')) check();
    if (e.target.closest('.sol')) { cols.forEach((_, ci) => solveCol(ci)); drawAll(); check(); }
  });
  if (mode === 'demo') cols.forEach((_, ci) => solveCol(ci));
  drawAll();
  return { cols };
}
function genHam(root) {
  root.innerHTML = `<div class="ctl"><label>K<sub>n</sub>: <select class="n">${[4, 5, 6, 7, 8, 9, 10].map(k => `<option ${k === 6 ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>${T2('tg2.s028')}: <select class="a1">${Object.entries(HAMA).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
    <label>${T2('tg2.s029')}: <select class="a2">${Object.entries(HAMA).map(([k, t]) => `<option value="${k}" ${k === 'cl' ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <button type="button" class="btn new">${T2('tg2.s030')}</button></div><div class="sheet"></div>`;
  const $ = q => root.querySelector(q);
  let H;
  const make = () => { H = hamGen(+$('.n').value); draw(); };
  const draw = () => hamSheet($('.sheet'), { V: H.V, W: H.W, cols: [{ alg: $('.a1').value, start: H.start }, { alg: $('.a2').value, start: H.start }], mode: 'practice' });
  root.querySelector('.ctl').addEventListener('change', e => e.target.matches('.n') ? make() : draw());
  root.querySelector('.new').addEventListener('click', make);
  make();
}
function hamGen(n = 6) {
  const V = 'ABCDEFGHIJ'.slice(0, n).split(''), top = n <= 6 ? 25 : n * (n - 1) / 2 + 12;   // K6 keeps 1..25 so saved exam seeds give the same graphs
  for (let tr = 0; ; tr++) {
    const vals = shuffle([...Array(top).keys()].map(x => x + 1)), W = {}; V.forEach(v => W[v] = {});
    let k = 0; V.forEach((a, i) => V.slice(i + 1).forEach(b => { W[a][b] = W[b][a] = vals[k++]; }));
    const start = V[rnd(0, n - 1)], a = TG.tspSolve(V, W, 'nn', start, false), b = TG.tspSolve(V, W, 'cl', start, false);
    if (a.weight !== b.weight || tr > 400) return { V, W, start };
  }
}

/* ================= Fermat point and Steiner network ================= */
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
function ang(o, a, b) {
  const u = [a[0] - o[0], a[1] - o[1]], v = [b[0] - o[0], b[1] - o[1]];
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))))) * 180 / Math.PI;
}
function apex(a, b, away) {   // third vertex of the equilateral triangle on ab, on the side away from "away"
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [b[0] - a[0], b[1] - a[1]], h = Math.sqrt(3) / 2;
  const c1 = [m[0] - d[1] * h, m[1] + d[0] * h], c2 = [m[0] + d[1] * h, m[1] - d[0] * h];
  return dist(c1, away) > dist(c2, away) ? c1 : c2;
}
function lineX(p1, p2, p3, p4) {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  const a = p1[0] * p2[1] - p1[1] * p2[0], b = p3[0] * p4[1] - p3[1] * p4[0];
  return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / d];
}
function steinerRun(P) {
  const V = Object.keys(P).sort(), E = [];
  V.forEach((a, i) => V.slice(i + 1).forEach(b => E.push([a, b, dist(P[a], P[b])])));
  E.sort((x, y) => x[2] - y[2]);
  const par = {}; V.forEach(v => par[v] = v); const f = x => par[x] === x ? x : (par[x] = f(par[x]));
  const mst = [], klog = [];
  for (const [a, b, d] of E) { if (mst.length === V.length - 1) break; const ok = f(a) !== f(b); if (ok) { par[f(a)] = f(b); mst.push([a, b, d]); } klog.push([a, b, d, ok]); }
  const L = mst.reduce((s, e) => s + e[2], 0), cands = [];
  V.forEach(o => {
    const inc = mst.filter(e => e[0] === o || e[1] === o).map(e => e[0] === o ? e[1] : e[0]);
    for (let i = 0; i < inc.length; i++) for (let j = i + 1; j < inc.length; j++) {
      const a = inc[i], b = inc[j], A = ang(P[o], P[a], P[b]);
      const c = { o, a, b, angle: A, ok: A < 120 && ang(P[a], P[o], P[b]) < 120 && ang(P[b], P[o], P[a]) < 120 };
      if (c.ok) {
        c.X = apex(P[o], P[a], P[b]); c.Y = apex(P[o], P[b], P[a]); c.F = lineX(c.X, P[b], c.Y, P[a]);
        c.len3 = dist(c.F, P[o]) + dist(c.F, P[a]) + dist(c.F, P[b]); c.old = dist(P[o], P[a]) + dist(P[o], P[b]); c.sav = c.old - c.len3;
      }
      cands.push(c);
    }
  });
  const ok = cands.filter(c => c.ok), best = ok.length ? ok.reduce((p, q) => q.sav > p.sav ? q : p) : null;
  return { V, mst, klog, L, cands, best, newL: best ? L - best.sav : L };
}
function stSvg(P, o = {}) {
  const pts = Object.values(P).concat(o.more || []);
  const x0 = Math.floor(Math.min(...pts.map(p => p[0]))) - 1, x1 = Math.ceil(Math.max(...pts.map(p => p[0]))) + 1;
  const y0 = Math.floor(Math.min(...pts.map(p => p[1]))) - 1, y1 = Math.ceil(Math.max(...pts.map(p => p[1]))) + 1;
  const sc = o.sc || 34, W = (x1 - x0) * sc, H = (y1 - y0) * sc, X = x => (x - x0) * sc, Y = y => (y1 - y) * sc;
  let s = `<svg class="gr st" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
  for (let x = x0; x <= x1; x++) s += `<line class="grid${x === 0 ? ' ax' : ''}" x1="${X(x)}" y1="0" x2="${X(x)}" y2="${H}"/>`;
  for (let y = y0; y <= y1; y++) s += `<line class="grid${y === 0 ? ' ax' : ''}" x1="0" y1="${Y(y)}" x2="${W}" y2="${Y(y)}"/>`;
  if (o.grid !== false) { for (let x = Math.max(x0, 0); x <= x1; x += 2) if (x >= 0 && y0 <= 0) s += `<text class="gl" x="${X(x) + 3}" y="${Y(0) + 11}">${x}</text>`; for (let y = Math.max(y0, 0) + 2; y <= y1; y += 2) if (x0 <= 0) s += `<text class="gl" x="${X(0) + 3}" y="${Y(y) - 3}">${y}</text>`; }
  (o.polys || []).forEach(([ps, cls]) => { s += `<polygon class="${cls}" points="${ps.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`; });
  (o.segs || []).forEach(([p, q, cls, lab]) => {
    s += `<line class="sg ${cls}" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>`;
    if (lab) { const mx = (X(p[0]) + X(q[0])) / 2, my = (Y(p[1]) + Y(q[1])) / 2; s += `<text class="sl ${cls}" x="${mx}" y="${my - 5}" text-anchor="middle">${lab}</text>`; }
  });
  (o.extraPts || []).forEach(([name, p, cls]) => { s += `<circle class="sp ${cls}" cx="${X(p[0])}" cy="${Y(p[1])}" r="5"/><text class="sn ${cls}" x="${X(p[0]) + 8}" y="${Y(p[1]) - 7}">${name}</text>`; });
  Object.entries(P).forEach(([n, p]) => { s += `<circle class="sp" cx="${X(p[0])}" cy="${Y(p[1])}" r="6"/><text class="sn" x="${X(p[0]) + 8}" y="${Y(p[1]) - 8}">${n}</text>`; });
  return s + '</svg>';
}
const ptTxt = P => Object.entries(P).map(([n, p]) => `${n}[${p[0]}; ${p[1]}]`).join(', ');
function steinerSteps(P) {
  const r = steinerRun(P), b = r.best, mstSegs = cls => r.mst.map(([a, c, d]) => [P[a], P[c], cls, dc(d)]);
  const steps = [];
  steps.push({ svg: stSvg(P), cap: T2('tg2.s031', { p0: ptTxt(P) }) });
  steps.push({ svg: stSvg(P, { segs: mstSegs('mst') }), cap: T2('tg2.s032') + r.klog.map(([a, c, d, ok]) => `${a}${c} = ${dc(d)} ${ok ? '✓' : '✗'}`).join(', ') + `. <b>${T2('tg2.s033')} = ${r.mst.map(e => dc(e[2])).join(' + ')} = ${dc(r.L)}</b>` });
  const angTxt = r.cands.map(c => `∠${c.a}${c.o}${c.b} = ${Math.round(c.angle)}° ${c.ok ? '&lt; 120° ✓' : c.angle >= 120 ? '≥ 120° ✗' : T2('tg2.s034')}`).join('; ');
  if (!b) { steps.push({ svg: stSvg(P, { segs: mstSegs('mst') }), cap: angTxt + T2('tg2.s035') }); return { r, steps }; }
  const O = P[b.o], A = P[b.a], B = P[b.b], tri = [[O, A, B], 'tri'];
  steps.push({ svg: stSvg(P, { segs: mstSegs('mst'), polys: [tri] }), cap: T2('tg2.s036', { p0: angTxt, p1: b.o, p2: b.a, p3: b.b }) });
  const more = [b.X, b.Y];
  steps.push({ svg: stSvg(P, { more, segs: mstSegs('mst').concat([[O, b.X, 'cons'], [A, b.X, 'cons'], [b.X, B, 'cons2']]), polys: [tri], extraPts: [[b.a + "'", b.X, 'cons']] }),
    cap: T2('tg2.s037', { p0: b.o, p1: b.a, p2: b.b, p3: dc(b.X[0]), p4: dc(b.X[1]) }) });
  steps.push({ svg: stSvg(P, { more, segs: mstSegs('mst dim').concat([[O, b.X, 'cons'], [A, b.X, 'cons'], [b.X, B, 'cons2'], [O, b.Y, 'cons'], [B, b.Y, 'cons'], [b.Y, A, 'cons2']]), polys: [tri], extraPts: [[b.a + "'", b.X, 'cons'], [b.b + "'", b.Y, 'cons'], ['F', b.F, 'fp']] }),
    cap: T2('tg2.s038', { p0: b.o, p1: b.b, p2: b.a, p3: dc(b.F[0]), p4: dc(b.F[1]) }) });
  const keep = r.mst.filter(([x, y]) => !((x === b.o || y === b.o) && (x === b.a || y === b.a || x === b.b || y === b.b)));
  const fin = keep.map(([x, y, d]) => [P[x], P[y], 'mst', dc(d)]).concat([b.o, b.a, b.b].map(v => [P[v], b.F, 'new', dc(dist(P[v], b.F))]));
  steps.push({ svg: stSvg(P, { segs: fin, extraPts: [['F', b.F, 'fp']] }),
    cap: T2('tg2.s039', { p0: b.o, p1: b.a, p2: b.b, p3: [b.o, b.a, b.b].map(v => `${v}F = ${dc(dist(P[v], b.F))}`).join(', '), p4: dc(b.len3), p5: dc(dist(b.X, B)), p6: dc(b.old), p7: dc(b.sav), p8: dc(r.L), p9: dc(r.newL) }) });
  return { r, steps };
}
function katexIn(el) { if (window.renderMathInElement) try { window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }] }); } catch (e) { /* ignore */ } }
function steinerDemo(el, P) {
  const { steps } = steinerSteps(P);
  stepper(el, steps.length - 1, k => ({ svg: steps[k].svg, txt: steps[k].cap }));
}
function stGen() {
  for (;;) {
    const P = {}; 'ABCD'.split('').forEach(v => P[v] = [rnd(0, 10), rnd(0, 7)]);
    const pts = Object.values(P), ds = [];
    let bad = false;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const d = dist(pts[i], pts[j]); if (d < 2.5) bad = true; ds.push(d); }
    for (let i = 0; i < 4 && !bad; i++) for (let j = i + 1; j < 4; j++) for (let k = j + 1; k < 4; k++) { const [a, b, c] = [pts[i], pts[j], pts[k]]; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 4) bad = true; }
    ds.sort((a, b) => a - b); for (let i = 1; i < ds.length; i++) if (ds[i] - ds[i - 1] < 0.05) bad = true;
    if (bad) continue;
    const r = steinerRun(P);
    if (r.cands.filter(c => c.ok).length === 1 && r.best.sav >= 0.3) return P;
  }
}
function genSteiner(root) {
  root.innerHTML = `<div class="ctl"><button type="button" class="btn new">${T2('tg2.s040')}</button><button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button></div>
    <p class="tq"></p><div class="gfig wide stfig"></div>
    <div class="ctl"><label>${T2('tg2.s041')}: <input class="ci s1" autocomplete="off"></label>
    <label>${T2('tg2.s042')}: <select class="s2"><option value="">?</option>${'ABCD'.split('').map(v => `<option>${v}</option>`).join('')}</select></label></div>
    <div class="ctl"><label>${T2('tg2.s043')}: <input class="ci s3" autocomplete="off"></label>
    <label>${T2('tg2.s044')}: <input class="ci s4" autocomplete="off"></label></div>
    <div class="fb" hidden></div><div class="player stp" hidden></div>`;
  const $ = q => root.querySelector(q);
  let P, r;
  function make() {
    P = stGen(); r = steinerRun(P);
    $('.tq').innerHTML = T2('tg2.s045', { p0: ptTxt(P) });
    $('.stfig').innerHTML = stSvg(P);
    root.querySelectorAll('input').forEach(i => i.value = ''); $('.s2').value = ''; $('.fb').hidden = true; $('.stp').hidden = true; clearMarks(root);
  }
  const close = (a, b) => Math.abs(num(a) - b) <= 0.05;
  function check() {
    clearMarks(root); const errs = [];
    [['s1', close($('.s1').value, r.L), T2('tg2.s046')], ['s2', $('.s2').value === r.best.o, T2('tg2.s047')],
      ['s3', close($('.s3').value, r.best.len3), T2('tg2.s048')], ['s4', close($('.s4').value, r.newL), T2('tg2.s049')]]
      .forEach(([c, ok, m]) => { $('.' + c).classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) errs.push(m); });
    fbShow($('.fb'), !errs.length, errs);
  }
  root.addEventListener('click', e => {
    if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check();
    if (e.target.closest('.sol')) { $('.s1').value = dc(r.L); $('.s2').value = r.best.o; $('.s3').value = dc(r.best.len3); $('.s4').value = dc(r.newL); check(); $('.stp').hidden = false; steinerDemo($('.stp'), P); }
  });
  make();
}

/* ================= Matching (lecture 12) ================= */
function bipG(X, Y, E, w = 420) {
  const nodes = {}, sx = i => 30 + i * (w - 60) / Math.max(1, Math.max(X.length, Y.length) - 1);
  X.forEach((v, i) => nodes[v] = [sx(i), 30]); Y.forEach((v, i) => nodes[v] = [sx(i), 150]);
  return { w, h: 180, nodes, edges: E.map(([a, b]) => [a, b, 0]) };
}
function augRun(X, Y, E, M0 = []) {
  const M = new Map(); M0.forEach(([x, y]) => { M.set(x, y); M.set(y, x); });
  const adj = {}; X.concat(Y).forEach(v => adj[v] = []); E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  Object.values(adj).forEach(l => l.sort());
  const snap = () => X.filter(x => M.has(x)).map(x => [x, M.get(x)]), steps = [];
  steps.push({ M: snap(), path: [], cap: T2('tg2.s050', { p0: snap().map(e => e.join('')).join(', '), p1: X.filter(x => !M.has(x)).join(', ') }) });
  const dead = new Set();
  for (;;) {
    const U = X.filter(x => !M.has(x) && !dead.has(x));
    if (!U.length) break;
    const x = U[0], prev = { [x]: null }, q = [x]; let end = null;
    while (q.length && !end) {
      const u = q.shift();
      for (const y of adj[u]) { if (y in prev || M.get(u) === y) continue; prev[y] = u; if (!M.has(y)) { end = y; break; } const z = M.get(y); if (!(z in prev)) { prev[z] = y; q.push(z); } }
    }
    if (!end) { dead.add(x); steps.push({ M: snap(), path: [], cap: T2('tg2.s051', { p0: x, p1: adj[x].join(', ') }) }); continue; }
    const path = [end]; while (prev[path[0]] !== null) path.unshift(prev[path[0]]);
    for (let i = 0; i < path.length; i += 2) { const a = path[i], b = path[i + 1]; M.set(a, b); M.set(b, a); }
    steps.push({ M: snap(), path, cap: path.length === 2 ? T2('tg2.s052', { p0: x, p1: end })
      : T2('tg2.s053', { p0: x, p1: path.join(' → '), p2: end }) });
  }
  const m = snap();
  steps.push({ M: m, path: [], cap: T2('tg2.s054', { p0: m.length, p1: m.map(e => e.join('')).join(', '), p2: T2(m.length === X.length ? 'tg2.is_xm' : 'tg2.not_xm') }) });
  return { steps, size: m.length, M: m };
}
function hallViolation(X, E) {
  const N = S => new Set(E.filter(([a]) => S.includes(a)).map(e => e[1]));
  for (let k = 1; k <= X.length; k++) {
    const rec = (i, S) => { if (S.length === k) return N(S).size < k ? S : null; for (let j = i; j < X.length; j++) { const r = rec(j + 1, S.concat(X[j])); if (r) return r; } return null; };
    const S = rec(0, []); if (S) return { S, N: [...N(S)].sort() };
  }
  return null;
}
function augDemo(el, X, Y, E, M0) {
  const g = bipG(X, Y, E), r = augRun(X, Y, E, M0), key = (a, b) => E.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
  stepper(el, r.steps.length - 1, k => {
    const s = r.steps[k], ec = {};
    s.M.forEach(([a, b]) => ec[key(a, b)] = { c: 'c2' });
    for (let i = 0; i + 1 < s.path.length; i++) ec[key(s.path[i], s.path[i + 1])] = { c: 'c1' };
    return { svg: G(wspec(g, { ec, nolabel: true, hl: X.filter(x => !s.M.some(e => e[0] === x)) })), txt: s.cap };
  });
}
function genMatch(root) {
  root.innerHTML = `<div class="ctl"><button type="button" class="btn new">${BTN.newG}</button><button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button></div>
    <p class="tq"></p><div class="gfig wide"></div><div class="stat"></div>
    <div class="ctl"><label>${T2('tg2.s055')} <select class="xm"><option value="">?</option><option value="y">${T2('tg2.s056')}</option><option value="n">${T2('tg2.s057')}</option></select></label></div>
    <div class="fb" hidden></div><div class="player stp" hidden></div>`;
  const $ = q => root.querySelector(q);
  let X, Y, E, g, sel, r;
  function make() {
    const nx = rnd(4, 5), ny = rnd(4, 5); X = 'abcde'.slice(0, nx).split(''); Y = 'vwxyz'.slice(0, ny).split('');
    for (;;) { E = []; X.forEach(x => { const k = rnd(1, 3); shuffle(Y.slice()).slice(0, k).forEach(y => E.push([x, y])); }); if (Y.every(y => E.some(e => e[1] === y))) break; }
    E.sort(); g = bipG(X, Y, E); sel = new Set(); r = augRun(X, Y, E);
    $('.tq').innerHTML = T2('tg2.s058');
    $('.xm').value = ''; $('.fb').hidden = true; $('.stp').hidden = true; clearMarks(root); draw();
  }
  function draw() { const ec = {}; sel.forEach(i => ec[i] = { c: 'c2' }); $('.gfig').innerHTML = G(wspec(g, { ec, click: true, nolabel: true })); $('.stat').innerHTML = T2('tg2.s059', { p0: sel.size }); }
  function check() {
    clearMarks(root); const errs = [], used = new Set(); let clash = false;
    sel.forEach(i => E[i].forEach(v => { if (used.has(v)) clash = true; used.add(v); }));
    if (clash) errs.push(T2('tg2.s060'));
    else if (sel.size < r.size) errs.push(T2('tg2.s061'));
    const okX = $('.xm').value === (r.size === X.length ? 'y' : 'n'); $('.xm').classList.add(okX ? 'ok-c' : 'bad-c');
    if (!okX) errs.push(T2('tg2.s062'));
    fbShow($('.fb'), !errs.length, errs);
  }
  function solve() {
    sel = new Set(r.M.map(([a, b]) => E.findIndex(e => e[0] === a && e[1] === b))); $('.xm').value = r.size === X.length ? 'y' : 'n'; draw(); check();
    const hv = hallViolation(X, E);
    $('.fb').innerHTML += hv ? `<br>${T2('tg2.s063')}: S = {${hv.S.join(', ')}}, N(S) = {${hv.N.join(', ')}}, |S| = ${hv.S.length} &gt; |N(S)| = ${hv.N.length}.` : `<br>${T2('tg2.s064')}`;
    $('.stp').hidden = false; augDemo($('.stp'), X, Y, E, []);
  }
  root.addEventListener('click', e => {
    const h = e.target.closest('.hit'); if (h) { const i = +h.dataset.e; sel.has(i) ? sel.delete(i) : sel.add(i); draw(); return; }
    if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve();
  });
  make();
}
function gsRun(PP, RP) {   // proposers' and receivers' preference lists
  const P = Object.keys(PP), next = {}, holds = {}, rounds = [];
  P.forEach(p => next[p] = 0);
  for (let round = 1; round < 50; round++) {
    const free = P.filter(p => !Object.values(holds).includes(p));
    if (!free.length) break;
    const props = {}; free.forEach(p => { const r = PP[p][next[p]++]; (props[r] = props[r] || []).push(p); });
    const lines = [];
    Object.keys(props).sort().forEach(r => {
      const cand = props[r].concat(holds[r] ? [holds[r]] : []), best = cand.reduce((a, b) => RP[r].indexOf(b) < RP[r].indexOf(a) ? b : a);
      lines.push(`${r} ← ${props[r].join(', ')}${holds[r] ? ` (${T2('tg2.s065')} ${holds[r]})` : ''} → ${T2('tg2.s066')} <b>${best}</b>` + (cand.length > 1 ? `, ${T2('tg2.s067')} ${cand.filter(x => x !== best).join(', ')}` : ''));
      holds[r] = best;
    });
    rounds.push({ lines, holds: Object.assign({}, holds) });
  }
  const pair = {}; Object.entries(holds).forEach(([r, p]) => pair[p] = r);
  return { rounds, pair };
}
const GS_EX = { men: { R: 'abcd', S: 'acbd', T: 'cdab', W: 'cbad' }, women: { a: 'TRSW', b: 'SWRT', c: 'WRST', d: 'RSTW' } };
function gsDemo(el, PP, RP) {
  const r = gsRun(PP, RP), n = r.rounds.length;
  const tbl = (pp, rp) => `<div class="bi2"><table class="tbl">${Object.entries(pp).map(([k, v]) => `<tr><th>${k}</th><td>${v.split('').join(' &gt; ')}</td></tr>`).join('')}</table><table class="tbl">${Object.entries(rp).map(([k, v]) => `<tr><th>${k}</th><td>${v.split('').join(' &gt; ')}</td></tr>`).join('')}</table></div>`;
  el.innerHTML = tbl(PP, RP) + '<div class="player gsp"></div>';
  stepper(el.querySelector('.gsp'), n, k => {
    const cap = k === 0 ? T2('tg2.s068')
      : `<b>${k}. ${T2('tg2.s069')}</b><br>` + r.rounds[k - 1].lines.join('<br>') + (k === n ? `<br><b>${T2('tg2.s070')}: ${Object.entries(r.pair).sort().map(([p, q]) => p + '–' + q).join(', ')}</b>` : '');
    return { svg: '', txt: cap };
  });
}
function genGS(root) {
  root.innerHTML = `<div class="ctl"><button type="button" class="btn new">${T2('tg2.s071')}</button><button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button></div>
    <p class="tq"></p><div class="prefs"></div><div class="ctl pairs"></div><div class="fb" hidden></div><div class="gsol"></div>`;
  const $ = q => root.querySelector(q);
  let PP, RP, r;
  function make() {
    const P = 'ABCD'.split(''), R = 'wxyz'.split(''); PP = {}; RP = {};
    P.forEach(p => PP[p] = shuffle(R.slice()).join('')); R.forEach(q => RP[q] = shuffle(P.slice()).join(''));
    r = gsRun(PP, RP);
    $('.tq').innerHTML = T2('tg2.s072');
    $('.prefs').innerHTML = `<div class="bi2"><table class="tbl">${P.map(p => `<tr><th>${p}</th><td>${PP[p].split('').join(' &gt; ')}</td></tr>`).join('')}</table><table class="tbl">${R.map(q => `<tr><th>${q}</th><td>${RP[q].split('').join(' &gt; ')}</td></tr>`).join('')}</table></div>`;
    $('.pairs').innerHTML = P.map(p => `<label>${p} – <select data-p="${p}"><option value="">?</option>${R.map(q => `<option>${q}</option>`).join('')}</select></label>`).join('');
    $('.fb').hidden = true; $('.gsol').innerHTML = ''; clearMarks(root);
  }
  function check() {
    clearMarks(root); let bad = 0;
    root.querySelectorAll('.pairs select').forEach(s => { const ok = s.value === r.pair[s.dataset.p]; s.classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) bad++; });
    fbShow($('.fb'), !bad, [T2('tg2.s073', { p0: bad })]);
  }
  root.addEventListener('click', e => {
    if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check();
    if (e.target.closest('.sol')) { root.querySelectorAll('.pairs select').forEach(s => s.value = r.pair[s.dataset.p]); check(); $('.gsol').innerHTML = `<ol class="log">${r.rounds.map((x, i) => `<li><b>${i + 1}. ${T2('tg2.s069')}</b>: ${x.lines.join('; ')}</li>`).join('')}</ol>`; }
  });
  make();
}

/* ================= fixed test (písomka 2, variant from the site) ================= */
const PV = 'ABCDEF'.split('');
const PXH = { V: PV, W: kW(PV, 'AB12 AC7 AD15 AE9 AF4 BC10 BD6 BE14 BF11 CD13 CE5 CF8 DE3 DF16 EF18'), start: 'A' };
const mkG = (pos, s, w, h) => ({ w, h, nodes: pos, edges: s.split(' ').map(t => [t[0], t[1], +t.slice(2)]) });
const PXD = mkG({ x: [30, 30], a: [150, 30], b: [270, 30], c: [390, 30], d: [30, 150], e: [150, 150], f: [270, 150], g: [390, 150], h: [30, 270], i: [150, 270], j: [270, 270], y: [390, 270] },
  'xa4 ab6 bc4 xd2 xe7 ae3 bf2 cg5 de4 dh6 ef5 ei3 fg4 fj2 bg8 fi7 hi1 ij8 jy4 gy6 gj3 ce9', 420, 300);
const PXK = mkG({ x: [110, 30], a: [290, 30], b: [200, 95], c: [30, 160], d: [120, 160], e: [280, 160], f: [370, 160], g: [200, 230], h: [110, 290], y: [290, 290] },
  'eg1 cd2 ab3 xb4 bd5 xa6 be7 ae8 xc9 dg10 dh11 gh12 ch13 af14 ef15 fy16 ey17 gy18', 400, 320);
const PXC = [['a', 3, ''], ['b', 5, ''], ['c', 2, ''], ['d', 4, 'a'], ['e', 6, 'b'], ['f', 3, 'ac'], ['g', 5, 'de'], ['h', 2, 'e'], ['i', 4, 'fh'], ['j', 3, 'gi']].map(([id, dur, pre]) => ({ id, dur, pre: pre.split('') }));
const PXS = { A: [1, 1], B: [6, 0], C: [10, 4], D: [3, 5] };
TG.GRAPHS.PXD = PXD; TG.GRAPHS.PXK = PXK;
const CT = [['f', 4, ''], ['b', 2, ''], ['d', 2, ''], ['v', 3, 'd'], ['c', 6, 'f'], ['s', 3, 'bc'], ['t', 2, 'vc']].map(([id, dur, pre]) => ({ id, dur, pre: pre.split('') }));
const SETS = { PXH, PXC, PXS, CT };

/* ================= self-generating exam ================= */
const EXAM_MIN = 90, LSK = 'tgExam2';
/* inline yes/no next to a button (window.confirm is cancelled by some embedded browsers) */
function ask(btn, q, yes) {
  if (btn.nextElementSibling && btn.nextElementSibling.classList.contains('ask-inline')) return;
  const box = document.createElement('span'); box.className = 'ask-inline';
  box.innerHTML = `<span class="ask-q">${q}</span> <button type="button" class="btn pri ask-y">${T2('tg2.s074')}</button> <button type="button" class="btn ask-n">${T2('tg2.s075')}</button>`;
  btn.hidden = true; btn.after(box);
  box.addEventListener('click', e => {
    const y = e.target.closest('.ask-y'), n = e.target.closest('.ask-n'); if (!y && !n) return;
    e.stopPropagation(); box.remove(); btn.hidden = false; if (y) yes();
  });
}
function dijGen(n = 12) {
  for (;;) {
    const g = TG.randGraph(n, { extra: Math.round(n * 2 / 3), wmin: 1, wmax: 12 }); if (!g) continue;
    const V = Object.keys(g.nodes).sort(), s = V[rnd(0, n - 1)], run = TG.dijRun(g, s);
    if (run.rows.some(row => row.cand.length > 1)) continue;
    const A = TG.mkAdj(g), uniq = v => { let c = 0; A[v].forEach(([u, w]) => { if (run.d[u] + w === run.d[v]) c++; }); return c === 1; };
    const far = V.filter(v => v !== s).map(v => ({ v, p: TG.dijPath(run, s, v) })).filter(o => o.p.length >= (n >= 10 ? 5 : 4) && o.p.slice(1).every(uniq));
    if (!far.length) continue;
    const t = far[rnd(0, far.length - 1)].v;
    return { g, s, t };
  }
}
function cpGenX() {
  const ids = 'abcdefghij'.split('');
  for (;;) {
    const T = [];
    ids.forEach((id, i) => { let pre = []; if (i >= 2) { const k = i < 4 && Math.random() < .35 ? 0 : rnd(1, 2); pre = shuffle(T.map(t => t.id)).slice(0, Math.min(k, i)).sort(); } T.push({ id, dur: rnd(1, 7), pre }); });
    const sol = TG.cpSolve(T, 2), rows = sol.sched.slots, mk = sol.sched.makespan;
    const idleInside = rows.some(r => r.some((x, t) => x === 'X' && r.slice(t + 1).some(y => y !== 'X')));
    const vals = Object.values(sol.crit);
    if (sol.path.length >= 3 && idleInside && mk >= 15 && mk <= 22 && new Set(vals).size >= vals.length - 1) return T;
  }
}
function krGen(n = 10) {
  for (;;) {
    const g = TG.randGraph(n, { extra: Math.min(6, 20 - n + 1) }); if (!g || g.edges.length > 20) continue;
    const ws = shuffle([...Array(20).keys()].map(x => x + 1)); g.edges.forEach((e, i) => e[2] = ws[i]);
    return { g, root: Object.keys(g.nodes).sort()[rnd(0, n - 1)] };
  }
}
function primOrder(g, root) {
  const T = [root]; const n = Object.keys(g.nodes).length;
  while (T.length < n) { const S = g.edges.filter(([a, b]) => T.includes(a) !== T.includes(b)).sort((x, y) => x[2] - y[2]); T.push(T.includes(S[0][0]) ? S[0][1] : S[0][0]); }
  return T;
}
function kruskalSkips(g) {
  const V = Object.keys(g.nodes), par = {}; V.forEach(v => par[v] = v); const f = x => par[x] === x ? x : (par[x] = f(par[x]));
  let acc = 0, skip = 0;
  for (const [a, b] of g.edges.slice().sort((x, y) => x[2] - y[2])) { if (acc === V.length - 1) break; if (f(a) === f(b)) skip++; else { par[f(a)] = f(b); acc++; } }
  return skip;
}
function examData(seed) { return seeded(seed, () => ({ ham: hamGen(6), dij: dijGen(), cp: cpGenX(), kr: krGen(), st: stGen() })); }
/* answer key of one exam (also used for the fixed test, see tools/adm) */
function examKey(ex) {
  const nn = TG.tspSolve(ex.ham.V, ex.ham.W, 'nn', ex.ham.start, false), cl = TG.tspSolve(ex.ham.V, ex.ham.W, 'cl', ex.ham.start, false);
  const run = TG.dijRun(ex.dij.g, ex.dij.s), cps = TG.cpSolve(ex.cp, 2), kr = TG.mstRun(ex.kr.g, 'kruskal'), st = steinerRun(ex.st);
  return {
    1: [{ id: '1a', k: 'cyc', a: nn.cyc }, { id: '1b', k: 'num', a: nn.weight }, { id: '1c', k: 'cyc', a: cl.cyc }, { id: '1d', k: 'num', a: cl.weight }],
    2: [{ id: '2a', k: 'seq', a: run.order }, { id: '2b', k: 'seq', a: TG.dijPath(run, ex.dij.s, ex.dij.t) }, { id: '2c', k: 'num', a: run.d[ex.dij.t] }],
    3: [{ id: '3a', k: 'vec', a: ex.cp.map(t => cps.crit[t.id]) }, { id: '3b', k: 'seq', a: cps.path }, { id: '3c', k: 'row', a: cps.sched.slots[0] }, { id: '3d', k: 'row', a: cps.sched.slots[1] },
      { id: '3e', k: 'num', a: cps.sched.makespan }, { id: '3f', k: 'opt', a: cps.optimal ? 'y' : 'n' }],
    4: [{ id: '4a', k: 'seq', a: primOrder(ex.kr.g, ex.kr.root) }, { id: '4b', k: 'num', a: kr.total }, { id: '4c', k: 'num', a: kruskalSkips(ex.kr.g) }],
    5: [{ id: '5a', k: 'dec', a: st.L }, { id: '5b', k: 'pick', a: st.best.o }, { id: '5c', k: 'dec', a: st.best.len3 }, { id: '5d', k: 'dec', a: st.newL }]
  };
}
const toks = s => (String(s || '').toUpperCase().replace(/×/g, 'X').match(/[A-Z][0-9]*|\d+/g) || []);
function judge(p, v) {
  if (p.k === 'num') return num(v) === p.a;
  if (p.k === 'dec') return Math.abs(num(v) - p.a) <= 0.05;
  if (p.k === 'pick' || p.k === 'opt') return v === p.a;
  if (p.k === 'seq') { const t = toks(v); return t.length === p.a.length && t.every((x, i) => x === String(p.a[i]).toUpperCase()); }
  if (p.k === 'vec') { const t = String(v || '').split(/[,;\s]+/).filter(Boolean).map(num); return t.length === p.a.length && t.every((x, i) => x === p.a[i]); }
  if (p.k === 'cyc') { const t = toks(v); if (t.length > 1 && t[0] === t[t.length - 1]) t.pop(); const want = cycSet(p.a); return t.length === p.a.length && new Set(t).size === t.length && [...cycSet(t)].every(e => want.has(e)); }
  if (p.k === 'row') { const a = p.a.map(x => x === 'X' ? 'X' : x.toUpperCase()); let n = a.length; while (n > 0 && a[n - 1] === 'X') n--; const t = v.map(x => String(x || '').trim().toUpperCase().replace(/[×✗*\-–]/g, 'X')); let m = t.length; while (m > 0 && (t[m - 1] === '' || t[m - 1] === 'X')) m--; return m === n && a.slice(0, n).every((x, i) => x === t[i]); }
  return false;
}
const shown = p => p.k === 'cyc' ? cycTxt(p.a) : p.k === 'seq' ? p.a.join('-') : p.k === 'vec' ? p.a.join(', ') : p.k === 'row' ? p.a.map(x => x === 'X' ? '×' : x).join(' ')
  : p.k === 'dec' ? dc(p.a) : p.k === 'opt' ? (p.a === 'y' ? T2('tg2.s056') : T2('tg2.s076')) : String(p.a);
function examHTML(ex) {
  const H = ex.ham, D = ex.dij, K = ex.kr, P = ex.st;
  const inp = (id, label, cls = 'tx') => `<label><b>${id})</b> ${label} <input class="${cls}" data-p="${id}" autocomplete="off" spellcheck="false"></label>`;
  return `
  <section class="ex-pb" data-pb="1"><h3>1. ${T2('tg2.s077')} <span class="pts">20 b</span></h3>
   <p>${T2('tg2.s078', { p0: H.start })}</p>
   <div class="tgw"><div class="ex-ham"></div></div>
   <div class="ctl ex-ans">${inp('1a', T2('tg2.s079'))}${inp('1b', T2('tg2.s080'), 'ci')}</div>
   <div class="ctl ex-ans">${inp('1c', T2('tg2.s081'))}${inp('1d', T2('tg2.s080'), 'ci')}</div></section>
  <section class="ex-pb" data-pb="2"><h3>2. ${T2('tg2.s082')} <span class="pts">20 b</span></h3>
   <p>${T2('tg2.s083', { p0: D.s, p1: D.t })}</p>
   <div class="tgw"><div class="gfig wide">${G(wspec(D.g, { hl: [D.s, D.t] }))}</div><div class="ex-dij"></div></div>
   <div class="ctl ex-ans">${inp('2b', T2('tg2.s084', { p0: D.s, p1: D.t }))}${inp('2c', T2('tg2.s085'), 'ci')}</div></section>
  <section class="ex-pb" data-pb="3"><h3>3. ${T2('tg2.s086')} <span class="pts">20 b</span></h3>
   <p>${T2('tg2.s087')}</p>
   <div class="tgw"><div class="ex-cp"></div></div>
   <div class="ctl ex-ans">${inp('3b', T2('tg2.s088'))}${inp('3e', T2('tg2.s089'), 'ci')}
   <label><b>3f)</b> ${T2('tg2.s090')} <select data-p="3f"><option value="">?</option><option value="y">${T2('tg2.s091')}</option><option value="n">${T2('tg2.s092')}</option></select></label></div></section>
  <section class="ex-pb" data-pb="4"><h3>4. ${T2('tg2.s093')} <span class="pts">20 b</span></h3>
   <p>${T2('tg2.s094', { p0: K.root })}</p>
   <div class="tgw"><div class="ex-kr"></div></div>
   <div class="ctl ex-ans">${inp('4a', T2('tg2.s095'))}${inp('4b', T2('tg2.s096'), 'ci')}${inp('4c', T2('tg2.s097'), 'ci')}</div></section>
  <section class="ex-pb" data-pb="5"><h3>5. ${T2('tg2.s098')} <span class="pts">20 b</span></h3>
   <p>${T2('tg2.s099', { p0: ptTxt(P) })}</p>
   <div class="tgw"><div class="gfig wide">${stSvg(P)}</div></div>
   <div class="ctl ex-ans">${inp('5a', T2('tg2.s100'), 'ci')}<label><b>5b)</b> ${T2('tg2.s101')} <select data-p="5b"><option value="">?</option>${Object.keys(P).map(v => `<option>${v}</option>`).join('')}</select></label></div>
   <div class="ctl ex-ans">${inp('5c', T2('tg2.s102'), 'ci')}${inp('5d', T2('tg2.s103'), 'ci')}</div></section>`;
}
function examMount(root, ex) {
  hamSheet(root.querySelector('.ex-ham'), { V: ex.ham.V, W: ex.ham.W, cols: [{ alg: 'nn', start: ex.ham.start }, { alg: 'cl', start: ex.ham.start }], mode: 'exam' });
  TG.genDij(root.querySelector('.ex-dij'), { g: ex.dij.g, s: ex.dij.s, t: ex.dij.t, exam: true, nofig: true, nopath: true });
  TG.genCp(root.querySelector('.ex-cp'), { T: ex.cp, P: 2, exam: true });
  TG.genKr(root.querySelector('.ex-kr'), { g: ex.kr.g, root: ex.kr.root, alg: 'prim', exam: true });
}
function readPart(root, p) {
  if (p.id === '2a') return [...root.querySelectorAll('.ex-dij .fs')].map(s => s.value).join('-');
  if (p.id === '3a') { const by = {}; root.querySelectorAll('.ex-cp .cr').forEach(i => by[i.dataset.id] = i.value); return Object.keys(by).sort().map(k => by[k] || '?').join(', '); }
  if (p.id === '3c' || p.id === '3d') return [...root.querySelectorAll(`.ex-cp input.gc[data-q="${p.id === '3c' ? 0 : 1}"]`)].map(i => i.value.trim());
  const el = root.querySelector(`[data-p="${p.id}"]`); return el ? el.value : '';
}
function examSolution(el, ex) {
  el.innerHTML = `<h3>1. ${T2('tg2.s077')}</h3><div class="tgw"><div class="s1"></div></div>
   <h3>2. ${T2('tg2.s082')}</h3><div class="tgw"><div class="player s2"></div><details><summary>${T2('tg2.s104')}</summary>${TG.evalBlock(TG.dijRun(ex.dij.g, ex.dij.s), 12)}</details></div>
   <h3>3. ${T2('tg2.s105')}</h3><div class="tgw"><div class="s3"></div></div>
   <h3>4. ${T2('tg2.s093')}</h3><div class="tgw"><div class="player s4"></div></div>
   <h3>5. ${T2('tg2.s106')}</h3><div class="tgw"><div class="player s5"></div></div>`;
  hamSheet(el.querySelector('.s1'), { V: ex.ham.V, W: ex.ham.W, cols: [{ alg: 'nn', start: ex.ham.start }, { alg: 'cl', start: ex.ham.start }], mode: 'demo' });
  TG.dijDemo(el.querySelector('.s2'), ex.dij.g, ex.dij.s, ex.dij.t);
  const cs = TG.cpSolve(ex.cp, 2);
  el.querySelector('.s3').innerHTML = TG.cpTable(ex.cp) + `<div class="gfig cpfig">${TG.cpDraw(ex.cp, cs)}</div>` + TG.cpExplain(ex.cp, cs);
  TG.mstDemo(el.querySelector('.s4'), ex.kr.g, { algs: ['prim', 'kruskal'], root: ex.kr.root });
  steinerDemo(el.querySelector('.s5'), ex.st);
  katexIn(el);
}
function genExam(root) {
  const load = () => { try { return JSON.parse(localStorage.getItem(LSK)) || null; } catch (e) { return null; } };
  const save = st => localStorage.setItem(LSK, JSON.stringify(st));
  let st = load(), timer = null, pauseCtl = null;
  // pause: st.paused = when it was paused (0 = running), st.held = ms spent paused before
  const held = () => (st.held || 0) + (st.paused ? Date.now() - st.paused : 0);
  const fmtT = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  function intro() {
    clearInterval(timer);
    const run = st && !st.done && (st.paused || Date.now() < st.start + EXAM_MIN * 60000 + held() + 60000);
    root.innerHTML = `<h3>⏱ ${T2('tg2.s107')}</h3>
      <ul><li>${T2('tg2.s108')}</li>
      <li>${T2('tg2.s109')}</li>
      <li>${T2('tg2.s110')}</li>
      <li>${T2('tg2.s111')}</li>
      <li>${T2('tg2.s112')}</li></ul>
      <div class="ctl">${run ? `<button type="button" class="btn pri go-on">${st.paused ? '▶ ' + T2('tg2.s113') : T2('tg2.s114')}</button>` : ''}
      ${st && st.done ? `<button type="button" class="btn go-res">${T2('tg2.s115')}</button>` : ''}
      <button type="button" class="btn ${run ? '' : 'pri'} go-new">${T2('tg2.s116')}</button></div>`;
  }
  function startNew() { st = { seed: (Math.random() * 2 ** 31) | 0, start: Date.now(), ans: {}, done: false }; save(st); exam(); }
  function exam() {
    const ex = examData(st.seed), left = () => (st.start + EXAM_MIN * 60000 + held() - Date.now()) / 1000;
    root.innerHTML = `<div class="ex-bar"><b>${T2('tg2.s117')}</b><span>${T2('tg2.s118')} <span class="ex-time"></span></span>
      <span class="ex-btns"><button type="button" class="btn go-pause">⏸ ${T2('tg2.s119')}</button><button type="button" class="btn pri go-sub">${T2('tg2.s120')}</button></span></div>
      <div class="ex-paused" hidden><p><b>⏸ ${T2('tg2.s121')}</b> ${T2('tg2.s122')}</p>
      <button type="button" class="btn pri go-resume">▶ ${T2('tg2.s123')}</button></div><div class="ex-body">${examHTML(ex)}</div>`;
    examMount(root, ex);
    const fields = () => [...root.querySelectorAll('.ex-body input, .ex-body select')];
    fields().forEach((f, i) => { if (st.ans['f' + i] !== undefined) { f.value = st.ans['f' + i]; f.dispatchEvent(new Event('change', { bubbles: true })); } });
    root.querySelector('.ex-body').addEventListener('input', () => { fields().forEach((f, i) => st.ans['f' + i] = f.value); save(st); });
    root.querySelector('.ex-body').addEventListener('change', () => { fields().forEach((f, i) => st.ans['f' + i] = f.value); save(st); });
    const tick = () => { const s = left(); const t = root.querySelector('.ex-time'); if (t) t.textContent = fmtT(s); if (s <= 0 && !st.paused) submit(ex); };
    const view = () => {
      const p = !!st.paused; root.querySelector('.ex-body').hidden = p; root.querySelector('.ex-paused').hidden = !p;
      root.querySelector('.go-pause').hidden = p; root.querySelector('.go-sub').hidden = p; tick();
    };
    pauseCtl = {
      pause() { if (st.paused) return; st.paused = Date.now(); save(st); view(); },
      resume() { if (!st.paused) return; st.held = (st.held || 0) + Date.now() - st.paused; st.paused = 0; save(st); view(); }
    };
    clearInterval(timer); timer = setInterval(tick, 1000); view();
  }
  function submit(ex) {
    clearInterval(timer);
    const key = examKey(ex), res = {};
    Object.values(key).flat().forEach(p => { const v = readPart(root, p); res[p.id] = { v: Array.isArray(v) ? v.join(' ') : v, ok: judge(p, v) }; });
    st.done = true; st.res = res; st.end = Date.now(); save(st); result();
  }
  function result() {
    clearInterval(timer);
    const ex = examData(st.seed), key = examKey(ex);
    let total = 0;
    const rows = Object.entries(key).map(([no, parts]) => {
      const ok = parts.filter(p => st.res[p.id] && st.res[p.id].ok).length, pts = 20 * ok / parts.length; total += pts;
      return `<section class="exam-problem side-card"><h3><span>${T2('tg2.s124')} ${no}</span><span>${Math.round(pts * 10) / 10} / 20</span></h3>` + parts.map(p => {
        const r = st.res[p.id] || { v: '', ok: false };
        return `<div class="exam-row"><span class="mark ${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '✗'}</span><div>${p.id}) ${T2('tg2.s125')}: <b>${r.v ? String(r.v).replace(/</g, '&lt;') : '—'}</b>${r.ok ? '' : ` · ${T2('tg2.s126')}: <b>${shown(p)}</b>`}</div></div>`;
      }).join('') + '</section>';
    }).join('');
    const mins = Math.round((st.end - st.start - (st.held || 0)) / 60000);
    root.innerHTML = `<div class="exam-score">${Math.round(total)} / 100 ${T2('tg2.s127')}</div><p class="meta">${T2('tg2.s128')}: ${mins} min</p>
      <div class="ctl"><button type="button" class="btn pri go-new">${T2('tg2.s129')}</button><button type="button" class="btn go-back">${T2('tg2.s130')}</button></div>${rows}
      <h3>${T2('tg2.s131')}</h3><div class="ex-sol"></div>`;
    examSolution(root.querySelector('.ex-sol'), ex);
  }
  root.addEventListener('click', e => {
    const b = q => e.target.closest(q);
    if (b('.go-new')) { if (!st || st.done) startNew(); else ask(b('.go-new'), T2('tg2.s132'), startNew); }
    if (b('.go-on')) exam();
    if (b('.go-res')) result();
    if (b('.go-back')) intro();
    if (b('.go-pause') && pauseCtl) pauseCtl.pause();
    if (b('.go-resume') && pauseCtl) pauseCtl.resume();
    if (b('.go-sub')) ask(b('.go-sub'), T2('tg2.s133'), () => submit(examData(st.seed)));
  });
  intro();
}

/* ================= FIIX písomka: úlohy z grafov po jednej =================
   Každá úloha: gen(level) -> dáta (volá sa pod seed-om), html(d), mount(el, d), key(d) -> časti s ključom,
   read(el, p) -> odpoveď študenta, sol(el, d) -> riešenie. Hodnotí sa funkciou judge(). */
const pxIn = (id, label, cls = 'tx') => `<label>${label} <input class="${cls}" data-p="${id}" autocomplete="off" spellcheck="false"></label>`;
const pxRead = (el, p) => { const f = el.querySelector(`[data-p="${typeof p === "object" ? p.id : p}"]`); return f ? f.value : ''; };
const PX = {
  hamilton: {
    gen: lv => hamGen(lv === 1 ? 5 : 6),
    html: H => `<p>${T2('tg2.s078', { p0: H.start })}</p><div class="tgw"><div class="px-ham"></div></div>
      <div class="ctl">${pxIn('1a', T2('tg2.s079'))}${pxIn('1b', T2('tg2.s080'), 'ci')}</div>
      <div class="ctl">${pxIn('1c', T2('tg2.s081'))}${pxIn('1d', T2('tg2.s080'), 'ci')}</div>`,
    mount: (el, H) => hamSheet(el.querySelector('.px-ham'), { V: H.V, W: H.W, cols: [{ alg: 'nn', start: H.start }, { alg: 'cl', start: H.start }], mode: 'exam' }),
    key(H) {
      const nn = TG.tspSolve(H.V, H.W, 'nn', H.start, false), cl = TG.tspSolve(H.V, H.W, 'cl', H.start, false);
      return [{ id: '1a', k: 'cyc', a: nn.cyc, label: T2('tg2.s079') }, { id: '1b', k: 'num', a: nn.weight, label: T2('tg2.s080') },
        { id: '1c', k: 'cyc', a: cl.cyc, label: T2('tg2.s081') }, { id: '1d', k: 'num', a: cl.weight, label: T2('tg2.s080') }];
    },
    read: pxRead,
    sol: (el, H) => { el.innerHTML = '<div class="tgw"><div class="s1"></div></div>'; hamSheet(el.querySelector('.s1'), { V: H.V, W: H.W, cols: [{ alg: 'nn', start: H.start }, { alg: 'cl', start: H.start }], mode: 'demo' }); },
  },
  dijkstra: {
    gen: lv => dijGen([8, 10, 12][lv - 1] || 10),
    html: D => `<p>${T2('tg2.s083', { p0: D.s, p1: D.t })}</p>
      <div class="tgw"><div class="gfig wide">${G(wspec(D.g, { hl: [D.s, D.t] }))}</div><div class="px-dij"></div></div>
      <div class="ctl">${pxIn('2b', T2('tg2.s084', { p0: D.s, p1: D.t }))}${pxIn('2c', T2('tg2.s085'), 'ci')}</div>`,
    mount: (el, D) => TG.genDij(el.querySelector('.px-dij'), { g: D.g, s: D.s, t: D.t, exam: true, nofig: true, nopath: true }),
    key(D) {
      const run = TG.dijRun(D.g, D.s);
      return [{ id: '2a', k: 'seq', a: run.order, label: T2('tg2.s104') }, { id: '2b', k: 'seq', a: TG.dijPath(run, D.s, D.t), label: T2('tg2.s084', { p0: D.s, p1: D.t }) },
        { id: '2c', k: 'num', a: run.d[D.t], label: T2('tg2.s085') }];
    },
    read: (el, p) => p.id === '2a' ? [...el.querySelectorAll('.px-dij .fs')].map(s => s.value).join('-') : pxRead(el, p.id),
    sol(el, D) {
      el.innerHTML = `<div class="tgw"><div class="player s2"></div><details><summary>${T2('tg2.s104')}</summary>${TG.evalBlock(TG.dijRun(D.g, D.s), Object.keys(D.g.nodes).length)}</details></div>`;
      TG.dijDemo(el.querySelector('.s2'), D.g, D.s, D.t);
    },
  },
  'kriticka-cesta': {
    gen: () => cpGenX(),
    html: () => `<p>${T2('tg2.s087')}</p><div class="tgw"><div class="px-cp"></div></div>
      <div class="ctl">${pxIn('3b', T2('tg2.s088'))}${pxIn('3e', T2('tg2.s089'), 'ci')}
      <label>${T2('tg2.s090')} <select data-p="3f"><option value="">?</option><option value="y">${T2('tg2.s091')}</option><option value="n">${T2('tg2.s092')}</option></select></label></div>`,
    mount: (el, C) => TG.genCp(el.querySelector('.px-cp'), { T: C, P: 2, exam: true }),
    key(C) {
      const cps = TG.cpSolve(C, 2);
      return [{ id: '3a', k: 'vec', a: C.map(t => cps.crit[t.id]), label: T2('tg2.s105') }, { id: '3b', k: 'seq', a: cps.path, label: T2('tg2.s088') },
        { id: '3c', k: 'row', a: cps.sched.slots[0], label: 'P1' }, { id: '3d', k: 'row', a: cps.sched.slots[1], label: 'P2' },
        { id: '3e', k: 'num', a: cps.sched.makespan, label: T2('tg2.s089') }, { id: '3f', k: 'opt', a: cps.optimal ? 'y' : 'n', label: T2('tg2.s090') }];
    },
    read(el, p) {
      if (p.id === '3a') { const by = {}; el.querySelectorAll('.px-cp .cr').forEach(i => by[i.dataset.id] = i.value); return Object.keys(by).sort().map(k => by[k] || '?').join(', '); }
      if (p.id === '3c' || p.id === '3d') return [...el.querySelectorAll(`.px-cp input.gc[data-q="${p.id === '3c' ? 0 : 1}"]`)].map(i => i.value.trim());
      return pxRead(el, p.id);
    },
    sol(el, C) { const cs = TG.cpSolve(C, 2); el.innerHTML = `<div class="tgw">${TG.cpTable(C)}<div class="gfig cpfig">${TG.cpDraw(C, cs)}</div>${TG.cpExplain(C, cs)}</div>`; },
  },
  kostra: {
    gen: lv => krGen([7, 10, 12][lv - 1] || 10),
    html: K => `<p>${T2('tg2.s094', { p0: K.root })}</p><div class="tgw"><div class="px-kr"></div></div>
      <div class="ctl">${pxIn('4a', T2('tg2.s095'))}${pxIn('4b', T2('tg2.s096'), 'ci')}${pxIn('4c', T2('tg2.s097'), 'ci')}</div>`,
    mount: (el, K) => TG.genKr(el.querySelector('.px-kr'), { g: K.g, root: K.root, alg: 'prim', exam: true }),
    key: K => [{ id: '4a', k: 'seq', a: primOrder(K.g, K.root), label: T2('tg2.s095') }, { id: '4b', k: 'num', a: TG.mstRun(K.g, 'kruskal').total, label: T2('tg2.s096') },
      { id: '4c', k: 'num', a: kruskalSkips(K.g), label: T2('tg2.s097') }],
    read: pxRead,
    sol(el, K) { el.innerHTML = '<div class="tgw"><div class="player s4"></div></div>'; TG.mstDemo(el.querySelector('.s4'), K.g, { algs: ['prim', 'kruskal'], root: K.root }); },
  },
  steiner: {
    gen: () => stGen(),
    html: P => `<p>${T2('tg2.s099', { p0: ptTxt(P) })}</p><div class="tgw"><div class="gfig wide">${stSvg(P)}</div></div>
      <div class="ctl">${pxIn('5a', T2('tg2.s100'), 'ci')}<label>${T2('tg2.s101')} <select data-p="5b"><option value="">?</option>${Object.keys(P).map(v => `<option>${v}</option>`).join('')}</select></label></div>
      <div class="ctl">${pxIn('5c', T2('tg2.s102'), 'ci')}${pxIn('5d', T2('tg2.s103'), 'ci')}</div>`,
    mount() {},
    key(P) {
      const st = steinerRun(P);
      return [{ id: '5a', k: 'dec', a: st.L, label: T2('tg2.s100') }, { id: '5b', k: 'pick', a: st.best.o, label: T2('tg2.s101') },
        { id: '5c', k: 'dec', a: st.best.len3, label: T2('tg2.s102') }, { id: '5d', k: 'dec', a: st.newL, label: T2('tg2.s103') }];
    },
    read: pxRead,
    sol(el, P) { el.innerHTML = '<div class="tgw"><div class="player s5"></div></div>'; steinerDemo(el.querySelector('.s5'), P); },
  },
  prehladavanie: {
    gen(lv) {
      const g = TG.randGraph([7, 10, 12][lv - 1] || 10, { extra: rnd(2, 5) }), V = Object.keys(g.nodes), s = V[rnd(0, V.length - 1)];
      return { g, s };
    },
    run(S) { const adj = {}, A = TG.mkAdj(S.g); Object.keys(S.g.nodes).forEach(v => adj[v] = A[v].map(x => x[0]).sort()); return TG.searchRun(adj, S.s); },
    html: S => `<p>${T2('tg.s148', { p0: S.s })}</p><div class="tgw"><div class="gfig wide">${G(wspec(S.g, { hl: [S.s], nolabel: 1 }))}</div></div>
      <div class="ctl">${pxIn('6a', `DFS (${T2('tg.s146')}):`)}</div><div class="ctl">${pxIn('6b', `BFS (${T2('tg.s147')}):`)}</div>`,
    mount() {},
    key(S) { const r = PX.prehladavanie.run(S); return [{ id: '6a', k: 'seq', a: r.dfs, label: 'DFS' }, { id: '6b', k: 'seq', a: r.bfs, label: 'BFS' }]; },
    read: pxRead,
    sol(el, S) {
      const r = PX.prehladavanie.run(S);
      el.innerHTML = `<div class="tgw"><div class="bi2"><div><b>DFS</b><ol class="log">${r.dlog.map(x => `<li>${x}</li>`).join('')}</ol></div><div><b>BFS</b><ol class="log">${r.blog.map(x => `<li>${x}</li>`).join('')}</ol></div></div></div>`;
    },
  },
};

/* ================= Euler trail / circuit: Fleury and Hierholzer (click the vertices in order) ================= */
const vcmp = (a, b) => /^\d+$/.test(a) && /^\d+$/.test(b) ? a - b : a.localeCompare(b);
const FHA = { fleury: T2('tg2.s134'), hierholzer: T2('tg2.s135') };
const WCOL = ['c1', 'c2', 'c3', 'c4', 'c5'];
function euConnected(g, es) {
  const V = Object.keys(g.nodes), live = V.filter(v => es.some(i => g.edges[i][0] === v || g.edges[i][1] === v));
  if (!live.length) return true;
  const seen = new Set([live[0]]), st = [live[0]];
  while (st.length) { const u = st.pop(); es.forEach(i => { const [a, b] = g.edges[i], o = a === u ? b : b === u ? a : null; if (o && !seen.has(o)) { seen.add(o); st.push(o); } }); }
  return live.every(v => seen.has(v));
}
function euGen(n, semi) {
  for (let tr = 0; tr < 400; tr++) {
    const g = TG.randGraph(n, { extra: rnd(4, 8), wmin: 1, wmax: 1 }); if (!g) continue;
    const V = Object.keys(g.nodes), deg = v => g.edges.filter(e => e[0] === v || e[1] === v).length, all = () => g.edges.map((_, i) => i);
    for (let changed = true; changed;) {
      changed = false;
      const odd = new Set(V.filter(v => deg(v) % 2));
      if (odd.size <= (semi ? 2 : 0)) break;
      for (const i of shuffle(all().filter(i => odd.has(g.edges[i][0]) && odd.has(g.edges[i][1])))) {
        const e = g.edges.splice(i, 1)[0];
        if (V.every(v => deg(v) > 0) && euConnected(g, all())) { changed = true; break; }
        g.edges.splice(i, 0, e);
      }
    }
    if (V.filter(v => deg(v) % 2).length === (semi ? 2 : 0) && g.edges.length >= n + 2) return g;
  }
  return null;
}
/* model run used by "Riešenie": the smallest neighbour first (Fleury skips bridges unless forced) */
function euModel(g, alg, start) {
  const rem = new Set(g.edges.map((_, i) => i)), inc = (i, u) => g.edges[i][0] === u || g.edges[i][1] === u, oth = (i, u) => g.edges[i][0] === u ? g.edges[i][1] : g.edges[i][0];
  const opts = u => [...rem].filter(i => inc(i, u)).sort((x, y) => vcmp(oth(x, u), oth(y, u)));
  const walk = s => { const w = { vs: [s], es: [] }; for (let u = s, o; (o = opts(u)).length;) {
    let i = o[0];
    if (alg === 'fleury' && o.length > 1) i = o.find(j => !euBridge(g, rem, j, u)) ?? o[0];
    rem.delete(i); w.es.push(i); u = oth(i, u); w.vs.push(u);
  } return w; };
  const walks = [walk(start)];
  while (alg === 'hierholzer' && rem.size) { const tour = euMerge(walks).vs, v = tour.find(x => opts(x).length); walks.push(walk(v)); }
  return walks;
}
function euBridge(g, rem, i, u) {
  const [a, b] = g.edges[i], v = a === u ? b : a, es = [...rem].filter(j => j !== i), seen = new Set([u]), st = [u];
  while (st.length) { const x = st.pop(); es.forEach(j => { const [p, q] = g.edges[j], o = p === x ? q : q === x ? p : null; if (o && !seen.has(o)) { seen.add(o); st.push(o); } }); }
  return !seen.has(v);
}
/* splice every sub-circuit into the tour at the first occurrence of its start */
function euMerge(walks) {
  let vs = walks[0].vs.slice(), es = walks[0].es.slice();
  walks.slice(1).forEach(w => { const k = vs.indexOf(w.vs[0]); vs = vs.slice(0, k).concat(w.vs, vs.slice(k + 1)); es = es.slice(0, k).concat(w.es, es.slice(k)); });
  return { vs, es };
}
function genFH(root, fx) {
  fx = fx || {};
  let g, walks = [], odd = [], solved = false;
  root.classList.add('fhw');
  root.innerHTML = `<div class="ctl">${fx.g ? '' : `<label>${T2('tg2.s136')}: <select class="n">${[6, 7, 8, 9, 10].map(k => `<option ${k === 8 ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
     <label>${T2('tg2.s137')}: <select class="ty"><option value="e">${T2('tg2.s138')}</option><option value="s">${T2('tg2.s139')}</option></select></label>`}
    ${fx.alg ? '' : `<label>${T2('tg2.s140')}: <select class="alg"><option value="fleury">${FHA.fleury}</option><option value="hierholzer">${FHA.hierholzer}</option></select></label>`}
    ${fx.g ? '' : `<button type="button" class="btn new">${BTN.newG}</button>`}</div>
    <p class="tq"></p><div class="gfig wide fhfig"></div><div class="stat"></div>
    <div class="ctl"><button type="button" class="btn undo">↶ ${T2('tg2.s130')}</button><button type="button" class="btn clr">${T2('tg2.s141')}</button>
    <button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button></div>
    <div class="fb" hidden></div><ol class="log"></ol>`;
  const $ = q => root.querySelector(q), alg = () => fx.alg || $('.alg').value;
  const used = () => new Set(walks.flatMap(w => w.es)), cur = () => walks.length ? walks[walks.length - 1].vs.slice(-1)[0] : null;
  const free = (u, U = used()) => g.edges.map((e, i) => i).filter(i => !U.has(i) && (g.edges[i][0] === u || g.edges[i][1] === u));
  const seqTxt = vs => vs.join(' – ');
  function task() {
    const h = alg() === 'hierholzer', e = !odd.length;
    $('.tq').innerHTML = (fx.g ? '' : T2('tg2.s142', { p0: odd.length ? odd.join(', ') : T2('tg2.none') })) +
      (h ? T2('tg2.s143', { p0: FHA.hierholzer, p1: e ? '' : ' ' + T2('tg2.must_odd'), p2: e ? ' ' + T2('tg2.only_start') : '' })
        : T2('tg2.s144', { p0: FHA.fleury, p1: e ? '' : ' ' + T2('tg2.must_odd') })) +
      (fx.g && e ? T2('tg2.s145') : '');
  }
  function draw(note) {
    const ec = {}; let k = 0;
    walks.forEach((w, wi) => w.es.forEach(i => { ec[i] = { c: alg() === 'hierholzer' ? WCOL[wi % WCOL.length] : 'c1', label: String(++k) }; }));
    const c = cur();
    $('.fhfig').innerHTML = G(wspec(g, { nolabel: true, ec, hl: c ? [c] : [] }));
    const keys = Object.keys(g.nodes); root.querySelectorAll('.fhfig g.nd').forEach((el, i) => el.dataset.v = keys[i]);
    const U = used(), m = g.edges.length;
    $('.stat').innerHTML = T2('tg2.s146', { p0: U.size, p1: m }) + (c ? T2('tg2.s147', { p0: c }) : '') +
      walks.map((w, wi) => `<br><span class="mk-${alg() === 'hierholzer' ? WCOL[wi % WCOL.length] : 'c1'}">${alg() === 'hierholzer' ? T2('tg2.s148', { p0: wi + 1, p1: T2(wi || odd.length !== 2 ? 'tg2.circuit' : 'tg2.trail') }) : T2('tg2.s149')}:</span> ${seqTxt(w.vs)}`).join('') +
      (note ? `<br><span class="warn">${note}</span>` : '');
  }
  function make() {
    if (fx.g) g = fx.g; else { g = euGen(+$('.n').value, $('.ty').value === 's'); }
    const deg = v => g.edges.filter(e => e[0] === v || e[1] === v).length;
    odd = Object.keys(g.nodes).filter(v => deg(v) % 2).sort(vcmp);
    walks = []; solved = false; $('.fb').hidden = true; $('.log').innerHTML = ''; task(); draw();
  }
  function click(v) {
    if (solved) return;
    const c = cur(), U = used();
    if (!walks.length) { walks.push({ vs: [v], es: [] }); return draw(); }
    const e = free(c, U).find(i => g.edges[i][0] === v && g.edges[i][1] === c || g.edges[i][1] === v && g.edges[i][0] === c);
    if (e !== undefined) { const w = walks[walks.length - 1]; w.es.push(e); w.vs.push(v); $('.fb').hidden = true; return draw(); }
    if (free(c, U).length) return draw(T2('tg2.s150', { p0: c, p1: v }));
    if (U.size === g.edges.length) return draw(T2('tg2.s151'));
    if (alg() === 'fleury') return draw(T2('tg2.s152', { p0: c }));
    const tour = new Set(walks.flatMap(w => w.vs));
    if (!tour.has(v) || !free(v, U).length) return draw(T2('tg2.s153'));
    walks.push({ vs: [v], es: [] }); draw();
  }
  function undo() {
    if (solved || !walks.length) return;
    const w = walks[walks.length - 1];
    if (w.es.length) { w.es.pop(); w.vs.pop(); } else walks.pop();
    $('.fb').hidden = true; $('.log').innerHTML = ''; draw();
  }
  function check() {
    const errs = [], rows = [], m = g.edges.length, U = used();
    if (!walks.length) { fbShow($('.fb'), false, [T2('tg2.s154')]); return; }
    const s0 = walks[0].vs[0];
    if (odd.length === 2 && !odd.includes(s0)) errs.push(T2('tg2.s155', { p0: odd.join(T2('tg2.and')), p1: s0 }));
    if (alg() === 'fleury') {
      const rem = new Set(g.edges.map((_, i) => i)); let bad = false, k = 0;
      walks[0].es.forEach((i, j) => {
        const u = walks[0].vs[j], v = walks[0].vs[j + 1], oth = [...rem].filter(x => x !== i && (g.edges[x][0] === u || g.edges[x][1] === u));
        let st = '✓', why = '';
        if (bad) st = '–';
        else if (oth.length && euBridge(g, rem, i, u)) {
          st = '✗'; bad = true;
          why = T2('tg2.s156', { p0: u, p1: v, p2: oth.map(x => g.edges[x][0] === u ? g.edges[x][1] : g.edges[x][0]).sort(vcmp).map(o => `${u}–${o}`).join(', ') });
          errs.push(T2('tg2.s157', { p0: j + 1 }) + why);
        }
        rows.push(`<li>${++k}. ${u} – ${v} <b>${st}</b>${why ? ' – ' + why : st === '–' ? ' ' + T2('tg2.s158') : ''}</li>`);
        rem.delete(i);
      });
    } else {
      walks.forEach((w, wi) => {
        const closed = w.vs[0] === w.vs[w.vs.length - 1], kind = wi === 0 && odd.length === 2 ? 'trail' : 'circ';
        const ok = kind === 'circ' ? closed : !closed;
        rows.push(`<li><span class="mk-${WCOL[wi % WCOL.length]}">${wi + 1}. ${kind === 'circ' ? T2('tg2.s159') : T2('tg2.s160')} ${T2('tg2.s161')} ${w.vs[0]}</span>: ${seqTxt(w.vs)} (${w.es.length} ${T2('tg2.s162')}) <b>${ok ? '✓' : '…'}</b></li>`);
      });
    }
    if (U.size < m) errs.push(T2('tg2.s163', { p0: U.size, p1: m }));
    fbShow($('.fb'), !errs.length, errs);
    const res = euMerge(walks), circ = res.vs[0] === res.vs[res.vs.length - 1];
    if (!errs.length) $('.fb').innerHTML += ' ' + T2('tg2.s164', { p0: T2(circ ? 'tg2.circuit' : 'tg2.trail'), p1: m });
    let tail = '';
    if (alg() === 'hierholzer' && walks.length > 1) {
      let acc = walks[0].vs.slice();
      const steps = walks.slice(1).map(w => { const k = acc.indexOf(w.vs[0]); acc = acc.slice(0, k).concat(w.vs, acc.slice(k + 1)); return T2('tg2.s165', { p0: seqTxt(w.vs), p1: w.vs[0] }) + `: ${seqTxt(acc)}`; });
      tail = steps.map(x => `<li>${x}</li>`).join('');
    }
    if (U.size === m) tail += `<li><b>${T2('tg2.s166')}</b>: ${res.es.map((i, k) => `${k + 1}. ${res.vs[k]}–${res.vs[k + 1]}`).join(', ')}</li>`;
    $('.log').innerHTML = `<li class="hd"><b>${T2('tg2.s167')}</b></li>` + rows.join('') + tail;
  }
  function solve() {
    const s = fx.start || (odd.length ? odd[0] : Object.keys(g.nodes).sort(vcmp)[0]);
    walks = euModel(g, alg(), s); solved = true; draw(); check();
  }
  root.addEventListener('click', e => {
    const nd = e.target.closest('.fhfig g.nd'); if (nd) return click(nd.dataset.v);
    if (e.target.closest('.new')) make(); if (e.target.closest('.undo')) undo(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve();
    if (e.target.closest('.clr')) { walks = []; solved = false; $('.fb').hidden = true; $('.log').innerHTML = ''; draw(); }
  });
  root.addEventListener('change', e => { if (e.target.matches('.n,.ty')) make(); if (e.target.matches('.alg')) { walks = []; solved = false; $('.fb').hidden = true; $('.log').innerHTML = ''; task(); draw(); } });
  make();
}

/* ================= tasks of the písomky 2023/24 (three groups) and 2025/26 ================= */
const scaleP = (P, k, pad = 28) => {
  const xs = Object.values(P).map(p => p[0]), ys = Object.values(P).map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nodes = {};
  Object.entries(P).forEach(([v, [x, y]]) => nodes[v] = [Math.round(pad + (x - x0) * k), Math.round(pad + (y - y0) * k)]);
  return { nodes, w: Math.round(2 * pad + (Math.max(...xs) - x0) * k), h: Math.round(2 * pad + (Math.max(...ys) - y0) * k) };
};
const gr = (P, es, k) => Object.assign(scaleP(P, k), { edges: es.split(' ').map(t => { const [a, b, w] = t.split(/[-:]/); return [a, b, w === undefined ? 1 : +w]; }) });
const P_PENT = { E: [672, 213], D: [673, 350], A: [286, 490], C: [557, 458], H: [790, 457], F: [1062, 486], B: [418, 530], G: [930, 527], J: [623, 545], K: [723, 545], M: [594, 636], N: [755, 635], L: [487, 671], O: [860, 668], P: [675, 692], Q: [517, 822], R: [675, 800], S: [832, 822], T: [437, 930], U: [913, 927] };
const PENT = gr(P_PENT, 'E-A:11 E-D:3 E-F:15 D-C:4 D-H:5 C-B:2 C-J:2 H-G:4 H-K:5 A-B:1 A-T:10 F-G:2 F-U:14 B-L:7 J-K:4 J-M:2 K-N:5 G-O:6 L-M:2 L-Q:5 M-P:3 N-P:4 N-O:8 P-R:5 O-S:9 Q-R:7 R-S:5 Q-T:3 S-U:9 T-U:17', 0.58);
const GRID = gr({ A: [0, 0], E: [180, 0], I: [360, 0], M: [540, 0], B: [0, 160], F: [180, 160], J: [360, 160], N: [540, 160], C: [0, 320], G: [180, 320], K: [360, 320], O: [540, 320], D: [0, 480], H: [180, 480], L: [360, 480], P: [540, 480] },
  'A-E:1 E-I:13 I-M:2 A-B:7 B-E:4 I-J:9 I-N:6 M-N:4 B-F:8 F-J:1 B-C:11 F-G:10 J-K:1 N-O:3 G-K:3 K-O:5 C-H:7 C-D:4 G-H:8 O-L:4 O-P:12 D-H:14 H-L:3 L-P:6', 0.6);
const P_KG1 = { 5: [541, 117], 6: [545, 260], 8: [181, 332], 2: [914, 324], 4: [303, 402], 1: [545, 400], 16: [792, 396], 9: [426, 470], 3: [670, 468], 7: [430, 610], 13: [672, 606], 12: [308, 683], 15: [550, 680], 18: [797, 676], 11: [188, 752], 17: [920, 742], 10: [556, 818], 14: [558, 958] };
const KG1 = gr(P_KG1, '5-8:17 5-2:12 8-11:16 2-17:5 11-14:7 17-14:8 5-6:15 8-4:12 2-16:8 11-12:7 17-18:24 14-10:4 6-3:4 3-18:7 6-9:5 9-12:17 4-1:7 1-16:9 4-7:14 7-10:5 16-13:12 13-10:24 12-15:19 15-18:15 1-15:7 9-13:5 7-3:15', 0.46);
const P_KG = { A: [552, 0], B: [360, 227], C: [755, 220], D: [95, 346], E: [1028, 332], F: [453, 347], G: [666, 345], H: [395, 548], I: [736, 543], J: [252, 598], K: [882, 588], L: [567, 668], M: [570, 820], N: [287, 888], O: [858, 877] };
const KG_E = 'A-D A-B A-C A-E D-B B-G C-F C-E B-H C-I D-J D-N F-J F-I F-L G-H G-L G-K H-I E-K E-O J-L L-K J-N H-M I-M K-O N-M M-O N-O'.split(' ');
const kgW = ws => KG_E.map((e, i) => `${e}:${ws[i]}`).join(' ');
const KG2 = gr(P_KG, kgW([8, 12, 19, 8, 13, 5, 11, 4, 11, 3, 9, 15, 7, 7, 13, 5, 9, 8, 2, 2, 4, 17, 8, 12, 12, 7, 5, 15, 7, 17]), 0.43);
const KG3 = gr(P_KG, kgW([11, 4, 15, 11, 9, 4, 11, 3, 13, 2, 15, 16, 8, 8, 16, 3, 9, 9, 1, 12, 15, 6, 3, 4, 9, 2, 7, 8, 11, 12]), 0.43);
const EU1 = gr({ 7: [520, 58], 5: [322, 167], 11: [722, 167], 4: [398, 243], 10: [645, 243], 1: [217, 368], 12: [826, 370], 2: [398, 493], 8: [645, 493], 3: [321, 570], 9: [720, 571], 6: [520, 677] },
  '7-5 7-11 7-4 7-10 5-11 5-1 5-3 11-12 11-9 4-10 4-1 4-2 10-12 10-8 1-2 1-3 12-8 12-9 2-8 2-6 3-9 3-6 8-6 9-6', 0.55);
const EU2 = gr({ 4: [423, 113], 1: [758, 110], 2: [590, 229], 7: [437, 317], 5: [741, 315], 10: [253, 404], 3: [926, 398], 8: [437, 490], 6: [741, 488], 11: [587, 575], 12: [420, 690], 9: [756, 689] },
  '4-1 4-2 4-7 4-10 1-2 1-5 1-3 2-8 2-6 7-5 7-10 7-11 5-3 5-11 10-8 10-12 3-6 3-9 8-6 8-12 11-12 11-9 6-9 12-9', 0.55);
const EU3 = gr({ 5: [258, 57], 11: [848, 60], 7: [553, 141], 4: [487, 286], 10: [616, 286], 1: [340, 347], 12: [763, 349], 2: [486, 410], 8: [614, 410], 6: [548, 554], 3: [253, 636], 9: [845, 638] },
  '5-11 5-7 5-1 5-3 11-7 11-12 11-9 7-4 7-10 4-10 4-1 4-2 10-12 10-8 1-2 1-3 2-8 2-6 8-12 8-6 12-9 6-3 6-9 3-9', 0.55);
const K6 = 'ABCDEF'.split('');
const kWs = s => kW(K6, s);
const cpT = s => s.split(' ').map(t => { const [id, dur, pre] = t.split(':'); return { id, dur: +dur, pre: pre ? pre.split(',') : [] }; });
const CP_NET = 'a b c d e:a f:a,b g:a,b,c h:d i:e,f j:f,g k:g,h l:j,k'.split(' ');
const cpNet = durs => cpT(CP_NET.map((t, i) => { const [id, pre] = t.split(':'); return `${id}:${durs[i]}${pre ? ':' + pre : ''}`; }).join(' '));
const PAST = {
  y26: { name: T2('tg2.s168'), ham: { W: kWs('AF9 AE5 AB3 AC6 AD7 FB11 FC8 FD13 FE14 BE16 BC15 BD10 EC12 ED2 CD4'), algs: ['ni', 'cl'], start: 'A' },
    dij: { g: GRID, s: 'M', t: 'D' }, cp: { T: cpT('A:2 B:3 C:4 D:5 F:1:A,B G:3:B,C H:2:C I:2:D,H J:1:F,G K:3:H L:1:I M:4:L N:1:O O:2:J,K P:2:K,M'), P: 2 } },
  a24: { name: T2('tg2.s169'), eu: EU1, ham: { W: kWs('AF7 AE5 AB9 AC6 AD2 FB8 FD13 FC11 FE4 BE16 BC12 BD10 EC3 ED15 CD14'), algs: ['nn', 'cl'], start: 'D' },
    dij: { g: PENT, s: 'T', t: 'H' }, cp: { T: cpNet([7, 1, 3, 5, 3, 2, 7, 1, 2, 3, 5, 2]), P: 3, fig: true }, kr: { g: KG1, root: '1' } },
  b24: { name: T2('tg2.s170'), eu: EU2, ham: { W: kWs('AF8 AE9 AB5 AC12 AD13 FB3 FD7 FC11 FE14 BE2 BC15 BD10 EC6 ED16 CD4'), algs: ['nn', 'cl'], start: 'E' },
    dij: { g: PENT, s: 'U', t: 'D' }, cp: { T: cpNet([4, 2, 6, 4, 4, 6, 1, 5, 6, 2, 2, 4]), P: 3, fig: true }, kr: { g: KG2, root: 'A' } },
  c24: { name: T2('tg2.s171'), eu: EU3, ham: { W: kWs('AF3 AE5 AB9 AC12 AD7 FB8 FD13 FC11 FE4 BE16 BC15 BD10 EC6 ED2 CD14'), algs: ['nn', 'cl'], start: 'B' },
    dij: { g: PENT, s: 'A', t: 'O' }, cp: { T: cpNet([3, 6, 2, 4, 5, 2, 4, 2, 5, 2, 2, 7]), P: 3, fig: true }, kr: { g: KG3, root: 'A' } }
};
const PAST_TASKS = {
  eu: { t: T2('tg2.s172'),
    q: T2('tg2.s173'),
    mount: (el, p) => { el.innerHTML = `<h4>${FHA.fleury}</h4><div class="m1"></div><h4>${FHA.hierholzer}</h4><div class="m2"></div>`; genFH(el.querySelector('.m1'), { g: p.eu, alg: 'fleury', start: '1' }); genFH(el.querySelector('.m2'), { g: p.eu, alg: 'hierholzer', start: '1' }); } },
  ham: { t: T2('tg2.s174'),
    q: p => p.ham.algs[0] === 'ni' ? T2('tg2.s175')
      : T2('tg2.s176', { p0: p.ham.start }),
    mount: (el, p) => hamSheet(el, { V: K6, W: p.ham.W, cols: p.ham.algs.map(a => ({ alg: a, start: p.ham.start })), mode: 'practice', path: true }) },
  dij: { t: T2('tg2.s082'),
    q: T2('tg2.s177'),
    mount: (el, p) => TG.genDij(el, { g: p.dij.g, s: p.dij.s, t: p.dij.t }) },
  cp: { t: T2('tg2.s178'),
    q: p => p.cp.P === 2 ? T2('tg2.s179')
      : T2('tg2.s180'),
    mount: (el, p) => TG.genCp(el, { T: p.cp.T, P: p.cp.P, fig: !!p.cp.fig }) },
  kr: { t: T2('tg2.s181'),
    q: p => T2('tg2.s182', { p0: p.kr.root ? ' ' + T2('tg2.prim_root', { v: p.kr.root }) : '' }),
    mount: (el, p) => { el.innerHTML = `<h4>${T2('tg2.s183')}</h4><div class="m1"></div><h4>${T2('tg2.s184')}</h4><div class="m2"></div>`; TG.genKr(el.querySelector('.m1'), { g: p.kr.g, alg: 'kruskal' }); TG.genKr(el.querySelector('.m2'), { g: p.kr.g, alg: 'prim', root: p.kr.root }); } }
};
function genPast(root) {
  root.innerHTML = `<div class="ctl"><label>${T2('tg2.s185')}: <select class="ex">${Object.entries(PAST).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('')}</select></label>
    <label>${T2('tg2.s186')}: <select class="tk"></select></label></div><p class="tq pq"></p><div class="past"></div>`;
  const $ = q => root.querySelector(q);
  const fill = () => {
    const p = PAST[$('.ex').value], ks = Object.keys(PAST_TASKS).filter(k => p[k]);
    $('.tk').innerHTML = ks.map((k, i) => `<option value="${k}">${i + 1}. ${PAST_TASKS[k].t}</option>`).join('');
    mount();
  };
  const mount = () => {
    const p = PAST[$('.ex').value], T = PAST_TASKS[$('.tk').value], q = typeof T.q === 'function' ? T.q(p) : T.q;
    $('.pq').innerHTML = q;
    const box = document.createElement('div'); box.className = 'past'; $('.past').replaceWith(box);   // a fresh element drops the old listeners
    T.mount(box, p);
  };
  $('.ex').addEventListener('change', fill); $('.tk').addEventListener('change', mount);
  fill();
}

/* ================= mount ================= */
function init() {
  document.querySelectorAll('.tgw [data-ham]').forEach(el => {
    const [set, algs, mode] = el.dataset.ham.split(' '), H = SETS[set];
    hamSheet(el, { V: H.V, W: H.W, cols: algs.split(',').map(a => ({ alg: a, start: H.start })), mode });
  });
  document.querySelectorAll('.tgw [data-kfig]').forEach(el => { const H = SETS[el.dataset.kfig]; el.innerHTML = G(wspec(TG.kgraph(H.V, H.W, false), {})); });
  document.querySelectorAll('.tgw [data-cptab]').forEach(el => { el.innerHTML = TG.cpTable(SETS[el.dataset.cptab]); });
  document.querySelectorAll('.tgw [data-cp]').forEach(el => TG.cpExample(el, SETS[el.dataset.cp], [2, 3]));
  document.querySelectorAll('.tgw [data-cpgen]').forEach(el => TG.genCp(el, { gen: cpGenX, P: 2, fig: true }));
  document.querySelectorAll('.tgw [data-cpfill]').forEach(el => TG.genCp(el, { T: SETS[el.dataset.cpfill], P: 2, exam: el.dataset.mode !== 'practice' }));
  document.querySelectorAll('.tgw [data-dijfill]').forEach(el => { const [g, s, t] = el.dataset.dijfill.split(' '); TG.genDij(el, { g: TG.GRAPHS[g], s, t, exam: el.dataset.mode !== 'practice', nofig: true, nopath: el.dataset.mode !== 'practice' }); });
  document.querySelectorAll('.tgw [data-krfill]').forEach(el => { const [g, r] = el.dataset.krfill.split(' '); TG.genKr(el, { g: TG.GRAPHS[g], root: r, alg: 'prim', exam: el.dataset.mode !== 'practice' }); });
  document.querySelectorAll('.tgw [data-stfig]').forEach(el => { const k = el.dataset.stfig; el.innerHTML = stSvg(SETS[k] || JSON.parse(k)); });
  // bipartite graph: data-bip="abcd|wxyz|aw ax bw cw dx dy dz"
  document.querySelectorAll('.tgw [data-bip]').forEach(el => { const [X, Y, E] = el.dataset.bip.split('|'); el.innerHTML = G(wspec(bipG(X.split(''), Y.split(''), E.split(' ').map(t => [t[0], t[1]]), +(el.dataset.w || 360)), { nolabel: true })); });
  document.querySelectorAll('.tgw [data-steiner]').forEach(el => { const s = el.dataset.steiner, P = SETS[s] || JSON.parse(s); steinerDemo(el, P); });
  document.querySelectorAll('.tgw [data-aug]').forEach(el => augDemo(el, 'abcdefg'.split(''), 'hijkmn'.split(''),
    'ah bh bi ch di dj dk ei ej fk fm gj gn'.split(' ').map(t => [t[0], t[1]]), 'ah bi dj fk gn'.split(' ').map(t => [t[0], t[1]])));
  document.querySelectorAll('.tgw [data-gs]').forEach(el => {
    const ex = GS_EX, flip = el.dataset.gs === 'women';
    gsDemo(el, flip ? ex.women : ex.men, flip ? ex.men : ex.women);
  });
  [['genHam', genHam], ['genSteiner', genSteiner], ['genMatch', genMatch], ['genGS', genGS], ['genExam', genExam], ['genFH', genFH], ['genPast', genPast]].forEach(([id, f]) => { const e = $id(id); if (e) f(e); });
}
window.TG2 = { PX, seeded, shown, ask, init, genHam, genSteiner, genMatch, genFH, hamSheet, steinerDemo, augDemo, stSvg, bipG, hamGen, stGen, hamSteps, steinerRun, augRun, gsRun, examData, examKey, judge, SETS, primOrder, kruskalSkips, hallViolation };
})();
