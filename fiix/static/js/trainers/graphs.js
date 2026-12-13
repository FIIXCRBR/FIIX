/* FIIX: тренажёры теории графов (перенесены из старого проекта, тексты в fiix/i18n/trainers/tg.*.yaml).
 * Монтирует их tgmount.js по блокам `::: trainer …`; window.TG — решатели и рендер.
 * Graph theory widgets for ADM lessons (blocks tg*).
 * Ported from the standalone page teoria-grafov.html: SVG renderer, step players and
 * self-generating trainers (Dijkstra, spanning tree, TSP heuristics, critical path,
 * eulerization, DFS/BFS). Mount points are elements with the ids used below; a lesson
 * only contains the ones it needs. Texts: Slovak and Ukrainian, chosen by <html lang>. */
(function () {
'use strict';
const UK = (document.documentElement.lang || '').toLowerCase().startsWith('uk');
const L2 = (sk, uk) => UK ? uk : sk;
const T2 = (k, v) => window.FT.T(k, v);
const $id = id => document.getElementById(id);

/* ---------- graph renderer ---------- */
function G(s) {
  const r = s.r ?? 14, N = s.nodes, L = s.labels || {}, fs = s.fs || 12;
  const pt = n => ({ x: N[n][0], y: N[n][1] });
  const cols = ['e', 'c1', 'c2', 'c3', 'c4', 'c5'];
  const uid = 'm' + Math.random().toString(36).slice(2, 8);
  let out = `<svg class="gr" viewBox="0 0 ${s.w} ${s.h}" xmlns="http://www.w3.org/2000/svg"><defs>` +
    cols.map(c => `<marker id="${uid}-${c}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0L10,5L0,10z" style="fill:var(--tg-${c === 'e' ? 'edge' : c})"/></marker>`).join('') + '</defs>';
  out += s.extra || '';
  let E = '', T = '', H = '';
  (s.edges || []).forEach(([a, b, o = {}], ei) => {
    const A = pt(a), cls = 'ed ' + (o.c || '');
    let d, lx, ly;
    if (a === b) {
      const g = (o.ang ?? -90) * Math.PI / 180, R = o.size ?? 40;
      const p = (t, k) => [A.x + k * Math.cos(g + t), A.y + k * Math.sin(g + t)];
      const f = q => q.map(v => v.toFixed(1)).join(',');
      d = `M${f(p(-0.45, r))} C${f(p(-0.75, R * 1.5))} ${f(p(0.75, R * 1.5))} ${f(p(0.45, r))}`;
      [lx, ly] = p(0, R * 1.25 + 7);
    } else if (o.via && o.via.length) {
      const B = pt(b), P = [[A.x, A.y], ...o.via, [B.x, B.y]];
      const un = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
      const u0 = un(P[0], P[1]), u1 = un(P[P.length - 1], P[P.length - 2]);
      P[0] = [A.x + u0[0] * r, A.y + u0[1] * r]; P[P.length - 1] = [B.x + u1[0] * (r + 1), B.y + u1[1] * (r + 1)];
      const f = q => q.map(v => v.toFixed(1)).join(',');
      d = `M${f(P[0])}`;
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
        d += ` C${f([p1[0] + (p2[0] - p0[0]) / 8, p1[1] + (p2[1] - p0[1]) / 8])} ${f([p2[0] - (p3[0] - p1[0]) / 8, p2[1] - (p3[1] - p1[1]) / 8])} ${f(p2)}`;
      }
      const m = P[Math.floor(P.length / 2)]; lx = m[0]; ly = m[1];
    } else {
      const B = pt(b), dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, bend = o.bend || 0;
      const cx = (A.x + B.x) / 2 + nx * bend * 2, cy = (A.y + B.y) / 2 + ny * bend * 2;
      const u = (px, py) => { const l = Math.hypot(cx - px, cy - py); return [(cx - px) / l, (cy - py) / l]; };
      const [ux, uy] = u(A.x, A.y), [vx, vy] = u(B.x, B.y);
      const sx = A.x + ux * r, sy = A.y + uy * r, ex = B.x + vx * (r + 1), ey = B.y + vy * (r + 1);
      d = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
      const t = o.lt ?? 0.5, m = (1 - t) * (1 - t), q = 2 * (1 - t) * t, w = t * t;
      const sg = o.ls ?? (bend < 0 ? -1 : 1), off = o.lo ?? 11;
      lx = m * A.x + q * cx + w * B.x + nx * off * sg; ly = m * A.y + q * cy + w * B.y + ny * off * sg;
    }
    const mk = o.dir ? ` marker-end="url(#${uid}-${/^c\d$/.test(o.c || '') ? o.c : 'e'})"` : '';
    E += `<path class="${cls}" d="${d}"${mk}/>`;
    if (s.click) H += `<path class="hit" data-e="${ei}" d="${d}"/>`;
    if (o.label) T += `<text class="el ${o.c || ''}${o.wt ? ' wt' : ''}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${o.label}</text>`;
  });
  let V = '';
  Object.keys(N).forEach(n => {
    const P = pt(n), lab = (n in L) ? L[n] : n;
    const cls = 'nd' + ((s.hl || []).includes(n) ? ' on' : '') + ((s.iso || []).includes(n) ? ' iso' : '');
    V += `<g class="${cls}"><circle cx="${P.x}" cy="${P.y}" r="${r}"/>` + (lab !== '' ? `<text x="${P.x}" y="${P.y}" text-anchor="middle" dominant-baseline="central" style="font-size:${fs}px">${lab}</text>` : '') + '</g>';
    if (s.deg && s.deg[n] != null) {
      const off = (s.degOff || {})[n] || [r + 5, -r - 2];
      V += `<text class="dg" x="${P.x + off[0]}" y="${P.y + off[1]}" text-anchor="middle" dominant-baseline="central">${s.deg[n]}</text>`;
    }
  });
  return out + E + V + T + H + '</svg>';
}
const sub = { D1: 'D₁', D2: 'D₂', D3: 'D₃', S1: 'S₁', S2: 'S₂', S3: 'S₃' };
const pent = { A: [80, 18], B: [146, 66], C: [121, 144], D: [39, 144], E: [14, 66] };
const GR = {
  k33: { w: 280, h: 180, labels: sub, fs: 11, nodes: { D1: [40, 30], D2: [140, 30], D3: [240, 30], S1: [40, 150], S2: [140, 150], S3: [240, 150] },
    edges: ['D1', 'D2', 'D3'].flatMap(d => ['S1', 'S2', 'S3'].map(s => [d, s])) },
  bow: { w: 160, h: 162, nodes: pent, edges: [['A', 'B'], ['B', 'C'], ['C', 'A'], ['A', 'D'], ['D', 'E'], ['E', 'A']] }
};

/* ---------- helpers ---------- */
const INF = Infinity;
const LET = 'ABCDEFGHIJKL';
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = s => { const t = String(s ?? '').trim().replace(',', '.'); if (t === '') return NaN; const m = t.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/); return m ? +m[1] / +m[2] : Number(t); };
const fmtD = d => d === INF ? '∞' : d;
const BTN = { chk: T2('tg.s001'), sol: T2('tg.s002'), newG: T2('tg.s003') };

function mkAdj(g) { const A = {}; Object.keys(g.nodes).forEach(v => A[v] = []); g.edges.forEach(([a, b, w], i) => { A[a].push([b, w, i]); if (!g.directed) A[b].push([a, w, i]); }); Object.values(A).forEach(l => l.sort((x, y) => x[0].localeCompare(y[0]))); return A; }
function eIdx(g, a, b) { return g.edges.findIndex(([x, y]) => (x === a && y === b) || (!g.directed && x === b && y === a)); }
function wspec(g, opt = {}) {
  return { w: g.w, h: g.h, nodes: g.nodes, labels: g.labels, r: g.r || 14, fs: g.fs, hl: opt.hl || [], iso: opt.iso || [], click: opt.click, deg: opt.deg, degOff: opt.degOff,
    edges: g.edges.map(([a, b, w], i) => [a, b, Object.assign({ label: opt.nolabel ? '' : String(w), lo: 0, wt: 1, lt: g.lt ? g.lt[i] : .5, dir: g.directed ? 1 : 0, bend: g.bend ? g.bend[i] : 0 }, (opt.ec || {})[i] || {})]).concat(opt.extra || []) };
}

/* ---------- random planar-ish graph (up to 12 vertices) ---------- */
function segX(p1, p2, p3, p4) {
  const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function ptSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy); t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function randGraph(n, { extra = 3, wmin = 1, wmax = 9 } = {}) {
  const C = 100, M = 35, cols = n <= 9 ? 3 : 4, rows = 3, cells = cols * rows;
  for (let tries = 0; tries < 500; tries++) {
    const cl = shuffle([...Array(cells).keys()]).slice(0, n).sort((a, b) => a - b);
    const pts = cl.map(c => [M + (c % cols) * C + rnd(-14, 14), M + Math.floor(c / cols) * C + rnd(-12, 12)]);
    const ids = LET.slice(0, n).split(''), nodes = {};
    ids.forEach((v, i) => nodes[v] = pts[i]);
    const cand = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const len = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (len > C * 2.3) continue;
      let bad = false;
      for (let k = 0; k < n; k++) if (k !== i && k !== j && ptSeg(pts[k], pts[i], pts[j]) < 26) bad = true;
      if (!bad) cand.push({ i, j, len });
    }
    const crosses = (e, ch) => ch.some(f => f.i !== e.i && f.i !== e.j && f.j !== e.i && f.j !== e.j && segX(pts[e.i], pts[e.j], pts[f.i], pts[f.j]));
    const par = [...Array(n).keys()], fnd = x => par[x] === x ? x : (par[x] = fnd(par[x]));
    const chosen = [];
    cand.map(e => ({ e, k: e.len + Math.random() * 70 })).sort((a, b) => a.k - b.k).forEach(({ e }) => {
      if (fnd(e.i) !== fnd(e.j) && !crosses(e, chosen)) { par[fnd(e.i)] = fnd(e.j); chosen.push(e); }
    });
    if (chosen.length < n - 1) continue;
    shuffle(cand.filter(e => !chosen.includes(e) && e.len < C * 1.6)).forEach(e => { if (chosen.length < n - 1 + extra && !crosses(e, chosen)) chosen.push(e); });
    return { w: (cols - 1) * C + 2 * M, h: (rows - 1) * C + 2 * M, nodes, edges: chosen.map(e => [ids[e.i], ids[e.j], rnd(wmin, wmax)]) };
  }
  return null;
}
function orientFrom(g, s) {
  const und = mkAdj(Object.assign({}, g, { directed: false })), seen = new Set([s]), q = [s], tree = new Map();
  while (q.length) { const u = q.shift(); und[u].forEach(([v, w, i]) => { if (!seen.has(v)) { seen.add(v); q.push(v); tree.set(i, [u, v]); } }); }
  const edges = g.edges.map(([a, b, w], i) => tree.has(i) ? [...tree.get(i), w] : (Math.random() < .5 ? [a, b, w] : [b, a, w]));
  return Object.assign({}, g, { edges, directed: true });
}

/* ---------- stepper: render(k) -> {svg, txt, extra} ---------- */
function stepper(el, n, render) {
  let k = 0;
  el.innerHTML = `<div class="pl-svg"></div><div class="pl-ctrl"><button type="button" data-a="first" aria-label="start">⏮</button><button type="button" data-a="prev" aria-label="back">◀</button><span class="pl-k"></span><button type="button" data-a="next" aria-label="next">▶</button><button type="button" data-a="last" aria-label="end">⏭</button></div><div class="pl-cap"></div><div class="pl-extra"></div>`;
  const $ = q => el.querySelector(q);
  const draw = () => { const r = render(k); $('.pl-svg').innerHTML = r.svg; $('.pl-cap').innerHTML = r.txt; $('.pl-extra').innerHTML = r.extra || ''; $('.pl-k').textContent = (k === 0 ? 'start' : k) + ' / ' + n; };
  el.querySelector('.pl-ctrl').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; k = { first: 0, prev: Math.max(0, k - 1), next: Math.min(n, k + 1), last: n }[b.dataset.a]; draw(); });
  draw();
}

