// Línea de tiempo de un día: una fila por piso; la altura y el color de cada barra son el caudal.
import { BUENO, D, MALO, aDia, estadoQ, suma } from './datos.js';
import { casa, dur, esc, hora, num, tabla } from './util.js';

export const LEYENDA = `<div class="leyenda"><span><i style="background:var(--q-bien)"></i>${BUENO} l/h o más</span><span><i style="background:var(--q-aviso)"></i>${MALO} a ${BUENO}</span><span><i style="background:var(--q-mal)"></i>Menos de ${MALO}</span><span><i style="background:var(--aire)"></i>Encendido corto, hora aproximada</span></div>`;
const RELL = { bien: 'var(--q-bien)', aviso: 'var(--q-aviso)', mal: 'var(--q-mal)' };

export function linea(el, fecha) {
  const j = D.jornadas.find((x) => x.fecha === fecha), P = (j?.pisos || []).filter((p) => p.tramos.length), base = aDia(fecha) * 1440;
  if (!P.length) { el.innerHTML = '<p class="vacio">Ningún piso ha calentado este día en horario de emisión.</p>'; return; }
  const W = Math.max(640, el.clientWidth || 900), L = 104, R = 78, h = 34, a0 = Math.min(400, ...P.flatMap((p) => p.tramos.map((t) => t[0]))), b0 = Math.max(1092, ...P.flatMap((p) => p.tramos.map((t) => t[1])));
  const x = (m) => L + ((m - a0) / (b0 - a0)) * (W - L - R), H = P.length * h + 26, max = 450;
  let s = '';
  for (let k = Math.ceil(a0 / 60); k * 60 <= b0; k++) s += `<line x1="${x(k * 60)}" x2="${x(k * 60)}" y1="0" y2="${H - 22}" stroke="var(--linea)"/><text x="${x(k * 60)}" y="${H - 6}" text-anchor="middle">${k}h</text>`;
  P.forEach((p, i) => {
    const y = i * h, c = D.pisos[p.piso], pie = y + h - 5; let b = '';
    for (const [ini, fin, marca] of p.tramos) {
      if (marca & 4) { b += `<rect x="${x(ini)}" width="${Math.max(3, x(fin) - x(ini))}" y="${pie - 9}" height="9" rx="2" fill="var(--aire)"/>`; continue; }
      const X = []; for (let k = 0; k < c.t.length; k++) { const m = c.t[k] - base; if (m >= ini - 1 && m <= fin + 1 && c.q[k] > 0) X.push([m, c.q[k]]); }
      X.forEach(([m, q], k) => { const A = k ? (X[k - 1][0] + m) / 2 : ini, B = k < X.length - 1 ? (m + X[k + 1][0]) / 2 : fin, al = Math.max(4, Math.min(1, q / max) * (h - 8)); b += `<rect x="${x(A).toFixed(1)}" width="${Math.max(.8, x(B) - x(A) + .3).toFixed(1)}" y="${(pie - al).toFixed(1)}" height="${al.toFixed(1)}" fill="${RELL[estadoQ(q)]}"/>`; });
    }
    s += `<g class="fila" data-piso="${p.piso}" tabindex="0" role="button" aria-label="${p.piso}: ${p.tramos.length} encendidos"><rect class="suelo" x="0" y="${y}" width="${W}" height="${h}" fill="transparent"/><line x1="${L}" x2="${W - R}" y1="${pie}" y2="${pie}" stroke="var(--linea)"/><text class="et" x="0" y="${y + 22}">${p.piso}</text><text x="30" y="${y + 22}">${esc((D.base.quien[p.piso] || '').slice(0, 10))}</text>${b}<text x="${W - R + 10}" y="${y + 22}">${dur(suma(p.tramos.map((t) => t[1] - t[0])))}</text></g>`;
  });
  el.innerHTML = `<svg class="linea" viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Encendidos por piso">${s}</svg>`;
  const g = document.getElementById('globo'), svg = el.firstChild;
  svg.onpointermove = (e) => {
    const f = e.target.closest('.fila'); if (!f) return (g.hidden = true);
    const r = svg.getBoundingClientRect(), m = a0 + (((e.clientX - r.left) * W / r.width - L) / (W - L - R)) * (b0 - a0), p = P.find((q) => q.piso === f.dataset.piso), t = p.tramos.find((q) => m >= q[0] - 2 && m <= q[1] + 2), c = D.pisos[p.piso];
    let txt = `${p.piso}: `;
    if (!t) txt += m < a0 || m > b0 ? 'abrir su detalle' : `apagado a las ${hora(base + m)}`;
    else { let k = -1, d = 99; for (let i = 0; i < c.t.length; i++) { const z = Math.abs(c.t[i] - base - m); if (c.q[i] > 0 && z < d) { d = z; k = i; } } txt += `encendido de ${t[2] & 1 ? 'antes de ' : ''}${hora(base + t[0])} a ${t[2] & 2 ? 'después de ' : ''}${hora(base + t[1])}`; if (k >= 0 && d < 20) txt += `\n${num(c.q[k])} l/h a las ${hora(c.t[k])}\nEntra a ${num(c.i[k])} °C, sale a ${num(c.o[k])} °C, ${num(c.p[k] / 1000, 1)} kW`; }
    g.textContent = txt; g.hidden = false; g.style.left = Math.min(innerWidth - 330, e.clientX + 14) + 'px'; g.style.top = e.clientY + 16 + 'px';
  };
  svg.onpointerleave = () => (g.hidden = true);
  const ir = (e) => { const f = e.target.closest('.fila'); if (f && (e.type === 'click' || e.key === 'Enter')) { g.hidden = true; location.hash = '#/viviendas/' + f.dataset.piso; } };
  svg.onclick = ir; svg.onkeydown = ir;
}

