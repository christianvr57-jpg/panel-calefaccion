import { D, ahora, montar } from './datos.js';
import { abrir, derivar, indice, olvidar, recordar, recuperar } from './cripto.js';
import { limpiar } from './graf.js';
import { cuando, esc } from './util.js';
import { diaADia, resumen, viviendas } from './vistas1.js';
import { caudal, gastos, temperaturas } from './vistas2.js';
import { datos, diagnostico, glosario, sala } from './vistas3.js';

const I = { resumen: 'M3 11 12 4l9 7v9H3zM9 20v-6h6v6', dia: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', viviendas: 'M5 21V3h14v18M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2', caudal: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z', temperaturas: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z', gasto: 'M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9', sala: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2', diagnostico: 'M4 12h4l2-6 4 12 2-6h4', datos: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14', glosario: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6' };
const V = { resumen: ['Resumen', resumen], dia: ['Día a día', diaADia], viviendas: ['Viviendas', viviendas], caudal: ['Caudal', caudal], temperaturas: ['Temperaturas', temperaturas], gasto: ['Gasto', gastos], sala: ['Sala de máquinas', sala], diagnostico: ['Diagnóstico', diagnostico], datos: ['Datos', datos], glosario: ['Glosario', glosario] };
const $ = (i) => document.getElementById(i); let ind, ultimo = '';

function ruta() { const [, a, b] = location.hash.split('/'); return [V[a] ? a : 'resumen', b ? decodeURIComponent(b) : undefined]; }
function pintar(sube = true) {
  const [a, b] = ruta(), v = $('vista'); limpiar(); $('globo').hidden = true; v.onchange = null;
  document.querySelectorAll('nav a[href]').forEach((x) => (x.dataset.v === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  const cab = (t, s) => { document.title = `${t} · Panel de calefacción`; $('cabecera').innerHTML = `<div><h1>${esc(t)}</h1><p>${esc(s)}</p></div><div class="fresco">Última lectura<br><b>${cuando(D.ultima)}</b></div>`; };
  V[a][1](v, cab, b); if (sube) scrollTo(0, 0);
}
function menu() {
  $('menu').innerHTML = `<div class="marca"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1d4b5b"/><path d="M9 8v16M16 8v16M23 8v16" stroke="#ff8a5c" stroke-width="4" stroke-linecap="round"/></svg>Calefacción del edificio</div>${Object.entries(V).map(([k, x]) => `<a href="#/${k}" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k]}"/></svg>${x[0]}</a>`).join('')}<div class="pie"><button id="tema">Cambiar a claro u oscuro</button><button id="salir">Cerrar sesión</button></div>`;
  $('tema').onclick = () => { const t = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'; document.documentElement.dataset.tema = t; localStorage.setItem('tema', t); pintar(false); };
  $('salir').onclick = async () => { await olvidar().catch(() => {}); location.reload(); };
}
async function cargar() {
  const [base, hoy, ...meses] = await Promise.all(['base.bin', 'hoy.bin', ...ind.meses.map((m) => `mes-${m}.bin`)].map(abrir));
  ultimo = hoy.generado; montar(base, [...meses, hoy]);
}
async function empezar() {
  await cargar(); $('entrada').hidden = true; $('panel').hidden = false; menu(); pintar();
  addEventListener('hashchange', () => pintar());
  setInterval(async () => { // cada 5 minutos, si hay datos nuevos, se repinta el Resumen
    if (document.hidden) return;
    try { const h = await abrir('hoy.bin'); if (h.generado === ultimo) return; const n = await indice(); ind = n; await cargar(); if (ruta()[0] === 'resumen') pintar(false); } catch { /* sin conexión: se queda lo último */ }
  }, 300000);
}
$('visor').onclick = (e) => { if (e.target.id === 'visor' || e.target.closest('[data-cerrar]')) $('visor').close(); };
$('acceso').onsubmit = async (e) => {
  e.preventDefault(); const b = e.target.querySelector('button'), a = $('aviso'); b.disabled = true; a.textContent = ''; b.textContent = 'Abriendo…';
  try { await derivar($('clave').value, ind); await abrir('hoy.bin'); if ($('recordar').checked) await recordar(ind.sal).catch(() => {}); await empezar(); }
  catch (x) { a.textContent = x.name === 'OperationError' ? 'La contraseña no es correcta.' : 'No se han podido cargar los datos. Vuelve a intentarlo.'; if (x.name !== 'OperationError') console.error(x); }
  b.disabled = false; b.textContent = 'Entrar';
};
try { ind = await indice(); if (await recuperar(ind)) await empezar(); else $('entrada').hidden = false; }
catch (x) { console.error(x); $('entrada').hidden = false; $('aviso').textContent = 'No se han podido descargar los datos. Recarga la página.'; }
