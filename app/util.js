import { CERO, D, ms, nombre } from './datos.js';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (x, d = 0) => (x == null || Number.isNaN(x) ? '–' : x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }));
export const eur = (x, d = 2) => (x == null ? '–' : num(x, d) + ' €');
export const dur = (m) => { if (m == null) return '–'; m = Math.round(m); return m < 60 ? `${m}min` : m % 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m / 60}h`; };
export const hora = (t) => new Date(ms(t)).toISOString().slice(11, 16);
const DS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ML = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const f = (x) => new Date(typeof x === 'number' ? ms(x) : Date.parse(x.slice(0, 10) + 'T00:00Z'));
export const dia = (x) => { const d = f(x); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
export const diaSem = (x) => DS[f(x).getUTCDay()];
export const diaLargo = (x) => { const d = f(x); return `${DL[d.getUTCDay()]} ${d.getUTCDate()} de ${ML[d.getUTCMonth()]}`; };
export const mesLargo = (x) => `${ML[+x.slice(5, 7) - 1]} ${x.slice(0, 4)}`;
export const cuando = (t) => `${dia(t)} ${hora(t)}`;
export const casa = (p) => `<span class="casa">${p}${nombre(p) ? `<small>${esc(nombre(p))}</small>` : ''}</span>`;
export const EST = { bien: 'Bien', aviso: 'Justo', mal: 'Poco', nadie: 'Nadie', '': '–' };
export const pastilla = (e, t) => `<span class="pastilla ${e}">${esc(t ?? EST[e] ?? e)}</span>`;

export function bajarCSV(nom, cab, filas) {
  const c = (x) => (typeof x === 'number' ? String(x).replace('.', ',') : /[;"\n]/.test(x ?? '') ? `"${x.replace(/"/g, '""')}"` : (x ?? ''));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [cab, ...filas].map((r) => r.map(c).join(';')).join('\r\n')], { type: 'text/csv' }));
  a.download = nom + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const isoT = (t) => new Date(CERO + t * 60000).toISOString().slice(0, 19).replace('T', ' ');

/** Tabla ordenable y con filas que se abren. cols: [{t, v(fila) → valor para ordenar, h(fila) → html, izq}] */
export function tabla(el, cols, filas, { orden = null, sube = false, abre = null, alto = null, clave = null } = {}) {
  let o = orden, s = sube; const abiertas = new Set();
  const id = (r, i) => (clave ? clave(r) : i);
  const pinta = () => {
    const F = o == null ? filas : [...filas].sort((a, b) => { const x = cols[o].v(a), y = cols[o].v(b); return x == null ? 1 : y == null ? -1 : (typeof x === 'string' ? x.localeCompare(y) : x - y) * (s ? 1 : -1); });
    el.innerHTML = `<div class="tablon"${alto ? ` style="max-height:${alto}px"` : ''}><table><thead><tr>${cols.map((c, i) => `<th${i === o ? ` aria-sort="${s ? 'ascending' : 'descending'}"` : ''} class="${c.izq ? 'izq' : ''}">${c.v ? `<button data-o="${i}">${c.t}${i === o ? (s ? ' ↑' : ' ↓') : ''}</button>` : c.t}</th>`).join('')}</tr></thead><tbody>${F.map((r, i) => `<tr data-i="${esc(id(r, i))}" class="${abre ? 'abre' : ''}"${abre ? ' tabindex="0"' : ''}>${cols.map((c) => `<td class="${c.izq ? 'izq' : ''} ${c.texto ? 'texto' : ''}">${c.h ? c.h(r) : esc(c.v(r))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (abre) for (const tr of el.querySelectorAll('tr.abre')) if (abiertas.has(tr.dataset.i)) desplegar(tr, F);
    el._f = F;
  };
  const desplegar = (tr, F) => { tr.classList.add('abierta'); const d = document.createElement('tr'); d.className = 'detalle'; d.innerHTML = `<td colspan="${cols.length}"></td>`; tr.after(d); abre(F.find((r, i) => String(id(r, i)) === tr.dataset.i), d.firstChild); };
  el.onclick = (e) => {
    const b = e.target.closest('[data-o]'); if (b) { const n = +b.dataset.o; n === o ? (s = !s) : ((o = n), (s = cols[n].izq || false)); return pinta(); }
    const tr = e.target.closest('tr.abre'); if (!tr || e.target.closest('a,button')) return;
    if (tr.classList.contains('abierta')) { tr.classList.remove('abierta'); tr.nextElementSibling.remove(); abiertas.delete(tr.dataset.i); } else { abiertas.add(tr.dataset.i); desplegar(tr, el._f); }
  };
  el.onkeydown = (e) => { if (e.key === 'Enter' && e.target.matches('tr.abre')) e.target.click(); };
  pinta();
}
export const D_ = D;