/** Hora a hora: quién encendió, quién apagó y los datos de cada piso al abrir la fila. */
export function horas(el, fecha) {
  const j = D.jornadas.find((x) => x.fecha === fecha), H = {};
  for (const p of j?.pisos || []) {
    for (const h of p.horas) (H[h[0]] ??= { h: h[0], P: [], on: [], off: [] }).P.push({ p: p.piso, m: h[1], q: h[2], i: h[3], o: h[4], k: h[5] });
    for (const t of p.tramos) { const f = (m) => (H[Math.floor(m / 60)] ??= { h: Math.floor(m / 60), P: [], on: [], off: [] }), ap = t[2] & 4 ? '~' : ''; if (!(t[2] & 1)) f(t[0]).on.push([p.piso, ap + hora(t[0])]); if (!(t[2] & 2)) f(t[1]).off.push([p.piso, ap + hora(t[1])]); }
  }
  const F = Object.values(H).sort((a, b) => a.h - b.h);
  if (!F.length) { el.innerHTML = ''; return; }
  const q = (x) => { const m = suma(x.P.filter((y) => y.q).map((y) => y.m)); return m ? suma(x.P.map((y) => (y.q || 0) * y.m)) / m : null; };
  const lista = (a) => a.map(([p, t]) => `<b>${p}</b> ${t}`).join(' · ') || '–';
  tabla(el, [
    { t: 'Hora', v: (r) => r.h, h: (r) => `${r.h}:00–${r.h + 1}:00`, izq: true }, { t: 'Encendió', h: (r) => lista(r.on), izq: true, texto: true }, { t: 'Apagó', h: (r) => lista(r.off), izq: true, texto: true },
    { t: 'Pisos', v: (r) => r.P.length }, { t: 'Caudal medio', v: q, h: (r) => (q(r) ? `<span class="punto ${estadoQ(q(r))}"></span> ${num(q(r))} l/h` : '–') },
    { t: 'Entrada', v: (r) => Math.max(...r.P.map((x) => x.i || 0)), h: (r) => { const m = r.P.filter((x) => x.i); return m.length ? num(suma(m.map((x) => x.i)) / m.length) + ' °C' : '–'; } }, { t: 'kWh', v: (r) => suma(r.P.map((x) => x.k)), h: (r) => num(suma(r.P.map((x) => x.k)), 1) },
  ], F, { orden: 0, sube: true, clave: (r) => r.h, alto: 900, abre: (r, td) => tabla(td, [
    { t: 'Piso', v: (x) => x.p, h: (x) => casa(x.p), izq: true }, { t: 'Encendido', v: (x) => x.m, h: (x) => dur(x.m) }, { t: 'Caudal', v: (x) => x.q, h: (x) => (x.q ? `<span class="punto ${estadoQ(x.q)}"></span> ${num(x.q)} l/h` : '–') },
    { t: 'Entrada', v: (x) => x.i, h: (x) => num(x.i) + ' °C' }, { t: 'Salida', v: (x) => x.o, h: (x) => num(x.o) + ' °C' }, { t: 'Diferencia', v: (x) => x.i - x.o, h: (x) => (x.i ? num(x.i - x.o) + ' °C' : '–') }, { t: 'kWh', v: (x) => x.k, h: (x) => num(x.k, 1) }], r.P, { orden: 6 }) });
}

/** Botones de día con el color de cómo fue. */
export function selector(el, fecha, alElegir, n = 14) {
  const i = D.dias.indexOf(fecha), fin = Math.min(D.dias.length, Math.max(n, i + Math.ceil(n / 2))), L = D.dias.slice(Math.max(0, fin - n), fin), S = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  el.className = 'dias';
  el.innerHTML = L.map((f) => { const j = D.jornadas.find((x) => x.fecha === f), d = new Date(f + 'T00:00Z'); return `<button data-f="${f}" aria-pressed="${f === fecha}">${S[d.getUTCDay()]}<b>${d.getUTCDate()}</b><span class="punto ${j.estado}"></span></button>`; }).join('');
  el.onclick = (e) => { const b = e.target.closest('[data-f]'); if (b) alElegir(b.dataset.f); };
}