/* ---------- feedback ---------- */
function fbShow(el, ok, items) {
  el.hidden = false; el.className = 'fb ' + (ok ? 'good' : 'badf');
  el.innerHTML = ok ? T2('tg.s004') : `<b>${T2('tg.s005')}</b><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
}
const clearMarks = root => root.querySelectorAll('.ok-c,.bad-c').forEach(x => x.classList.remove('ok-c', 'bad-c'));
function ctlHTML(nOpts, nDef, nLabel, newLbl, extra = '') {
  return `<div class="ctl"><label>${nLabel}: <select class="n">${nOpts.map(k => `<option ${k === nDef ? 'selected' : ''}>${k}</option>`).join('')}</select></label>${extra}
  <button type="button" class="btn new">${newLbl || BTN.newG}</button>
  <button type="button" class="btn pri chk">${BTN.chk}</button>
  <button type="button" class="btn sol">${BTN.sol}</button></div>`;
}

/* ---------- Dijkstra ---------- */
function dijRun(g, s) {
  const A = mkAdj(g), V = Object.keys(g.nodes), d = {}, p = {}, fixed = [], rows = [];
  V.forEach(v => d[v] = INF); d[s] = 0;
  for (let r = 0; r < V.length; r++) {
    const upd = [], tries = [];
    if (r > 0) {
      const u = fixed[r - 1];
      A[u].forEach(([v, w]) => {
        if (fixed.includes(v)) return;
        const nw = d[u] + w, ch = nw < d[v];
        tries.push({ u, v, du: d[u], w, old: d[v], nw, ch });
        if (ch) { upd.push([v, d[v], nw]); d[v] = nw; p[v] = u; }
      });
    }
    const un = V.filter(v => !fixed.includes(v)), m = Math.min(...un.map(v => d[v])), cand = un.filter(v => d[v] === m).sort();
    const labels = {}; un.forEach(v => labels[v] = { d: d[v], p: p[v] });
    rows.push({ labels, cand, fix: cand[0], upd, tries, from: r > 0 ? fixed[r - 1] : null });
    fixed.push(cand[0]);
  }
  return { rows, d, p, order: fixed };
}
const evalLine = t => `W(${t.v}) = W(${t.u}) + w(${t.u},${t.v}) = ${t.du} + ${t.w} = ${t.nw} ${t.ch ? '&lt;' : '≥'} ${fmtD(t.old)}` + (t.ch ? ' <b class="zm">ZM</b>' : ` <span class="muted">${T2('tg.s006')}</span>`);
function evalBlock(run, upto) {
  let h = '';
  run.rows.slice(0, upto).forEach((row, r) => {
    if (r === 0) { h += `<li>${T2('tg.s007', { p0: row.fix })}</li>`; return; }
    h += `<li>${T2('tg.s008', { p0: row.from })}<div class="evl">${row.tries.length ? row.tries.map(evalLine).join('<br>') : T2('tg.s009')}</div>` +
      T2('tg.s010', { p0: row.fix, p1: fmtD(row.labels[row.fix].d) }) + '</li>';
  });
  return `<ol class="log">${h}</ol>`;
}
const cellTxt = L => L.d === INF ? '∞' : `<small>${L.p || '&nbsp;'}</small>${L.d}`;
function dijTable(run, cols, upto) {
  let h = '<table class="dt"><thead><tr><th>#</th>' + cols.map(v => `<th>${v}</th>`).join('') + '</tr></thead><tbody>';
  run.rows.slice(0, upto).forEach((row, r) => {
    h += `<tr><td class="rn">${r + 1}</td>` + cols.map(v => {
      if (run.order.slice(0, r).includes(v)) return '<td class="fx"></td>';
      return `<td class="${row.fix === v ? 'fxn' : ''}">${cellTxt(row.labels[v])}</td>`;
    }).join('') + '</tr>';
  });
  return h + '</tbody></table>';
}
function dijPath(run, s, t) { if (run.d[t] === INF) return []; const p = [t]; while (p[0] !== s) p.unshift(run.p[p[0]]); return p; }
function dijDemo(el, g, s, target) {
  const run = dijRun(g, s), V = Object.keys(g.nodes), cols = [s, ...V.filter(v => v !== s).sort()], n = V.length, sep = g.directed ? '→' : '–';
  stepper(el, n, k => {
    const fixed = run.order.slice(0, k), ec = {};
    fixed.forEach(v => { if (v !== s && run.p[v]) ec[eIdx(g, run.p[v], v)] = { c: 'c2' }; });
    let txt;
    if (k === 0) txt = T2('tg.dij_start', { s });
    else {
      const row = run.rows[k - 1], up = row.upd.map(([v, o, nw]) => `${v}: ${fmtD(o)} → ${nw}`).join(', ');
      txt = (row.from ? T2('tg.dij_from', { v: row.from, up: up || T2('tg.dij_none') }) + ' ' : '') + T2('tg.dij_fix', { v: row.fix, d: fmtD(row.labels[row.fix].d) });
      if (k === n && target) {
        const p = dijPath(run, s, target);
        txt += '<br>' + T2('tg.dij_done', { back: p.slice().reverse().join(' ← '), s, t: target, path: p.join(sep), d: run.d[target] });
        p.slice(1).forEach((v, i) => { ec[eIdx(g, p[i], v)] = { c: 'c1' }; });
      }
    }
    const ev = k > 0 && run.rows[k - 1].tries.length ? `<div class="evl box">${run.rows[k - 1].tries.map(evalLine).join('<br>')}</div>` : '';
    return { svg: G(wspec(g, { hl: fixed, ec })), txt, extra: ev + `<div class="scroll">${dijTable(run, cols, k)}</div>` };
  });
}
function parseCell(s) {
  s = (s || '').trim();
  if (s === '' || /^(∞|inf|oo|-|x)$/i.test(s)) return { d: INF, p: null };
  const m = s.match(/^([A-Za-z])?\s*[,:;\/]?\s*(\d+)$/);
  return m ? { d: +m[2], p: m[1] ? m[1].toUpperCase() : null } : null;
}
function fxCtl(fx) {
  return fx.exam ? '' : `<div class="ctl"><button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button></div>`;
}
function genDij(root, fx) {
  let g, s, run, cols, target, A;
  root.innerHTML = (fx ? '' : ctlHTML([6, 7, 8, 9, 10, 11, 12], 12, T2('tg.s011'), '', `<label><input type="checkbox" class="dir"> ${T2('tg.s012')}</label>`)) +
    `<p class="tq"></p><div class="gfig wide"></div>
   <div class="scroll"><table class="dt"></table></div>
   <div class="ctl pq"></div>${fx ? fxCtl(fx) : ''}<div class="fb" hidden></div><div class="sl"></div>`;
  const $ = q => root.querySelector(q);
  function make() {
    let n;
    if (fx) { g = fx.g; s = fx.s; target = fx.t; n = Object.keys(g.nodes).length; }
    else {
      n = +$('.n').value;
      g = randGraph(n, { extra: Math.ceil(n / 2) + 2, wmin: 1, wmax: 12 });
      s = Object.keys(g.nodes).sort()[rnd(0, n - 1)];
      if ($('.dir').checked) g = orientFrom(g, s);
    }
    const V = Object.keys(g.nodes).sort();
    A = mkAdj(g); run = dijRun(g, s); cols = [s, ...V.filter(v => v !== s)];
    if (!fx) {
      const reach = cols.slice(1).filter(v => run.d[v] < INF).sort((a, b) => run.d[b] - run.d[a]);
      target = reach[rnd(0, Math.max(0, Math.min(2, reach.length - 1)))];
    }
    $('.tq').innerHTML = T2('tg.s013', { p0: s, p1: target, p2: g.directed ? ' ' + T2('tg.in_directed') : '', p3: n });
    $('.gfig').innerHTML = G(wspec(g, { hl: [s] }));
    if (fx && fx.nofig) { $('.gfig').remove(); $('.tq').remove(); }
    let h = '<thead><tr><th>#</th>' + cols.map(v => `<th>${v}</th>`).join('') + `<th>${T2('tg.s014')}</th></tr></thead><tbody>`;
    for (let r = 0; r < n; r++) {
      h += `<tr><td class="rn">${r + 1}</td>` + cols.map(v => r === 0 ? `<td class="given" data-v="${v}">${v === s ? '0' : '∞'}</td>` : `<td data-v="${v}"><input class="ci" data-v="${v}" autocomplete="off" spellcheck="false" aria-label="${v}"></td>`).join('') +
        `<td><select class="fs" aria-label="fix"><option value="">?</option>${cols.map(v => `<option>${v}</option>`).join('')}</select></td></tr>`;
    }
    $('.dt').innerHTML = h + '</tbody>';
    $('.pq').innerHTML = `<label>${T2('tg.s015')} ${s} → ${target}: <input class="tx pth" placeholder="${s}-…-${target}" autocomplete="off"></label><label>${T2('tg.s016')}: <input class="ci len" autocomplete="off"></label>`;
    $('.fb').hidden = true; $('.sl').innerHTML = ''; sync();
    if (fx && fx.nopath) $('.pq').remove();
  }
  function sync() {
    const trs = [...root.querySelectorAll('.dt tbody tr')], chosen = trs.map(tr => tr.querySelector('.fs').value);
    trs.forEach((tr, r) => {
      const before = chosen.slice(0, r);
      tr.querySelectorAll('td[data-v]').forEach(td => {
        const v = td.dataset.v, inp = td.querySelector('input');
        td.classList.toggle('fx', before.includes(v));
        td.classList.toggle('fxn', chosen[r] === v && !before.includes(v));
        if (inp) inp.disabled = before.includes(v);
      });
    });
  }
  const w = (u, v) => { const e = A[u].find(x => x[0] === v); return e ? e[1] : undefined; };
  function check() {
    clearMarks(root);
    const trs = [...root.querySelectorAll('.dt tbody tr')], d = {}, p = {}, fixed = [], errs = [];
    let cellErr = 0, selErr = 0;
    cols.forEach(v => d[v] = INF); d[s] = 0;
    trs.forEach((tr, r) => {
      if (r > 0) {
        const u = fixed[r - 1];
        A[u].forEach(([v, ww]) => { if (!fixed.includes(v) && d[u] + ww < d[v]) { d[v] = d[u] + ww; p[v] = u; } });
        tr.querySelectorAll('input.ci').forEach(inp => {
          const v = inp.dataset.v, td = inp.parentNode;
          if (fixed.includes(v)) return;
          if (inp.disabled) { td.classList.add('bad-c'); cellErr++; return; }
          const val = parseCell(inp.value);
          let ok = !!val && val.d === d[v];
          if (ok && val.p) ok = d[v] !== INF && fixed.some(u => u.toUpperCase() === val.p && w(u, v) !== undefined && d[u] + w(u, v) === d[v]);
          td.classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) cellErr++;
        });
      }
      const sel = tr.querySelector('.fs'), un = cols.filter(v => !fixed.includes(v)), m = Math.min(...un.map(v => d[v])), cand = un.filter(v => d[v] === m);
      if (cand.includes(sel.value)) { sel.classList.add('ok-c'); fixed.push(sel.value); } else { sel.classList.add('bad-c'); selErr++; fixed.push(cand.sort()[0]); }
    });
    if (cellErr) errs.push(T2('tg.s017', { p0: cellErr }));
    if (selErr) errs.push(T2('tg.s018', { p0: selErr }));
    if (!$('.pth')) { fbShow($('.fb'), !errs.length, errs); return; }
    const pi = $('.pth'), li = $('.len'), letters = (pi.value.toUpperCase().match(/[A-Z]/g) || []);
    let okP = letters[0] === s && letters[letters.length - 1] === target && letters.length > 1, sum = 0;
    for (let i = 1; okP && i < letters.length; i++) { const x = w(letters[i - 1], letters[i]); if (x === undefined) okP = false; else sum += x; }
    okP = okP && sum === run.d[target];
    pi.classList.add(okP ? 'ok-c' : 'bad-c'); if (!okP) errs.push(T2('tg.s019', { p0: s, p1: target }));
    const okL = num(li.value) === run.d[target]; li.classList.add(okL ? 'ok-c' : 'bad-c'); if (!okL) errs.push(T2('tg.s020'));
    fbShow($('.fb'), !errs.length, errs);
  }
  function solve() {
    const trs = [...root.querySelectorAll('.dt tbody tr')];
    trs.forEach((tr, r) => { tr.querySelector('.fs').value = run.rows[r].fix; });
    sync();
    trs.forEach((tr, r) => tr.querySelectorAll('input.ci').forEach(inp => { const L = run.rows[r].labels[inp.dataset.v]; inp.value = L ? (L.d === INF ? '∞' : (L.p || '') + L.d) : ''; }));
    const P = dijPath(run, s, target);
    if ($('.pth')) { $('.pth').value = P.join('-'); $('.len').value = run.d[target]; }
    check();
    const ec = {}; P.slice(1).forEach((v, i) => ec[eIdx(g, P[i], v)] = { c: 'c1' });
    if ($('.gfig')) $('.gfig').innerHTML = G(wspec(g, { hl: [s, target], ec }));
    const sep = g.directed ? '→' : '–', ws = P.slice(1).map((v, i) => w(P[i], v)).join(' + ');
    $('.sl').innerHTML = `<details open><summary>${T2('tg.s021')}</summary>${evalBlock(run, run.rows.length)}
      <p>${T2('tg.s022', { p0: P.slice().reverse().join(' ← '), p1: s, p2: target, p3: P.join(sep), p4: ws, p5: run.d[target] })}</p></details>`;
  }
  root.addEventListener('change', e => { if (e.target.matches('.fs')) sync(); if (e.target.matches('.n,.dir')) make(); });
  root.addEventListener('click', e => { if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve(); });
  make();
}

/* ---------- Minimum spanning tree: Kruskal / Prim / Borůvka ---------- */
const eName = (g, i) => { const [a, b] = g.edges[i]; return /\d/.test(a + b) || a.length > 1 ? `${a}–${b}` : a + b; };
function mstRun(g, alg, root) {
  const V = Object.keys(g.nodes).sort(), n = V.length, steps = [], tree = [], log = [];
  const ew = i => g.edges[i][2], byW = (a, b) => ew(a) - ew(b) || a - b;
  const par = {}; V.forEach(v => par[v] = v); const f = x => par[x] === x ? x : (par[x] = f(par[x]));
  const treeEc = () => { const ec = {}; tree.forEach(i => ec[i] = { c: 'c3' }); return ec; };
  if (alg === 'kruskal') {
    const rej = [];
    for (const i of g.edges.map((e, i) => i).sort(byW)) {
      if (tree.length === n - 1) break;
      const [a, b, w] = g.edges[i], ok = f(a) !== f(b);
      if (ok) { par[f(a)] = f(b); tree.push(i); } else rej.push(i);
      const ec = treeEc(); rej.forEach(j => ec[j] = { c: 'bad' });
      const tot = tree.reduce((s, j) => s + ew(j), 0);
      const txt = T2(ok ? 'tg.kr_add' : 'tg.kr_skip', { e: a + b, w, tot });
      steps.push({ ec, txt }); log.push(`${a}${b} (${w}) ${ok ? '✓' : '✗ ' + T2('tg.s023')}`);
    }
  } else if (alg === 'prim') {
    const T = [root];
    while (T.length < n) {
      const S = g.edges.map((e, i) => i).filter(i => T.includes(g.edges[i][0]) !== T.includes(g.edges[i][1])).sort(byW);
      if (!S.length) break;
      const pick = S[0], v = T.includes(g.edges[pick][0]) ? g.edges[pick][1] : g.edges[pick][0];
      const ec = treeEc(); S.forEach(i => ec[i] = { c: 'c4' }); ec[pick] = { c: 'c1' };
      const Ss = S.map(i => `${eName(g, i)}(${ew(i)})`).join(', ');
      steps.push({ ec, txt: `T = {${T.join(', ')}}<br>S = {${Ss}}<br>→ ` + T2('tg.prim_pick', { e: eName(g, pick), w: ew(pick), v }) });
      log.push(`T = {${T.join(', ')}} · S = {${Ss}} → <b>${eName(g, pick)} (${ew(pick)})</b>`);
      tree.push(pick); T.push(v);
    }
    log.push(`T = {${T.join(', ')}} = V(G)`);
  } else {
    let round = 0;
    while (tree.length < n - 1) {
      round++;
      const comps = {}; V.forEach(v => (comps[f(v)] = comps[f(v)] || []).push(v));
      const pick = new Map();
      Object.entries(comps).forEach(([r, vs]) => {
        const out = g.edges.map((e, i) => i).filter(i => (f(g.edges[i][0]) === r) !== (f(g.edges[i][1]) === r)).sort(byW);
        if (out.length) pick.set(r, out[0]);
      });
      const lines = [...pick.entries()].map(([r, i]) => `{${comps[r].join(',')}} → ${eName(g, i)} (${ew(i)})`);
      const added = [];
      [...new Set(pick.values())].forEach(i => { const [a, b] = g.edges[i]; if (f(a) !== f(b)) { par[f(a)] = f(b); tree.push(i); added.push(i); } });
      const ec = treeEc(); added.forEach(i => ec[i] = { c: 'c1' });
      steps.push({ ec, txt: T2('tg.bor_round', { r: round }) + '<br>' + lines.join('<br>') });
      log.push(`${T2('tg.round', { r: round })}: ${lines.join('; ')}`);
      if (!added.length) break;
    }
  }
  const total = tree.reduce((s, i) => s + ew(i), 0);
  steps.push({ ec: treeEc(), txt: T2('tg.mst_done', { m: tree.length, sum: tree.map(ew).join(' + '), total }) });
  log.push(`<b>${T2('tg.s024')} = ${tree.map(ew).join(' + ')} = ${total}</b>`);
  return { steps, tree, total, log };
}
const MSTA = { kruskal: T2('tg.s025'), prim: T2('tg.s026'), boruvka: T2('tg.s027') };
function mstDemo(el, g, { algs = ['kruskal', 'prim', 'boruvka'], root } = {}) {
  el.innerHTML = `<div class="ctl"><label>${T2('tg.s028')}: <select class="alg">${algs.map(a => `<option value="${a}">${MSTA[a]}</option>`).join('')}</select></label>
   <label class="rw">${T2('tg.s029')}: <select class="rt">${Object.keys(g.nodes).sort().map(v => `<option ${v === root ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div><div class="stp player"></div>`;
  const go = () => {
    const alg = el.querySelector('.alg').value; el.querySelector('.rw').style.display = alg === 'prim' ? '' : 'none';
    const r = mstRun(g, alg, el.querySelector('.rt').value);
    stepper(el.querySelector('.stp'), r.steps.length, k => k === 0
      ? { svg: G(wspec(g, { hl: alg === 'prim' ? [el.querySelector('.rt').value] : [] })), txt: T2('tg.intro_' + alg) }
      : Object.assign({ svg: G(wspec(g, { ec: r.steps[k - 1].ec })) }, r.steps[k - 1]));
  };
  el.addEventListener('change', go); go();
}
function matrixHTML(g, sel) {
  const V = Object.keys(g.nodes).sort();
  return '<table class="mx"><tr><th></th>' + V.map(v => `<th>${v}</th>`).join('') + '</tr>' + V.map(a => `<tr><th>${a}</th>` + V.map(b => {
    if (a === b) return '<td class="dg0">·</td>';
    const i = eIdx(g, a, b); return i < 0 ? '<td class="no">–</td>' : `<td class="mc${sel && sel.has(i) ? ' sel' : ''}" data-e="${i}">${g.edges[i][2]}</td>`;
  }).join('') + '</tr>').join('') + '</table>';
}
function genKr(root, fx) {
  let g, sel = new Set(), seq = [], solved = false, rt;
  root.innerHTML = fx ? `<div class="ctl" hidden><select class="alg"><option value="${fx.alg || 'kruskal'}"></option></select><select class="view"><option value="g"></option></select></div><p class="tq"></p><div class="gfig wide"></div><div class="mxw"></div><div class="stat"></div>${fxCtl(fx)}<div class="fb" hidden></div><ol class="log"></ol>` : ctlHTML([6, 7, 8, 9, 10, 11, 12], 9, T2('tg.s011'), '', `<label>${T2('tg.s028')}: <select class="alg"><option value="kruskal">${MSTA.kruskal}</option><option value="prim">${MSTA.prim}</option><option value="boruvka">${MSTA.boruvka}</option></select></label>
    <label>${T2('tg.s030')}: <select class="view"><option value="g">${T2('tg.s031')}</option><option value="t">${T2('tg.s032')}</option></select></label>
    <button type="button" class="btn undo">↶ ${T2('tg.s033')}</button>`) +
    `<p class="tq"></p><div class="gfig wide"></div><div class="scroll mxw"></div><div class="stat"></div><div class="fb" hidden></div><ol class="log"></ol>`;
  const $ = q => root.querySelector(q), n = () => Object.keys(g.nodes).length;
  function draw() {
    const tab = $('.view').value === 't', ec = {}; sel.forEach(i => ec[i] = { c: 'c3' });
    $('.gfig').style.display = tab && !solved ? 'none' : '';
    $('.gfig').innerHTML = G(wspec(g, { ec, click: !solved && !tab, hl: $('.alg').value === 'prim' ? [rt] : [] }));
    $('.mxw').innerHTML = tab ? matrixHTML(g, sel) : '';
    let w = 0; sel.forEach(i => w += g.edges[i][2]);
    const order = seq.length ? '<br>' + T2('tg.s034') + ': ' + seq.map((i, k) => `${k + 1}. ${eName(g, i)} (${g.edges[i][2]})`).join(' → ') : '';
    $('.stat').innerHTML = T2('tg.s035', { p0: sel.size, p1: n() - 1, p2: w }) + order;
  }
  function task() {
    const a = $('.alg').value, tab = $('.view').value === 't';
    $('.tq').innerHTML = T2('tg.s036', { p0: T2('tg.by_' + a, { rt }), p1: T2(tab ? 'tg.click_cells' : 'tg.click_edges') });
  }
  function make() { if (fx) { g = fx.g; rt = fx.root || Object.keys(g.nodes).sort()[0]; } else { g = randGraph(+$('.n').value, { extra: rnd(4, 7), wmin: 1, wmax: 12 }); rt = Object.keys(g.nodes)[rnd(0, n() - 1)]; } sel = new Set(); seq = []; solved = false; $('.fb').hidden = true; $('.log').innerHTML = ''; task(); draw(); }
  /* replay the clicked order and judge every step by the rules of the chosen algorithm (equal weights in any order) */
  function replay(alg) {
    const V = Object.keys(g.nodes), par = {}; V.forEach(v => par[v] = v);
    const f = x => par[x] === x ? x : (par[x] = f(par[x])), ew = i => g.edges[i][2], E = g.edges.map((_, i) => i);
    const nm = i => `${eName(g, i)} (${ew(i)})`, ex = l => l.slice(0, 3).map(nm).join(', ') + (l.length > 3 ? ', …' : '');
    const T = new Set([rt]), taken = new Set();
    let rc = null, left = null, round = 0, bad = -1;
    const minOut = c => { const o = E.filter(i => (rc[g.edges[i][0]] === c) !== (rc[g.edges[i][1]] === c)); const m = Math.min(...o.map(ew)); return o.filter(i => ew(i) === m); };
    const newRound = () => { round++; rc = {}; V.forEach(v => rc[v] = f(v)); left = new Set(Object.values(rc)); };
    const rows = seq.map((i, k) => {
      if (bad >= 0) return { i, st: '–' };
      const [a, b] = g.edges[i]; let why = '';
      if (f(a) === f(b)) why = T2('tg.s037');
      else if (alg === 'kruskal') {
        const c = E.filter(j => !taken.has(j) && f(g.edges[j][0]) !== f(g.edges[j][1])), m = Math.min(...c.map(ew));
        if (ew(i) > m) why = T2('tg.s038', { p0: m, p1: ex(c.filter(j => ew(j) === m)) });
      } else if (alg === 'prim') {
        const Tl = [...T].sort().join(', ');
        if (T.has(a) === T.has(b)) why = T2('tg.s039', { p0: Tl });
        else {
          const S = E.filter(j => T.has(g.edges[j][0]) !== T.has(g.edges[j][1])), m = Math.min(...S.map(ew));
          if (ew(i) > m) why = T2('tg.s040', { p0: Tl, p1: m, p2: ex(S.filter(j => ew(j) === m)) });
        }
      } else {
        if (!rc || !left.size) newRound();
        const own = [rc[a], rc[b]].filter(c => left.has(c) && minOut(c).includes(i));
        if (!own.length) {
          const want = [...left].flatMap(minOut).filter(j => f(g.edges[j][0]) !== f(g.edges[j][1]));
          why = T2('tg.s041', { p0: round, p1: eName(g, i), p2: ex([...new Set(want)]) });
        } else own.forEach(c => left.delete(c));
      }
      if (why) { bad = k; return { i, st: '✗', why }; }
      par[f(a)] = f(b); taken.add(i); T.add(a); T.add(b);
      if (alg === 'boruvka') [...left].forEach(c => { if (minOut(c).every(j => f(g.edges[j][0]) === f(g.edges[j][1]))) left.delete(c); });
      return { i, st: '✓', round };
    });
    return { rows, bad };
  }
  function check() {
    const alg = $('.alg').value, V = Object.keys(g.nodes), { rows, bad } = replay(alg), errs = [];
    const w = seq.reduce((s, i) => s + g.edges[i][2], 0), best = mstRun(g, 'kruskal').total;
    if (bad >= 0) errs.push(T2('tg.s042', { p0: bad + 1, p1: eName(g, seq[bad]), p2: MSTA[alg], p3: rows[bad].why }));
    else if (seq.length < V.length - 1) errs.push(T2('tg.s043', { p0: V.length - 1 }));
    const par = {}; V.forEach(v => par[v] = v); const f = x => par[x] === x ? x : (par[x] = f(par[x]));
    const tree = seq.every(i => { const [x, y] = g.edges[i]; if (f(x) === f(y)) return false; par[f(x)] = f(y); return true; });
    if (bad >= 0 && tree && seq.length === V.length - 1 && w === best)
      errs.push(T2('tg.s044', { p0: w, p1: MSTA[alg] }));
    fbShow($('.fb'), !errs.length, errs);
    if (!errs.length) $('.fb').innerHTML += ' ' + T2('tg.s045', { p0: MSTA[alg], p1: w });
    $('.log').innerHTML = `<li class="hd"><b>${T2('tg.s046')}</b></li>` + rows.map((r, k) =>
      `<li>${k + 1}. ${eName(g, r.i)} (${g.edges[r.i][2]})${alg === 'boruvka' && r.round ? ` · ${T2('tg.round', { r: r.round })}` : ''} <b>${r.st}</b>${r.why ? ' – ' + r.why : r.st === '–' ? ' ' + T2('tg.s047') : ''}</li>`).join('');
  }
  function solve() {
    const r = mstRun(g, $('.alg').value, rt);
    sel = new Set(r.tree); seq = r.tree.slice(); solved = true; draw();
    $('.log').innerHTML = r.log.map(x => `<li>${x}</li>`).join(''); $('.fb').hidden = true;
  }
  root.addEventListener('click', e => {
    const h = e.target.closest('.hit,.mc');
    if (h && !solved) { const i = +h.dataset.e; if (sel.has(i)) { sel.delete(i); seq = seq.filter(j => j !== i); } else { sel.add(i); seq.push(i); } draw(); return; }
    if (e.target.closest('.undo') && !solved && seq.length) { sel.delete(seq.pop()); draw(); $('.fb').hidden = true; return; }
    if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve();
  });
  root.addEventListener('change', e => { if (e.target.matches('.n')) make(); if (e.target.matches('.alg,.view')) { solved = false; sel = new Set(); seq = []; $('.log').innerHTML = ''; $('.fb').hidden = true; task(); draw(); } });
  make();
}

/* ---------- Hamiltonian cycle / path (TSP heuristics), undirected and directed ---------- */
const ALGN = {
  nn: [T2('tg.s048')],
  rnn: [T2('tg.s049')],
  cl: [T2('tg.s050')],
  ni: [T2('tg.s051')],
  bf: [T2('tg.s052')]
};
const ALGO = [['nn', T2('tg.s053')], ['rnn', T2('tg.s054')],
  ['cl', T2('tg.s055')], ['ni', T2('tg.s056')], ['bf', T2('tg.s057')]];
/* K_n on a large circle. Every weight sits on its own edge at the point that is farthest from the other
 * edges, the other weights and the vertices, so it is clear which edge it belongs to. Vertices alternate
 * slightly in radius, so that for even n the long diagonals do not all cross in the centre. */
const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy); t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
function kLayout(V, W) {
  const n = V.length, R = 150 + Math.max(0, n - 6) * 16, M = 30, S = 2 * (R + M), nodes = {};
  V.forEach((v, i) => { const a = (-90 + 360 * i / n) * Math.PI / 180, r = R * (n > 4 && i % 2 ? .9 : 1); nodes[v] = [S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a)]; });
  const pairs = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([V[i], V[j]]);
  const seg = pairs.map(([a, b]) => [nodes[a], nodes[b]]), T = []; for (let t = .14; t <= .861; t += .02) T.push(t);
  const cand = seg.map(([A, B], k) => T.map(t => {
    const p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    let de = Infinity; seg.forEach((s2, j) => { if (j !== k) de = Math.min(de, segDist(p, s2[0], s2[1])); });
    let dv = Infinity; V.forEach(v => { dv = Math.min(dv, Math.hypot(p[0] - nodes[v][0], p[1] - nodes[v][1]) - 17); });
    return { t, p, de, dv };
  }));
  // the most crowded edges choose first
  const room = k => Math.max(...cand[k].map(c => Math.min(c.de, c.dv)));
  const order = pairs.map((_, k) => k).sort((a, b) => room(a) - room(b)), placed = [], lt = [];
  order.forEach(k => {
    let best = null;
    cand[k].forEach(c => {
      let dl = Infinity; placed.forEach(q => { dl = Math.min(dl, Math.hypot(c.p[0] - q[0], c.p[1] - q[1])); });
      const sc = Math.min(c.de * 1.5, 30) + Math.min(dl, 40) * .8 + Math.min(c.dv, 30) * .5 - Math.abs(c.t - .5) * 6;
      if (!best || sc > best.sc) best = Object.assign({ sc }, c);
    });
    lt[k] = best.t; placed.push(best.p);
  });
  return { w: S, h: S, nodes, edges: pairs.map(([a, b]) => [a, b, W[a][b]]), lt, r: 17, fs: 15 };
}
function kgraph(V, W, directed) {
  if (!directed) return kLayout(V, W);
  const n = V.length, nodes = {}, R = n === 4 ? 100 : 112;
  V.forEach((v, i) => { const a = (-90 + 360 * i / n + (n === 4 ? -45 : 0)) * Math.PI / 180; nodes[v] = [150 + R * Math.cos(a), 140 + R * Math.sin(a)]; });
  const edges = [], lt = [], bend = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const side = j - i === 1 || (i === 0 && j === n - 1);
    if (directed) { edges.push([V[i], V[j], W[V[i]][V[j]]], [V[j], V[i], W[V[j]][V[i]]]); lt.push(side ? .5 : .36, side ? .5 : .36); bend.push(11, 11); }
    else { edges.push([V[i], V[j], W[V[i]][V[j]]]); lt.push(side ? .5 : .3); bend.push(0); }
  }
  return { w: 300, h: 280, nodes, edges, lt, bend, directed };
}
function randW(V, directed) {
  const pairs = []; for (let i = 0; i < V.length; i++) for (let j = 0; j < V.length; j++) if (i !== j && (directed || i < j)) pairs.push([V[i], V[j]]);
  const vals = shuffle([...Array(pairs.length + 10).keys()].map(x => x + 1)).slice(0, pairs.length), W = {};
  V.forEach(v => W[v] = {});
  pairs.forEach(([a, b], k) => { W[a][b] = vals[k]; if (!directed) W[b][a] = vals[k]; });
  return W;
}
function tspSolve(V, W, alg, start, directed) {
  const n = V.length, w = (a, b) => W[a][b], log = [], SEP = directed ? '→' : '–';
  const cw = c => c.reduce((s, v, i) => s + w(v, c[(i + 1) % n]), 0), pw = p => p.slice(1).reduce((s, v, i) => s + w(p[i], v), 0);
  const fmt = c => c.concat(c[0]).join(SEP), sumC = c => c.map((v, i) => w(v, c[(i + 1) % n])).join(' + ') + ' = ' + cw(c), sumP = p => p.slice(1).map((v, i) => w(p[i], v)).join(' + ') + ' = ' + pw(p);
  const rot = (c, s) => { const i = c.indexOf(s); return c.slice(i).concat(c.slice(0, i)); };
  const pathFromCycle = c => { let bi = 0; c.forEach((v, i) => { if (w(v, c[(i + 1) % n]) > w(c[bi], c[(bi + 1) % n])) bi = i; }); return rot(c, c[(bi + 1) % n]); };
  const out = (cyc, path, extra = {}) => Object.assign({ cyc, weight: cw(cyc), path, pweight: pw(path), log }, extra);
  const CYC = T2('tg.s058'), PATH = T2('tg.s059');
  if (alg === 'nn') {
    const r = [start];
    while (r.length < n) {
      const u = r[r.length - 1], v = V.filter(x => !r.includes(x)).reduce((a, b) => w(u, b) < w(u, a) ? b : a);
      log.push(T2('tg.s060', { p0: u, p1: SEP, p2: v, p3: w(u, v) }));
      r.push(v);
    }
    log.push(T2('tg.s061', { p0: r.join(SEP), p1: sumP(r) }));
    log.push(T2('tg.s062', { p0: r[n - 1], p1: SEP, p2: start, p3: w(r[n - 1], start), p4: fmt(r), p5: sumC(r) }));
    return out(r, r);
  }
  if (alg === 'rnn') {
    const all = V.map(s => tspSolve(V, W, 'nn', s, directed)), best = Math.min(...all.map(x => x.weight)), bestP = Math.min(...all.map(x => x.pweight));
    log.length = 0;
    all.forEach(x => log.push(`NN ${x.cyc[0]}: ${CYC} ${fmt(x.cyc)} = ${x.weight}${x.weight === best ? ' ✓' : ''} · ${PATH} ${x.path.join(SEP)} = ${x.pweight}${x.pweight === bestP ? ' ✓' : ''}`));
    const c = rot(all.find(x => x.weight === best).cyc, start), p = all.find(x => x.pweight === bestP).path;
    log.push(T2('tg.s063', { p0: best, p1: start, p2: fmt(c), p3: p.join(SEP), p4: bestP }));
    return out(c, p, { alts: all.filter(x => x.weight === best).map(x => x.cyc), palts: all.filter(x => x.pweight === bestP).map(x => x.path) });
  }
  if (alg === 'cl') {
    const E = []; V.forEach(a => V.forEach(b => { if (a !== b && (directed || a < b)) E.push([a, b, w(a, b)]); }));
    E.sort((x, y) => x[2] - y[2]);
    const deg = {}, din = {}, dout = {}, par = {}; V.forEach(v => { deg[v] = din[v] = dout[v] = 0; par[v] = v; });
    const f = x => par[x] === x ? x : (par[x] = f(par[x])), ch = [];
    for (const [a, b, x] of E) {
      if (ch.length === n) break;
      if (directed ? (dout[a] || din[b]) : (deg[a] === 2 || deg[b] === 2)) {
        log.push(`${a}${SEP}${b} (${x}) ✗ – ` + (directed
          ? (dout[a] ? T2('tg.s064', { p0: a }) : T2('tg.s065', { p0: b }))
          : T2('tg.s066')));
        continue;
      }
      if (f(a) === f(b) && ch.length < n - 1) { log.push(`${a}${SEP}${b} (${x}) ✗ – ` + T2('tg.s067')); continue; }
      ch.push([a, b]); deg[a]++; deg[b]++; dout[a]++; din[b]++; par[f(a)] = f(b);
      log.push(`${a}${SEP}${b} (${x}) ✓` + (ch.length === n - 1 ? ' ' + T2('tg.s068') : ch.length === n ? ' ' + T2('tg.s069') : ''));
    }
    const pe = ch.slice(0, n - 1), adj = {}; V.forEach(v => adj[v] = []);
    pe.forEach(([a, b]) => { adj[a].push(b); if (!directed) adj[b].push(a); });
    const st = directed ? V.find(v => !pe.some(([, b]) => b === v)) : V.filter(v => adj[v].length === 1).sort()[0];
    const p = [st]; while (p.length < n) p.push(adj[p[p.length - 1]].find(v => !p.includes(v)));
    const c = rot(p, directed ? p[0] : start);
    log.push(T2('tg.s070', { p0: p.join(SEP), p1: sumP(p), p2: fmt(c), p3: sumC(c) }));
    return out(c, p);
  }
  if (alg === 'ni') {
    let best = null;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!best || w(V[i], V[j]) < best[2]) best = [V[i], V[j], w(V[i], V[j])];
    const [u, v] = best; let t = [u, v];
    log.push(T2('tg.s071', { p0: u, p1: v, p2: best[2] }));
    const rest1 = V.filter(x => !t.includes(x)), x1 = rest1.reduce((a, b) => w(u, b) + w(v, b) < w(u, a) + w(v, a) ? b : a);
    log.push(rest1.map(x => { const s = `Δ${u}${v}${x}: ${w(u, x)} + ${w(v, x)} = ${w(u, x) + w(v, x)}`; return x === x1 ? `<b>${s}</b>` : s; }).join('; '));
    t = [u, v, x1];
    log.push(T2('tg.s072', { p0: fmt(t) }));
    while (t.length < n) {
      const opts = [];
      V.filter(x => !t.includes(x)).forEach(x => t.forEach((a, i) => { const b = t[(i + 1) % t.length]; opts.push({ x, i, a, b, inc: w(a, x) + w(x, b) - w(a, b) }); }));
      const o = opts.reduce((p, q) => q.inc < p.inc ? q : p);
      log.push(opts.map(q => { const s = `Δ${q.a}${q.x}${q.b}: ${w(q.a, q.x)} + ${w(q.x, q.b)} − ${w(q.a, q.b)} = ${q.inc}`; return q === o ? `<b>${s}</b>` : s; }).join('; '));
      t.splice(o.i + 1, 0, o.x);
      log.push(T2('tg.s073', { p0: o.x, p1: o.a, p2: o.b, p3: fmt(t) }));
    }
    const c = rot(t, start), p = pathFromCycle(c);
    log.push(T2('tg.s074', { p0: fmt(c), p1: sumC(c) }));
    log.push(T2('tg.s075', { p0: p.join('–'), p1: sumP(p) }));
    return out(c, p);
  }
  const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map(p => [x, ...p]));
  const s0 = V.includes(start) ? start : V[0], rest = V.filter(v => v !== s0);
  const cyc = perms(rest).filter(p => directed || p[0] < p[p.length - 1]).map(p => [s0, ...p]), best = Math.min(...cyc.map(cw));
  const paths = perms(V).filter(p => directed || p[0] < p[p.length - 1]), bestP = Math.min(...paths.map(pw));
  const cnt = directed ? `(${n}−1)!` : `(${n}−1)!/2`;
  log.push(T2('tg.s076', { p0: cnt, p1: cyc.length }));
  if (cyc.length <= 12) cyc.forEach(c => log.push(`${fmt(c)}: ${sumC(c)}${cw(c) === best ? ' ✓' : ''}`));
  const c = cyc.find(x => cw(x) === best), p = paths.find(x => pw(x) === bestP);
  log.push(T2('tg.s077', { p0: fmt(c), p1: best, p2: p.join(SEP), p3: bestP }));
  return out(c, p);
}
function genTsp(root, fixed) {
  let V, W, g, sol, directed = false;
  root.innerHTML = `<div class="ctl">${fixed ? '' : `<label>K<sub>n</sub>: <select class="n">${[4, 5, 6, 7, 8, 9, 10].map(k => `<option ${k === 5 ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
   <label><input type="checkbox" class="dir"> ${T2('tg.s078')}</label>`}
   <label><select class="alg">${ALGO.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
   <label class="stw">${T2('tg.s079')}: <select class="st"></select></label>
   ${fixed ? '' : `<button type="button" class="btn new">${T2('tg.s080')}</button>`}</div>
   <div class="gfig kfig"></div>
   ${fixed ? '' : `<p class="tq"></p>
   <div class="ctl"><label>${T2('tg.s081')}: <input class="tx rt" placeholder="A-B-C-…-A" autocomplete="off"></label><label>${T2('tg.s082')}: <input class="ci cwt" autocomplete="off"></label></div>
   <div class="ctl"><label>${T2('tg.s083')}: <input class="tx pt" placeholder="A-B-…" autocomplete="off"></label><label>${T2('tg.s082')}: <input class="ci pwt" autocomplete="off"></label>
   <button type="button" class="btn pri chk">${BTN.chk}</button><button type="button" class="btn sol">${BTN.sol}</button></div>`}
   <div class="fb" hidden></div><ol class="log"></ol>`;
  const $ = q => root.querySelector(q);
  const alg = () => $('.alg').value, st = () => ['nn', 'rnn', 'cl', 'ni'].includes(alg()) && $('.st').value ? $('.st').value : V[0];
  function draw(c) {
    const ec = {};
    if (c) c.forEach((v, i) => { ec[eIdx(g, v, c[(i + 1) % c.length])] = { c: 'c1' }; });
    $('.gfig').innerHTML = G(wspec(g, { ec, hl: c ? [c[0]] : [] }));
  }
  function setup() {
    if (fixed) { V = fixed.V; W = fixed.W; directed = false; }
    else { directed = $('.dir').checked; if (directed && +$('.n').value > 5) $('.n').value = '5'; V = LET.slice(0, +$('.n').value).split(''); W = randW(V, directed); }
    const off = o => (directed && o === 'ni') || (V.length > 8 && o === 'bf');   // brute force: at most 7!/2 cycles
    [...$('.alg').options].forEach(o => o.disabled = off(o.value));
    if (off(alg())) $('.alg').value = 'nn';
    g = kgraph(V, W, directed);
    $('.st').innerHTML = V.map(v => `<option>${v}</option>`).join('');
    $('.st').value = fixed ? V[0] : V[rnd(0, V.length - 1)];
    task();
  }
  function showSol() {
    sol = tspSolve(V, W, alg(), st(), directed);
    draw(sol.cyc);
    $('.log').innerHTML = sol.log.map(x => `<li>${x}</li>`).join('');
  }
  function task() {
    $('.stw').style.display = ['nn', 'rnn', 'cl', 'ni'].includes(alg()) ? '' : 'none';
    if (fixed) { showSol(); return; }
    sol = tspSolve(V, W, alg(), st(), directed);
    $('.log').innerHTML = ''; $('.fb').hidden = true; draw(null); ['.rt', '.cwt', '.pt', '.pwt'].forEach(q => $(q).value = ''); clearMarks(root);
    const name = ALGN[alg()][0], dg = directed ? T2('tg.s084') : '';
    $('.tq').innerHTML = T2('tg.s085', { p0: dg, p1: name, p2: alg() === 'nn' ? ' ' + T2('tg.from_marked', { v: st() }) : '' });
  }
  function check() {
    clearMarks(root);
    const n = V.length, parse = s => (s.toUpperCase().match(/[A-Z]/g) || []);
    const C = parse($('.rt').value); if (C.length > 1 && C[0] === C[C.length - 1]) C.pop();
    const P = parse($('.pt').value);
    const ok = L => L.length === n && new Set(L).size === n && L.every(v => V.includes(v));
    const key = (a, b) => directed ? a + '>' + b : [a, b].sort().join('');
    const ecS = c => c.map((v, i) => key(v, c[(i + 1) % c.length])).sort().join(','), epS = p => p.slice(1).map((v, i) => key(p[i], v)).sort().join(',');
    const cw = c => c.reduce((s, v, i) => s + W[v][c[(i + 1) % n]], 0), pw = p => p.slice(1).reduce((s, v, i) => s + W[p[i]][v], 0);
    let okC = false, okP = false;
    if (ok(C)) okC = alg() === 'bf' ? cw(C) === sol.weight : alg() === 'rnn' ? sol.alts.some(c => ecS(c) === ecS(C)) : ecS(C) === ecS(sol.cyc);
    if (ok(P)) okP = alg() === 'bf' ? pw(P) === sol.pweight : alg() === 'rnn' ? sol.palts.some(p => epS(p) === epS(P)) : epS(P) === epS(sol.path) && (alg() !== 'nn' || P[0] === sol.path[0] || (!directed && P[n - 1] === sol.path[0]));
    const okW = num($('.cwt').value) === sol.weight, okPW = num($('.pwt').value) === sol.pweight, errs = [];
    [[$('.rt'), okC], [$('.cwt'), okW], [$('.pt'), okP], [$('.pwt'), okPW]].forEach(([el, o]) => el.classList.add(o ? 'ok-c' : 'bad-c'));
    if (!ok(C)) errs.push(T2('tg.s086', { p0: n })); else if (!okC) errs.push(T2('tg.s087'));
    if (!okW) errs.push(T2('tg.s088'));
    if (!ok(P)) errs.push(T2('tg.s089', { p0: n })); else if (!okP) errs.push(T2('tg.s090'));
    if (!okPW) errs.push(T2('tg.s091'));
    fbShow($('.fb'), !errs.length, errs);
  }
  root.addEventListener('change', e => { if (e.target.matches('.n,.dir')) setup(); if (e.target.matches('.alg,.st')) task(); });
  root.addEventListener('click', e => {
    if (e.target.closest('.new')) setup(); if (e.target.closest('.chk')) check();
    if (e.target.closest('.sol')) { showSol(); $('.rt').value = sol.cyc.concat(sol.cyc[0]).join('-'); $('.cwt').value = sol.weight; $('.pt').value = sol.path.join('-'); $('.pwt').value = sol.pweight; check(); }
  });
  setup();
}

/* ---------- Critical path ---------- */
function cpSolve(T, P = 2) {
  const by = {}, succ = {}; T.forEach(t => { by[t.id] = t; succ[t.id] = []; });
  T.forEach(t => t.pre.forEach(p => succ[p].push(t.id)));
  const crit = {}, cf = id => crit[id] ?? (crit[id] = by[id].dur + Math.max(0, ...succ[id].map(cf)));
  T.forEach(t => cf(t.id));
  const total = Math.max(...T.map(t => crit[t.id]));
  let cur = T.filter(t => crit[t.id] === total).map(t => t.id).sort()[0];
  const path = [cur];
  for (;;) { const nx = succ[cur].filter(s => crit[s] === crit[cur] - by[cur].dur).sort()[0]; if (!nx) break; path.push(nx); cur = nx; }
  const sum = T.reduce((s, t) => s + t.dur, 0), sched = cpSched(T, crit, P), lb = Math.max(total, Math.ceil(sum / P));
  return { crit, total, path, sum, succ, sched, P, lb, optimal: sched.makespan === lb };
}
function cpSched(T, crit, P = 2) {
  const fin = {}, slots = [...Array(P)].map(() => []), busy = Array(P).fill(0), cur = Array(P).fill(null), started = new Set();
  const order = T.slice().sort((a, b) => crit[b.id] - crit[a.id] || a.id.localeCompare(b.id));
  let t = 0;
  while (started.size < T.length || t < Math.max(0, ...Object.values(fin))) {
    for (let q = 0; q < P; q++) if (busy[q] <= t) {
      const x = order.find(x => !started.has(x.id) && x.pre.every(p => fin[p] !== undefined && fin[p] <= t));
      if (x) { started.add(x.id); fin[x.id] = t + x.dur; busy[q] = t + x.dur; cur[q] = x.id; } else cur[q] = null;
    }
    for (let q = 0; q < P; q++) slots[q].push(busy[q] > t && cur[q] ? cur[q] : 'X');
    if (++t > 300) break;
  }
  return { slots, makespan: t, order: order.map(x => x.id) };
}
function cpDraw(T, sol, vert) {
  /* layered drawing: long edges get waypoints in the layers they skip, layer order minimises crossings */
  const by = {}; T.forEach(t => by[t.id] = t);
  const lvl = { _s: 0 }, lf = id => lvl[id] ?? (lvl[id] = 1 + Math.max(0, ...by[id].pre.map(lf)));
  T.forEach(t => lf(t.id));
  const L = Math.max(...T.map(t => lvl[t.id])); lvl._e = L + 1;
  const succ = {}; T.forEach(t => succ[t.id] = []); T.forEach(t => t.pre.forEach(p => succ[p].push(t.id)));
  const P = sol ? sol.path : [], onP = (a, b) => { const i = P.indexOf(a); return i >= 0 && P[i + 1] === b; };
  const edges = [];
  T.filter(t => !t.pre.length).forEach(t => edges.push(['_s', t.id, { dir: 1, c: P[0] === t.id ? 'c1' : '' }]));
  T.forEach(t => t.pre.slice().sort().forEach(p => edges.push([p, t.id, { dir: 1, c: onP(p, t.id) ? 'c1' : '' }])));
  T.filter(t => !succ[t.id].length).forEach(t => edges.push([t.id, '_e', { dir: 1, c: P[P.length - 1] === t.id ? 'c1' : '' }]));
  const layers = [...Array(L + 2)].map(() => []), up = {}, dn = {}, chain = [];
  const add = id => { layers[lvl[id]].push(id); up[id] = []; dn[id] = []; };
  add('_s'); T.map(t => t.id).sort().forEach(add); add('_e');
  edges.forEach(([a, b], ei) => {
    const ids = [a];
    for (let l = lvl[a] + 1; l < lvl[b]; l++) { const d = `~${ei}.${l}`; lvl[d] = l; add(d); ids.push(d); }
    ids.push(b); chain[ei] = ids;
    for (let i = 0; i + 1 < ids.length; i++) { dn[ids[i]].push(ids[i + 1]); up[ids[i + 1]].push(ids[i]); }
  });
  const cross = ord => { let c = 0; for (let l = 0; l + 1 < ord.length; l++) {
    const ix = {}; ord[l + 1].forEach((v, i) => ix[v] = i);
    const seg = []; ord[l].forEach((v, i) => dn[v].forEach(w => seg.push([i, ix[w]])));
    for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) if ((seg[i][0] - seg[j][0]) * (seg[i][1] - seg[j][1]) < 0) c++;
  } return c; };
  let ord = layers.map(x => x.slice()), best = ord.map(x => x.slice()), bc = cross(ord);
  const sweep = (l, nb, ref) => { const ix = {}; ord[ref].forEach((v, i) => ix[v] = i);
    const bc = ord[l].map((v, i) => [v, nb[v].length ? nb[v].reduce((s, w) => s + ix[w], 0) / nb[v].length : i]);
    ord[l] = bc.sort((a, b) => a[1] - b[1]).map(x => x[0]); };
  for (let it = 0; it < 12 && bc; it++) {
    if (it % 2 === 0) for (let l = 1; l < ord.length; l++) sweep(l, up, l - 1); else for (let l = ord.length - 2; l >= 0; l--) sweep(l, dn, l + 1);
    const c = cross(ord); if (c < bc) { bc = c; best = ord.map(x => x.slice()); }
  }
  ord = best;
  for (let imp = 1; imp && bc;) { imp = 0;   // swap neighbours while it removes crossings
    for (let l = 1; l < ord.length; l++) for (let i = 0; i + 1 < ord[l].length; i++) {
      [ord[l][i], ord[l][i + 1]] = [ord[l][i + 1], ord[l][i]]; const c = cross(ord);
      if (c < bc) { bc = c; imp = 1; } else [ord[l][i], ord[l][i + 1]] = [ord[l][i + 1], ord[l][i]];
    } }
  const gap = vert ? 92 : 64, cw = vert ? 78 : 92, dum = v => v[0] === '~', sz = v => dum(v) ? gap * (vert ? 0.4 : 0.8) : gap;
  const Y = {}, sep = (a, b) => (sz(a) + sz(b)) / 2;
  ord.forEach(l => { let y = 0; l.forEach((v, i) => { if (i) y += sep(l[i - 1], v); Y[v] = y - 0; }); const m = y / 2; l.forEach(v => Y[v] -= m); });
  const place = (l, tg) => {   // closest positions to targets keeping order and spacing (isotonic regression)
    const off = [0]; for (let i = 1; i < l.length; i++) off[i] = off[i - 1] + sep(l[i - 1], l[i]);
    const bl = []; l.forEach((v, i) => { bl.push({ s: tg[i] - off[i], n: 1 });
      while (bl.length > 1 && bl[bl.length - 2].s / bl[bl.length - 2].n > bl[bl.length - 1].s / bl[bl.length - 1].n) { const b = bl.pop(); bl[bl.length - 1].s += b.s; bl[bl.length - 1].n += b.n; } });
    let i = 0; bl.forEach(b => { for (let k = 0; k < b.n; k++, i++) Y[l[i]] = b.s / b.n + off[i]; });
  };
  for (let it = 0; it < 16; it++) {
    const seqL = it % 2 ? ord.map((_, k) => ord.length - 1 - k) : ord.map((_, k) => k);
    seqL.forEach(k => { const l = ord[k]; place(l, l.map(v => { const nb = up[v].concat(dn[v]); return nb.length ? nb.reduce((s, w) => s + Y[w], 0) / nb.length : Y[v]; })); });
  }
  const lo = Math.min(...Object.values(Y)), hi = Math.max(...Object.values(Y));
  const h = Math.max(150, hi - lo + 70), w = 70 + (L + 1) * cw, pos = {}, sh = (h - (hi - lo)) / 2 + 10 - lo;
  ord.forEach((l, k) => l.forEach(v => pos[v] = [35 + k * cw, Y[v] + sh]));
  pos._s[0] = 24;
  if (vert) Object.keys(pos).forEach(k => { const [x, y] = pos[k]; pos[k] = [y + 20, x]; });
  const nodes = {}; Object.keys(pos).forEach(k => { if (!dum(k)) nodes[k] = pos[k]; });
  edges.forEach((e, ei) => { const v = chain[ei].slice(1, -1).map(d => pos[d]); if (v.length) e[2].via = v; });
  const deg = {}, degOff = {};
  const off = vert ? (sol ? [44, 0] : [30, 0]) : [0, -26];
  T.forEach(t => { deg[t.id] = sol ? `${t.dur} · [${sol.crit[t.id]}]` : `(${t.dur})`; degOff[t.id] = off; });
  if (sol) { deg._s = `[${sol.total}]`; deg._e = '[0]'; degOff._s = off; degOff._e = off; }
  return G({ w: vert ? h + 80 : w + 10, h: vert ? w + 10 : h + 20, nodes, labels: { _s: '▶', _e: '■' }, r: 15, edges, deg, degOff, hl: P });
}
function gantt(s, T) {
  const ids = T.map(t => t.id);
  let h = '<table class="gantt"><tr><th></th>' + s.slots[0].map((_, i) => `<th>${i + 1}</th>`).join('') + '</tr>';
  s.slots.forEach((row, q) => { h += `<tr><th>P${q + 1}</th>` + row.map(x => x === 'X' ? '<td class="idle">×</td>' : `<td style="background:color-mix(in srgb,var(--tg-c${ids.indexOf(x) % 5 + 1}) 30%,transparent)">${x}</td>`).join('') + '</tr>'; });
  return h + '</table>';
}
const fr = x => Number.isInteger(x) ? x : x.toFixed(2).replace(/0$/, '');
function cpExplain(T, sol) {
  const pr = sol.sched.order.map(id => `${id}[${sol.crit[id]}]`).join(' &gt; '), avg = sol.sum / sol.P;
  return `<ol class="log"><li>${T2('tg.s092')}</li>
    <li>${T2('tg.s093')}: <b>Start → ${sol.path.join(' → ')} → End</b> = ${sol.path.map(id => T.find(t => t.id === id).dur).join(' + ')} = ${sol.total}</li>
    <li>${T2('tg.s094')}: t̄ = Σ ${T2('tg.s095')} / ${T2('tg.s096')} = ${sol.sum} / ${sol.P} = ${fr(avg)}; ${T2('tg.s097')} = max(${sol.total}, ⌈${fr(avg)}⌉) = <b>${sol.lb}</b></li>
    <li>${T2('tg.s098')}: ${pr}</li>
    <li>${T2('tg.s099')} (× = ${T2('tg.s100')}) ${T2('tg.s101')} <b>${sol.sched.makespan}</b>. ${sol.optimal ? T2('tg.s102') : T2('tg.s103', { p0: sol.lb })}</li></ol><div class="scroll">${gantt(sol.sched, T)}</div>`;
}
function cpExample(el, T, Ps) {
  el.innerHTML = `<div class="ctl"><label>${T2('tg.s104')}: <select class="p">${Ps.map(p => `<option>${p}</option>`).join('')}</select></label></div><div class="gfig cpfig"></div><div class="ex"></div>`;
  const go = () => { const sol = cpSolve(T, +el.querySelector('.p').value); el.querySelector('.cpfig').innerHTML = cpDraw(T, sol); el.querySelector('.ex').innerHTML = cpExplain(T, sol); };
  el.addEventListener('change', go); go();
}
function cpTable(T) {
  return `<table class="tbl"><tr><th>${T2('tg.s105')}</th><th>${T2('tg.s106')}</th><th>${T2('tg.s107')}</th></tr>` + T.map(t => `<tr><td><b>${t.id}</b></td><td>${t.dur}</td><td>${t.pre.join(', ') || '–'}</td></tr>`).join('') + `<tr><td>Σ</td><td>${T.reduce((s, t) => s + t.dur, 0)}</td><td></td></tr></table>`;
}
/* fill-in schedule table: rows P1..Pp, one cell per time unit (letter or X) */
function ganttFill(el, T, P, sol) {
  const len = sol.sched.makespan + 3;
  el.innerHTML = `<p class="hint">${T2('tg.s108')}</p>
    <div class="scroll"><table class="gantt gfi"><tr><th></th>${[...Array(len)].map((_, i) => `<th>${i + 1}</th>`).join('')}</tr>${[...Array(P)].map((_, q) => `<tr><th>P${q + 1}</th>${[...Array(len)].map((_, i) => `<td><input class="gc" data-q="${q}" data-t="${i}" maxlength="2" autocomplete="off" spellcheck="false"></td>`).join('')}</tr>`).join('')}</table></div>`;
  const cells = () => [...el.querySelectorAll('input.gc')];
  const want = (q, t) => { const x = sol.sched.slots[q][t]; return x === undefined ? '' : x === 'X' ? 'X' : x.toUpperCase(); };
  const norm = v => { v = (v || '').trim().toUpperCase(); return v === '×' || v === '-' ? 'X' : v; };
  return {
    check() { let bad = 0; cells().forEach(c => { const ok = norm(c.value) === want(+c.dataset.q, +c.dataset.t); c.classList.toggle('ok-c', ok); c.classList.toggle('bad-c', !ok); if (!ok) bad++; }); return bad; },
    fill() { cells().forEach(c => { const w = want(+c.dataset.q, +c.dataset.t); c.value = w === 'X' ? '×' : (T.find(t => t.id.toUpperCase() === w) || { id: w }).id; }); }
  };
}
function cpGen(n) {
  const names = shuffle('ABCDFGHJKLMNPRTUV'.split('')).slice(0, n), T = [];
  for (let i = 0; i < n; i++) {
    let pre = [];
    if (i >= 2) { const k = Math.random() < .2 ? 0 : rnd(1, Math.min(2, i)); pre = shuffle(T.map(t => t.id)).slice(0, k); }
    T.push({ id: names[i], dur: rnd(1, 7), pre: pre.sort() });
  }
  return T;
}
function genCp(root, fx) {
  let T, sol;
  root.innerHTML = fx ? (fx.gen ? `<div class="ctl"><button type="button" class="btn new">${T2('tg.s109')}</button>${fx.fig ? `<label><input type="checkbox" class="hide"> ${T2('tg.s110')}</label>` : ''}</div>` : '') +
   `<div class="cp-row"><div class="scroll"><table class="tbl cpt"></table></div>${fx.fig ? '<div class="gfig cpfig"></div>' : ''}</div>
   <div class="ctl"><label>${T2('tg.s111')}: <input class="ci tot" autocomplete="off"></label>
   <label>${T2('tg.s112')}: <input class="ci avg" autocomplete="off"></label></div>
   <div class="gfill"></div>${fxCtl(fx)}<div class="fb" hidden></div><div class="cps"></div>` : ctlHTML([5, 6, 7, 8, 9], 8, T2('tg.s113'), T2('tg.s109'), `<label>${T2('tg.s104')}: <select class="p"><option>2</option><option>3</option></select></label>
     <label><input type="checkbox" class="hide"> ${T2('tg.s114')}</label>`) +
    `<div class="gfig cpfig"></div>
   <div class="scroll"><table class="tbl cpt"></table></div>
   <div class="ctl"><label>${T2('tg.s111')}: <input class="ci tot" autocomplete="off"></label>
   <label>${T2('tg.s112')}: <input class="ci avg" autocomplete="off"></label>
   <label>${T2('tg.s115')}: <input class="ci mk" autocomplete="off"></label>
   <label>${T2('tg.s116')} <select class="opt"><option value="">?</option><option value="y">${T2('tg.s117')}</option><option value="n">${T2('tg.s118')}</option></select></label></div>
   <div class="fb" hidden></div><div class="cps"></div>`;
  const $ = q => root.querySelector(q), P = () => fx ? (fx.P || 2) : +$('.p').value;
  let gf = null;
  function make() {
    T = fx ? (fx.gen ? fx.gen() : fx.T) : cpGen(+$('.n').value); sol = cpSolve(T, P());
    if (fx) { gf = ganttFill($('.gfill'), T, P(), sol); if (fx.fig) { $('.cpfig').innerHTML = cpDraw(T, null, true); $('.cpfig').style.display = $('.hide')?.checked ? 'none' : ''; } }
    else { $('.cpfig').innerHTML = cpDraw(T, null); $('.cpfig').style.display = $('.hide')?.checked ? 'none' : ''; }
    $('.cpt').innerHTML = `<tr><th>${T2('tg.s105')}</th><th>${T2('tg.s106')}</th><th>${T2('tg.s107')}</th><th>${T2('tg.s119')}</th></tr>` +
      T.slice().sort((a, b) => a.id.localeCompare(b.id)).map(t => `<tr><td><b>${t.id}</b></td><td>${t.dur}</td><td>${t.pre.join(', ') || '–'}</td><td><input class="ci cr" data-id="${t.id}" autocomplete="off"></td></tr>`).join('');
    root.querySelectorAll('.ctl input.ci').forEach(i => i.value = ''); if ($('.opt')) $('.opt').value = '';
    $('.fb').hidden = true; $('.cps').innerHTML = ''; clearMarks(root);
  }
  function check() {
    clearMarks(root); sol = cpSolve(T, P());
    let bad = 0; const errs = [];
    root.querySelectorAll('.cr').forEach(i => { const ok = num(i.value) === sol.crit[i.dataset.id]; i.classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) bad++; });
    if (bad) errs.push(T2('tg.s120', { p0: bad }));
    const avg = sol.sum / sol.P, a = num($('.avg').value), okA = Math.abs(a - avg) < 0.06 || a === Math.ceil(avg);
    if (fx) {
      [['tot', num($('.tot').value) === sol.total, T2('tg.s121')], ['avg', okA, T2('tg.s122')]].forEach(([c, ok, msg]) => { $('.' + c).classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) errs.push(msg); });
      const bad2 = gf.check(); if (bad2) errs.push(T2('tg.s123', { p0: bad2 }));
      fbShow($('.fb'), !errs.length, errs); return;
    }
    [['tot', num($('.tot').value) === sol.total, T2('tg.s121')],
      ['avg', okA, T2('tg.s122')],
      ['mk', num($('.mk').value) === sol.sched.makespan, T2('tg.s124')],
      ['opt', $('.opt').value === (sol.optimal ? 'y' : 'n'), T2('tg.s125')]].forEach(([c, ok, msg]) => {
      $('.' + c).classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) errs.push(msg);
    });
    fbShow($('.fb'), !errs.length, errs);
  }
  function solve() {
    sol = cpSolve(T, P());
    root.querySelectorAll('.cr').forEach(i => i.value = sol.crit[i.dataset.id]);
    $('.tot').value = sol.total; $('.avg').value = fr(sol.sum / sol.P);
    if (fx) {
      gf.fill(); check();
      if (fx.fig) { $('.cpfig').style.display = ''; $('.cpfig').innerHTML = cpDraw(T, sol, true); $('.cps').innerHTML = cpExplain(T, sol); }
      else $('.cps').innerHTML = `<div class="gfig cpfig">${cpDraw(T, sol)}</div>` + cpExplain(T, sol);
      return;
    }
    $('.mk').value = sol.sched.makespan; $('.opt').value = sol.optimal ? 'y' : 'n';
    check();
    $('.cpfig').style.display = ''; $('.cpfig').innerHTML = cpDraw(T, sol);
    $('.cps').innerHTML = cpExplain(T, sol);
  }
  root.addEventListener('click', e => { if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve(); });
  if (fx && fx.fig) root.addEventListener('change', e => { if (e.target.matches('.hide')) $('.cpfig').style.display = $('.hide')?.checked ? 'none' : ''; });
  if (!fx) root.addEventListener('change', e => { if (e.target.matches('.n')) make(); if (e.target.matches('.hide')) $('.cpfig').style.display = $('.hide')?.checked ? 'none' : ''; if (e.target.matches('.p')) { $('.cps').innerHTML = ''; $('.fb').hidden = true; clearMarks(root); } });
  make();
}

/* ---------- Eulerization ---------- */
function apsp(g) {
  const V = Object.keys(g.nodes), A = mkAdj(g), D = {}, P = {};
  V.forEach(s => {
    const d = {}, p = {}, done = new Set(); V.forEach(v => d[v] = INF); d[s] = 0;
    while (done.size < V.length) {
      let u = null; V.forEach(v => { if (!done.has(v) && (u === null || d[v] < d[u])) u = v; });
      if (d[u] === INF) break; done.add(u);
      A[u].forEach(([v, w, i]) => { if (d[u] + w < d[v]) { d[v] = d[u] + w; p[v] = [u, i]; } });
    }
    D[s] = d; P[s] = p;
  });
  return { D, P };
}
function pathOf(P, s, t) { const es = [], vs = [t]; let v = t; while (v !== s) { const [u, i] = P[s][v]; es.unshift(i); vs.unshift(u); v = u; } return { es, vs }; }
function minMatch(list, D) {
  const memo = new Map();
  const f = rem => {
    if (!rem.length) return { c: 0, pairs: [] };
    const key = rem.join(); if (memo.has(key)) return memo.get(key);
    let best = null;
    for (let j = 1; j < rem.length; j++) {
      const r = f(rem.filter((x, k) => k !== 0 && k !== j)), c = D[rem[0]][rem[j]] + r.c;
      if (!best || c < best.c) best = { c, pairs: [[rem[0], rem[j]], ...r.pairs] };
    }
    memo.set(key, best); return best;
  };
  return f(list);
}
function eulerSolve(g) {
  const A = mkAdj(g), V = Object.keys(g.nodes).sort(), odd = V.filter(v => A[v].length % 2), { D, P } = apsp(g);
  const eu = minMatch(odd, D);
  let semi = { c: 0, pairs: [], ends: odd.length === 2 ? odd.slice() : [] };
  if (odd.length > 2) {
    semi = null;
    for (let i = 0; i < odd.length; i++) for (let j = i + 1; j < odd.length; j++) {
      const r = minMatch(odd.filter((_, k) => k !== i && k !== j), D);
      if (!semi || r.c < semi.c) semi = { ...r, ends: [odd[i], odd[j]] };
    }
  }
  return { odd, eu, semi, D, P };
}
function dupEdges(g, P, pairs, color) {
  const cnt = {}, out = [];
  pairs.forEach(([a, b]) => pathOf(P, a, b).es.forEach(i => { cnt[i] = (cnt[i] || 0) + 1; const [x, y] = g.edges[i]; out.push([x, y, { bend: 13 * cnt[i], c: color + ' dup' }]); }));
  return out;
}
function eulerCircuit(g, extraIdx, start) {
  const E = g.edges.map(([a, b], i) => [a, b, i]).concat(extraIdx.map(i => [g.edges[i][0], g.edges[i][1], i])), used = new Array(E.length).fill(false), adj = {};
  Object.keys(g.nodes).forEach(v => adj[v] = []);
  E.forEach(([a, b], k) => { adj[a].push([b, k]); adj[b].push([a, k]); });
  Object.values(adj).forEach(l => l.sort((x, y) => x[0].localeCompare(y[0])));
  const st = [start], out = [];
  while (st.length) { const v = st[st.length - 1], e = adj[v].find(([, k]) => !used[k]); if (e) { used[e[1]] = true; st.push(e[0]); } else out.push(st.pop()); }
  return out.reverse();
}
function pairTxt(g, P, D, [a, b]) { const p = pathOf(P, a, b); return `${a}–${b}: ${p.vs.join('–')} (${p.es.map(i => g.edges[i][2]).join(' + ')} = ${D[a][b]})`; }
function genEu(root) {
  let g, sol;
  root.innerHTML = ctlHTML([5, 6, 7, 8, 9, 10], 8, T2('tg.s011')) + `<div class="gfig wide"></div>
   <div class="ctl"><label>${T2('tg.s126')}: <input class="tx od" placeholder="B, D, …" autocomplete="off"></label>
   <label>${T2('tg.s127')}: <select class="ty"><option value="">?</option><option value="e">${T2('tg.s128')}</option><option value="s">${T2('tg.s129')}</option><option value="n">${T2('tg.s130')}</option></select></label></div>
   <div class="ctl"><label>${T2('tg.s131')}: <input class="ci eu" autocomplete="off"></label>
   <label>${T2('tg.s132')}: <input class="ci se" autocomplete="off"></label></div>
   <div class="fb" hidden></div><ol class="log"></ol>`;
  const $ = q => root.querySelector(q);
  const type = () => sol.odd.length === 0 ? 'e' : sol.odd.length === 2 ? 's' : 'n';
  function make() {
    g = randGraph(+$('.n').value, { extra: rnd(2, 6), wmin: 1, wmax: 9 }); sol = eulerSolve(g);
    $('.gfig').innerHTML = G(wspec(g));
    root.querySelectorAll('.ctl input').forEach(i => i.value = ''); $('.ty').value = '';
    $('.fb').hidden = true; $('.log').innerHTML = ''; clearMarks(root);
  }
  function check() {
    clearMarks(root);
    const errs = [], L = [...new Set(($('.od').value.toUpperCase().match(/[A-Z]/g) || []))].sort().join();
    [[$('.od'), L === sol.odd.join(), T2('tg.s133')],
      [$('.ty'), $('.ty').value === type(), T2('tg.s134')],
      [$('.eu'), num($('.eu').value) === sol.eu.c, T2('tg.s135')],
      [$('.se'), num($('.se').value) === sol.semi.c, T2('tg.s136')]]
      .forEach(([el, ok, msg]) => { el.classList.add(ok ? 'ok-c' : 'bad-c'); if (!ok) errs.push(msg); });
    fbShow($('.fb'), !errs.length, errs);
  }
  function solve() {
    $('.od').value = sol.odd.join(', ') || '–'; $('.ty').value = type(); $('.eu').value = sol.eu.c; $('.se').value = sol.semi.c;
    check();
    const A = mkAdj(g), deg = {}, degOff = {};
    Object.keys(g.nodes).forEach(v => { deg[v] = A[v].length; degOff[v] = [17, -17]; });
    $('.gfig').innerHTML = G(wspec(g, { hl: sol.odd, deg, degOff, extra: dupEdges(g, sol.P, sol.eu.pairs, 'c1') }));
    const degs = Object.keys(g.nodes).map(v => v + '=' + deg[v]).join(', ');
    const lg = [T2('tg.s137', { p0: degs })];
    if (!sol.odd.length) lg.push(T2('tg.s138'));
    else {
      const eup = sol.eu.pairs.map(p => pairTxt(g, sol.P, sol.D, p)).join('; ');
      lg.push(T2('tg.s139', { p0: eup, p1: sol.eu.c }));
      const sp = sol.semi.pairs.map(p => pairTxt(g, sol.P, sol.D, p)).join('; ');
      lg.push(sol.odd.length === 2 ? T2('tg.s140', { p0: sol.odd[0], p1: sol.odd[1] })
        : T2('tg.s141', { p0: sol.semi.ends.join(T2('tg.and')), p1: sp, p2: sol.semi.c }));
    }
    $('.log').innerHTML = lg.map(x => `<li>${x}</li>`).join('');
  }
  root.addEventListener('click', e => { if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve(); });
  root.addEventListener('change', e => { if (e.target.matches('.n')) make(); });
  make();
}

/* ---------- DFS / BFS ---------- */
function searchRun(adj, s) {
  const dfs = [], dlog = [], seen = new Set(), stackNow = [s];
  const go = (v, par) => {
    seen.add(v); dfs.push(v);
    const st = stackNow.join(', ');
    dlog.push(T2('tg.s142', { p0: v, p1: par ? ' ' + T2('tg.from_par', { v: par }) : '', p2: st }));
    for (const u of adj[v]) if (!seen.has(u)) { stackNow.push(u); go(u, v); stackNow.pop(); }
    dlog.push(T2('tg.s143', { p0: v }));
  };
  go(s, null);
  const bfs = [s], blog = [], q = [s], bs = new Set([s]);
  blog.push(T2('tg.s144', { p0: q.join(', ') }));
  while (q.length) {
    const v = q.shift(), add = adj[v].filter(u => !bs.has(u));
    add.forEach(u => { bs.add(u); q.push(u); bfs.push(u); });
    const a = add.length ? add.join(', ') : '—', qq = q.join(', ');
    blog.push(T2('tg.s145', { p0: v, p1: a, p2: qq }));
  }
  return { dfs, bfs, dlog, blog };
}
function genSearch(root) {
  let g, s, adj, r;
  root.innerHTML = ctlHTML([6, 7, 8, 9, 10, 11, 12], 9, T2('tg.s011')) + `<p class="tq"></p><div class="gfig wide"></div>
   <div class="ctl"><label>DFS (${T2('tg.s146')}): <input class="tx df" placeholder="A, B, …" autocomplete="off"></label></div>
   <div class="ctl"><label>BFS (${T2('tg.s147')}): <input class="tx bf" placeholder="A, B, …" autocomplete="off"></label></div>
   <div class="fb" hidden></div><div class="sl"></div>`;
  const $ = q => root.querySelector(q);
  function make() {
    g = randGraph(+$('.n').value, { extra: rnd(2, 5) }); const V = Object.keys(g.nodes); s = V[rnd(0, V.length - 1)];
    adj = {}; const A = mkAdj(g); V.forEach(v => adj[v] = A[v].map(x => x[0]).sort());
    r = searchRun(adj, s);
    $('.tq').innerHTML = T2('tg.s148', { p0: s });
    $('.gfig').innerHTML = G(wspec(g, { hl: [s], nolabel: 1 }));
    $('.df').value = $('.bf').value = ''; $('.fb').hidden = true; $('.sl').innerHTML = ''; clearMarks(root);
  }
  function check() {
    clearMarks(root); const errs = [], L = x => (x.toUpperCase().match(/[A-Z]/g) || []).join();
    const okD = L($('.df').value) === r.dfs.join(), okB = L($('.bf').value) === r.bfs.join();
    $('.df').classList.add(okD ? 'ok-c' : 'bad-c'); $('.bf').classList.add(okB ? 'ok-c' : 'bad-c');
    if (!okD) errs.push(T2('tg.s149')); if (!okB) errs.push(T2('tg.s150'));
    fbShow($('.fb'), !errs.length, errs);
  }
  function solve() {
    $('.df').value = r.dfs.join(', '); $('.bf').value = r.bfs.join(', '); check();
    $('.sl').innerHTML = `<div class="bi2"><div><b>DFS</b><ol class="log">${r.dlog.map(x => `<li>${x}</li>`).join('')}</ol></div><div><b>BFS</b><ol class="log">${r.blog.map(x => `<li>${x}</li>`).join('')}</ol></div></div>`;
  }
  root.addEventListener('click', e => { if (e.target.closest('.new')) make(); if (e.target.closest('.chk')) check(); if (e.target.closest('.sol')) solve(); });
  root.addEventListener('change', e => { if (e.target.matches('.n')) make(); });
  make();
}
function treeLayout(children, rootId, dx = 34, dy = 58) {
  const pos = {}; let x = 0;
  const place = (v, d) => { const ch = children[v] || []; if (!ch.length) { pos[v] = [20 + x * dx, 22 + d * dy]; x++; } else { ch.forEach(c => place(c, d + 1)); pos[v] = [(pos[ch[0]][0] + pos[ch[ch.length - 1]][0]) / 2, 22 + d * dy]; } };
  place(rootId, 0);
  const W = Math.max(...Object.values(pos).map(p => p[0])) + 22, H = Math.max(...Object.values(pos).map(p => p[1])) + 22;
  return { pos, W, H };
}

/* ---------- fixed examples from the notes and the sample exam ---------- */
const mkG = (pos, edgeStr, w, h, directed) => ({ w, h, nodes: pos, directed, edges: edgeStr.split(' ').map(t => [t[0], t[1], +t.slice(2)]) });
const gridPos = rows => { const P = {}; rows.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '.') P[v] = [35 + x * 90, 30 + y * 80]; })); return P; };
const DG = mkG(gridPos(['xbcd', 'hgfe', 'ijkm', 'qp.y']), 'xb5 bc4 cd6 xh2 bg1 cf7 de4 hg1 gf2 fe3 hi1 gj3 fk5 em1 ij10 jk5 km5 iq3 jp1 my3 qp2 py10', 340, 300);
const EG = mkG(gridPos(['abcd', 'hgfe', 'ijkm', 'qpon']), 'ab10 bc10 cd10 ah1 bg1 cf1 de1 hg2 gf2 fe4 hi1 gj1 fk1 em1 ij3 km3 iq6 jp5 ko5 mn6 qp7 po7 on7', 340, 300);
const XG = mkG({ x: [110, 30], a: [290, 30], b: [200, 95], c: [30, 160], d: [110, 160], e: [290, 160], f: [370, 160], g: [200, 225], h: [110, 290], y: [290, 290] },
  'xa2 xc6 xd10 xb4 ab7 ae4 af3 bd6 be9 cd7 ch8 de5 dg2 dh9 eg4 ef2 ey10 gh3 gy5 fy11 hy2', 400, 320);
const DRG = mkG({ x: [30, 30], a: [170, 30], b: [310, 30], g: [100, 95], h: [240, 95], f: [30, 160], c: [310, 160], j: [100, 225], i: [240, 225], e: [30, 290], d: [170, 290], y: [310, 290] },
  'xa2 ab10 xf5 ag2 ha7 hg7 gf4 gj4 jh10 hi6 hc2 cb1 ci3 yc2 fj2 ji5 jd15 id4 de4 ef10 dy5', 340, 320, true);
const LG = mkG({ a: [30, 60], b: [150, 60], c: [270, 60], f: [30, 170], g: [150, 170], d: [270, 170], e: [150, 260] }, 'ab10 bc2 ac7 af6 bf3 bg5 bd3 fg3 gd1 cd7 fe2 ed7', 300, 290);
LG.bend = LG.edges.map(([a, b]) => a + b === 'ac' ? -40 : 0); LG.lt = LG.edges.map(() => .5);
const PG = mkG(Object.fromEntries('abcde mnopf kjihg'.split(' ').flatMap((row, y) => [...row].map((v, x) => [v, [30 + x * 85, 30 + y * 90]]))),
  'ab1 bc1 cd3 de4 am5 bn6 co5 dp2 ef2 mn2 no1 op1 pf1 mk2 nj5 oi1 ph3 fg5 kj2 ji4 ih2 hg10', 400, 240);
const CITY = { V: ['Mesa', 'Natick', 'Quechee', 'Rutland', 'Tempe', 'Vinton'], M: [[0, 18, 35, 36, 20, 45], [18, 0, 50, 42, 40, 45], [35, 50, 0, 41, 25, 19], [36, 42, 41, 0, 37, 38], [20, 40, 25, 37, 0, 15], [45, 45, 19, 38, 15, 0]] };
const GRAPHS = { DG, EG, XG, DRG, LG, PG };

/* ---------- mount ---------- */
function init() {
  const put = (id, html) => { const e = $id(id); if (e) e.innerHTML = html; };
  document.querySelectorAll('.tgw [data-g]').forEach(el => { if (GR[el.dataset.g]) el.innerHTML = G(GR[el.dataset.g]); });
  // a plain weighted graph from GRAPHS: <div data-graph="XG"></div>
  document.querySelectorAll('.tgw [data-graph]').forEach(el => { const g = GRAPHS[el.dataset.graph]; if (g) el.innerHTML = G(wspec(g, { hl: (el.dataset.hl || '').split(',').filter(Boolean) })); });
  // step players: <div class="player" data-dij="XG h a"></div>, <div class="player" data-mst="XG x kruskal,prim,boruvka"></div>
  document.querySelectorAll('.tgw [data-dij]').forEach(el => { const [g, s, t] = el.dataset.dij.split(' '); dijDemo(el, GRAPHS[g], s, t); });
  document.querySelectorAll('.tgw [data-mst]').forEach(el => { const [g, r, a] = el.dataset.mst.split(' '); mstDemo(el, GRAPHS[g], { root: r, algs: (a || 'kruskal,prim,boruvka').split(',') }); });

  if ($id('euEx1')) {
    const es = eulerSolve(EG);
    put('euEx1', G(wspec(EG, { hl: es.odd, extra: dupEdges(EG, es.P, es.eu.pairs, 'c1') })));
    put('euEx2', G(wspec(EG, { hl: es.semi.ends, extra: dupEdges(EG, es.P, es.semi.pairs, 'c2') })));
  }
  if ($id('pgTxt')) {
    const ps = eulerSolve(PG), dupIdx = ps.eu.pairs.flatMap(([a, b]) => pathOf(ps.P, a, b).es), circ = eulerCircuit(PG, dupIdx, 'j');
    const total = PG.edges.reduce((s, e) => s + e[2], 0), pairs = ps.eu.pairs.map(p => pairTxt(PG, ps.P, ps.D, p)).join('; '), spairs = ps.semi.pairs.map(p => pairTxt(PG, ps.P, ps.D, p)).join('; ');
    put('pgFig0', G(wspec(PG, { hl: ['j'] })));
    put('pgFig1', G(wspec(PG, { hl: ps.odd, extra: dupEdges(PG, ps.P, ps.eu.pairs, 'c1') })));
    put('pgFig2', G(wspec(PG, { hl: ps.semi.ends, extra: dupEdges(PG, ps.P, ps.semi.pairs, 'c2') })));
    put('pgTxt', `<ol class="log"><li>${T2('tg.s151', { p0: ps.odd.join(', '), p1: ps.odd.length })}</li>
      <li>${T2('tg.s152')}: ${pairs} → <b>+${ps.eu.c}</b></li>
      <li>${T2('tg.s153', { p0: total, p1: ps.eu.c, p2: total + ps.eu.c })}</li>
      <li>${T2('tg.s154')}: <span class="m">${circ.join('–')}</span></li>
      <li>${T2('tg.s155', { p0: ps.semi.ends.join(T2('tg.and')) })}; ${spairs} → <b>+${ps.semi.c}</b></li></ol>`);
  }
  if ($id('hamC6')) {
    const hx = {}; 'ABCDEF'.split('').forEach((v, i) => { const a = (-90 + 60 * i) * Math.PI / 180; hx[v] = [80 + 60 * Math.cos(a), 75 + 60 * Math.sin(a)]; });
    put('hamC6', G({ w: 160, h: 150, nodes: hx, edges: [['A', 'B', { c: 'c1' }], ['B', 'C', { c: 'c1' }], ['C', 'D', { c: 'c1' }], ['D', 'E', { c: 'c1' }], ['E', 'F', { c: 'c1' }], ['F', 'A', { c: 'c1' }]] }));
  }
  if ($id('k4w')) {
    const K4 = { w: 200, h: 180, nodes: { A: [30, 30], B: [170, 30], C: [170, 150], D: [30, 150] }, edges: [['A', 'B', 6], ['B', 'C', 5], ['C', 'D', 3], ['D', 'A', 1], ['A', 'C', 2], ['B', 'D', 4]], lt: [.5, .5, .5, .5, .28, .28] };
    put('k4w', G(wspec(K4, { ec: { 3: { c: 'c1' }, 5: { c: 'c1' }, 1: { c: 'c1' }, 4: { c: 'c1' } } })));
  }
  if ($id('tspDemo')) {
    const V5 = 'ABCDE'.split(''), W5 = {}; V5.forEach(v => W5[v] = {});
    'AE4 AB1 EB5 AC20 AD16 EC9 BD9 BC13 ED15 DC17'.split(' ').forEach(t => { W5[t[0]][t[1]] = W5[t[1]][t[0]] = +t.slice(2); });
    genTsp($id('tspDemo'), { V: V5, W: W5 });
  }
  if ($id('cityMx')) {
    const V = CITY.V, ab = V.map(v => v[0]), g = { w: 330, h: 250, nodes: { M: [50, 40], N: [280, 40], Q: [290, 150], R: [165, 215], T: [40, 170], V: [170, 110] }, edges: [] };
    V.forEach((a, i) => V.forEach((b, j) => { if (i < j) g.edges.push([ab[i], ab[j], CITY.M[i][j]]); }));
    g.lt = g.edges.map(() => .5);
    const r = mstRun(g, 'kruskal'), cost = (r.total * 15000).toLocaleString(UK ? 'uk-UA' : 'sk-SK');
    put('cityMx', '<table class="mx"><tr><th></th>' + V.map(v => `<th>${v}</th>`).join('') + '</tr>' + V.map((a, i) => `<tr><th>${a}</th>` + V.map((b, j) => { const k = i === j ? -1 : eIdx(g, ab[i], ab[j]); return i === j ? '<td class="dg0">·</td>' : `<td class="${r.tree.includes(k) ? 'sel' : ''}">${CITY.M[i][j]}</td>`; }).join('') + '</tr>').join('') + '</table>');
    put('cityTxt', `<ol class="log">${r.log.map(x => `<li>${x}</li>`).join('')}<li>${T2('tg.s156', { p0: r.total, p1: cost })}</li></ol>`);
    put('cityFig', G(wspec(g, { ec: Object.fromEntries(r.tree.map(i => [i, { c: 'c3' }])) })));
  }
  const CT = [{ id: 'f', dur: 4, pre: [] }, { id: 'b', dur: 2, pre: [] }, { id: 'd', dur: 2, pre: [] }, { id: 'v', dur: 3, pre: ['d'] }, { id: 'c', dur: 6, pre: ['f'] }, { id: 's', dur: 3, pre: ['b', 'c'] }, { id: 't', dur: 2, pre: ['v', 'c'] }];
  if ($id('cpEx')) { const cs = cpSolve(CT, 2); put('cpEx', cpDraw(CT, cs)); put('cpGantt', gantt(cs.sched, CT)); }
  const GARDEN = [{ id: 'b', dur: 1, pre: [] }, { id: 'r', dur: 7, pre: [] }, { id: 'i', dur: 4, pre: [] }, { id: 'w', dur: 3, pre: ['b', 'r'] }, { id: 'p', dur: 7, pre: ['b', 'r'] }, { id: 'f', dur: 1, pre: ['w', 'p'] }, { id: 't', dur: 4, pre: ['i'] }, { id: 'm', dur: 6, pre: ['t'] }, { id: 'l', dur: 2, pre: ['w'] }];
  const EXG = [{ id: 'a', dur: 2, pre: [] }, { id: 'b', dur: 3, pre: [] }, { id: 'c', dur: 5, pre: [] }, { id: 'd', dur: 7, pre: ['a', 'b'] }, { id: 'e', dur: 2, pre: ['c'] }, { id: 'f', dur: 4, pre: ['d'] }, { id: 'g', dur: 3, pre: ['d', 'e'] }, { id: 'h', dur: 4, pre: ['f', 'e'] }];
  const EXT = [{ id: 'a', dur: 2, pre: [] }, { id: 'b', dur: 5, pre: [] }, { id: 'c', dur: 1, pre: ['a'] }, { id: 'd', dur: 2, pre: ['a', 'b'] }, { id: 'e', dur: 4, pre: ['b'] }, { id: 'f', dur: 6, pre: ['c', 'e'] }, { id: 'g', dur: 7, pre: ['d'] }, { id: 'h', dur: 6, pre: ['e'] }, { id: 'i', dur: 2, pre: ['f', 'g'] }];
  put('cpGardenT', cpTable(GARDEN)); put('cpExTT', cpTable(EXT));
  if ($id('cpGarden')) cpExample($id('cpGarden'), GARDEN, [2, 3]);
  if ($id('cpExG')) cpExample($id('cpExG'), EXG, [2, 3]);
  if ($id('cpExT')) cpExample($id('cpExT'), EXT, [2, 3]);
  if ($id('treeFig')) {
    const TR = { 3: [1, 4], 1: [0, 14, 16], 0: [2, 8], 2: [5], 8: [13, 19], 14: [15, 18], 4: [6, 7, 10], 6: [12, 17, 20], 7: [9], 9: [11, 21] };
    const { pos, W, H } = treeLayout(TR, 3), edges = [], nodes = {};
    Object.entries(pos).forEach(([k, p]) => nodes['n' + k] = p);
    Object.entries(TR).forEach(([p, cs]) => cs.forEach(c => edges.push(['n' + p, 'n' + c])));
    put('treeFig', G({ w: W, h: H, r: 13, fs: 11, nodes, labels: Object.fromEntries(Object.keys(pos).map(k => ['n' + k, k])), edges }));
    const adj = {}; Object.keys(pos).forEach(k => adj[k] = (TR[k] || []).map(String));
    const r = searchRun(adj, '3');
    put('treeTxt', `<details><summary>${T2('tg.s157')}</summary><div class="bi2"><div><b>DFS</b><ol class="log">${r.dlog.map(x => `<li>${x}</li>`).join('')}</ol></div><div><b>BFS</b><ol class="log">${r.blog.map(x => `<li>${x}</li>`).join('')}</ol></div></div></details>`);
  }
  [['genDij', genDij], ['genKr', genKr], ['genTsp', e => genTsp(e)], ['genCp', genCp], ['genEu', genEu], ['genSearch', genSearch]].forEach(([id, f]) => { const e = $id(id); if (e) f(e); });
}
window.TG = { init, genTsp, genEu, genSearch, searchRun, treeLayout, mkG: typeof mkG === 'function' ? mkG : null, dijRun, mstRun, tspSolve, cpSolve, eulerSolve, searchRun, GRAPHS,
  G, wspec, stepper, randGraph, mkAdj, eIdx, fbShow, clearMarks, L2, UK, num, rnd, shuffle, INF, BTN,
  dijDemo, dijPath, evalBlock, dijTable, genDij, mstDemo, genKr, kgraph, cpDraw, gantt, cpExplain, cpExample, cpTable, genCp, ganttFill, matrixHTML };
})();
