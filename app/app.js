import { D, ahora, montar } from './datos.js';
import { abrir, indice, usar } from './cripto.js';
import { limpiar } from './graf.js';
import { cuando, esc } from './util.js';
import { diaADia, resumen, viviendas } from './vistas1.js';
import { caudal, gastos, temperaturas } from './vistas2.js';
import { datos, diagnostico, glosario, sala } from './vistas3.js';
import { ideal } from './vistas4.js';

const I = { resumen: 'M3 11 12 4l9 7v9H3zM9 20v-6h6v6', dia: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', viviendas: 'M5 21V3h14v18M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2', caudal: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z', temperaturas: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z', gasto: 'M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9', sala: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2', ideal: 'M12 3l2.6 5.6 6 .7-4.500 4.100 1.200 6L12 16.400 6.700 19.400l1.200-6L3.400 9.300l6-.7z', diagnostico: 'M4 12h4l2-6 4 12 2-6h4', datos: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14', glosario: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6' };
const V = { resumen: ['Resumen', resumen], dia: ['Día a día', diaADia], viviendas: ['Viviendas', viviendas], caudal: ['Caudal', caudal], temperaturas: ['Temperaturas', temperaturas], gasto: ['Gasto', gastos], sala: ['Sala de máquinas', sala], ideal: ['Cómo debería ser', ideal], diagnostico: ['Diagnóstico', diagnostico], datos: ['Datos', datos], glosario: ['Glosario', glosario] };
const $ = (i) => document.getElementById(i); let ind, ultimo = '', llave = '';
const DE_CLAVE = ['OperationError', 'DataError', 'InvalidCharacterError'];

/** El enlace es #/seccion/detalle~clave. La clave se conserva siempre en la dirección: así se puede copiar o guardar en favoritos. */
const guardado = { leer: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, poner: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin permiso para guardar */ } } };
/** [sección, clave]. Admite enlaces que otra app haya tocado: «~» cambiada por %7E o perdida, y signos pegados al final. */
function partir(h) {
  try { h = decodeURIComponent(h); } catch { /* se usa tal cual */ }
  const m = h.match(/^(.*?)~?([A-Za-z0-9_-]{43})[^A-Za-z0-9_-]*$/);
  return m ? [m[1], m[2]] : [h.split('~')[0], ''];
}
const conLlave = (h) => history.replaceState(null, '', `${partir(h)[0] || '#/resumen'}~${llave}`);
function ruta() { const [, a, b] = partir(location.hash)[0].split('/'); return [V[a] ? a : 'resumen', b || undefined]; }
function pintar(sube = true) {
  const [a, b] = ruta(), v = $('vista'); conLlave(location.hash); limpiar(); $('globo').hidden = true; v.onchange = null;
  document.querySelectorAll('nav a[href]').forEach((x) => (x.dataset.v === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  const cab = (t, s) => { document.title = `${t} · Panel de calefacción`; $('cabecera').innerHTML = `<div><h1>${esc(t)}</h1><p>${esc(s)}</p></div><div class="fresco">Última lectura<br><b>${cuando(D.ultima)}</b></div>`; };
  V[a][1](v, cab, b); if (sube) scrollTo(0, 0);
}
function menu() {
  $('menu').innerHTML = `<div class="marca"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1d4b5b"/><path d="M9 8v16M16 8v16M23 8v16" stroke="#ff8a5c" stroke-width="4" stroke-linecap="round"/></svg>Calefacción del edificio</div>${Object.entries(V).map(([k, x]) => `<a href="#/${k}" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k]}"/></svg>${x[0]}</a>`).join('')}<div class="pie"><button id="tema">Cambiar a claro u oscuro</button><button id="copiar">Copiar el enlace</button></div>`;
  $('tema').onclick = () => { const t = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'; document.documentElement.dataset.tema = t; guardado.poner('tema', t); pintar(false); };
  $('copiar').onclick = async (e) => { const b = e.target; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Enlace copiado'; } catch { b.textContent = 'Cópialo de la barra de direcciones'; } setTimeout(() => (b.textContent = 'Copiar el enlace'), 2500); };
}
async function cargar() {
  const [base, hoy, ...meses] = await Promise.all(['base.bin', 'hoy.bin', ...ind.meses.map((m) => `mes-${m}.bin`)].map(abrir));
  ultimo = hoy.generado; montar(base, [...meses, hoy]);
}
async function empezar() {
  await cargar(); $('entrada').hidden = true; $('panel').hidden = false; menu(); pintar();
  addEventListener('hashchange', () => { const k = partir(location.hash)[1]; if (k && k !== llave) location.reload(); else pintar(); });
  addEventListener('ruta', () => conLlave(location.hash));
  setInterval(async () => { // cada 5 minutos, si hay datos nuevos, se repinta el Resumen
    if (document.hidden) return;
    try { const h = await abrir('hoy.bin'); if (h.generado === ultimo) return; const n = await indice(); ind = n; await cargar(); if (ruta()[0] === 'resumen') pintar(false); } catch { /* sin conexión: se queda lo último */ }
  }, 300000);
}
$('visor').onclick = (e) => { if (e.target.id === 'visor' || e.target.closest('[data-cerrar]')) $('visor').close(); };
try {
  if (!window.DecompressionStream || !crypto.subtle) throw new Error('navegador');
  // Primero la clave del enlace y, si no vale, la que ya se usó en este navegador.
  for (const k of new Set([partir(location.hash)[1], guardado.leer('llave')])) {
    if (!k) continue;
    try { await usar(k); await abrir('hoy.bin'); llave = k; break; } catch (x) { if (!DE_CLAVE.includes(x.name)) throw x; }
  }
  if (!llave) throw new Error('sin clave');
  ind = await indice(); await empezar(); guardado.poner('llave', llave);
} catch (x) {
  if (x.message !== 'sin clave') console.error(x);
  $('panel').hidden = true; $('entrada').hidden = false;
  $('aviso').textContent = x.message === 'sin clave' ? 'Falta la parte final del enlace o está cortada. Ábrelo entero, tal como te lo han pasado.'
    : x.message === 'navegador' ? 'Este navegador es demasiado antiguo para abrir el panel. Actualízalo o prueba con otro.'
      : `No se han podido descargar los datos. Recarga la página dentro de un rato. (${x.message})`;
}
