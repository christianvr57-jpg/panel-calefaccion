// Gráficas: ECharts con el mismo aspecto en todas partes. Siempre un solo eje vertical por gráfica.
import { CORTE, D, aMin, ms } from './datos.js';
import { bajarCSV, esc } from './util.js';

echarts.registerLocale('ES', { time: { month: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], monthAbbr: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], dayOfWeek: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], dayOfWeekAbbr: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] } });
const FECHAS = { year: '{d}/{M}', month: '{d}/{M}', day: '{d}/{M}', hour: '{HH}:{mm}', minute: '{HH}:{mm}', second: '{HH}:{mm}' };
const vivas = new Set();
export const color = (n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
export function limpiar() { for (const g of vivas) { g.ro.disconnect(); g.c.dispose(); } vivas.clear(); }

export function pintar(el, alto, hacer) {
  el.style.height = alto + 'px';
  const c = echarts.init(el, null, { renderer: 'canvas', locale: 'ES' });
  c.setOption(completar(hacer()));
  const ro = new ResizeObserver(() => c.resize()); ro.observe(el);
  const g = { c, ro, el }; vivas.add(g);
  return c;
}
function completar(o) {
  const t2 = color('tinta2'), l = color('linea');
  const eje = (e, y) => ({ ...e, nameTextStyle: { color: t2, align: y ? 'left' : 'center', padding: y ? [0, 0, 4, -30] : 0, ...e.nameTextStyle }, axisLine: { show: !y, lineStyle: { color: l } }, axisTick: { show: false, ...e.axisTick }, axisLabel: { color: t2, fontSize: 12.5, hideOverlap: true, ...(e.type === 'time' ? { formatter: FECHAS } : (e.type ?? (y ? 'value' : '')) === 'value' ? { formatter: (x) => x.toLocaleString('es-ES') } : {}), ...e.axisLabel }, splitLine: { show: y, lineStyle: { color: l }, ...e.splitLine } });
  const a = (x, y) => (Array.isArray(x) ? x.map((e) => eje(e, y)) : eje(x || {}, y));
  return {
    useUTC: true, animationDuration: 300, textStyle: { fontFamily: getComputedStyle(document.body).fontFamily, color: color('tinta') },
    ...o, grid: o.grid ?? { left: 48, right: 18, top: o.legend ? 58 : 30, bottom: o.dataZoom ? 66 : 28 },
    legend: o.legend && { top: 0, left: 0, itemWidth: 16, itemHeight: 9, icon: 'roundRect', textStyle: { color: t2, fontSize: 13 }, ...o.legend },
    tooltip: { trigger: 'axis', backgroundColor: color('tinta'), borderWidth: 0, textStyle: { color: color('carta'), fontSize: 13 }, axisPointer: { lineStyle: { color: t2 }, crossStyle: { color: t2 } }, confine: true, ...o.tooltip },
    xAxis: a(o.xAxis, false), yAxis: a(o.yAxis, true),
  };
}
export const zoom = () => [{ type: 'inside', zoomOnMouseWheel: 'ctrl', moveOnMouseMove: true }, { type: 'slider', height: 22, bottom: 8, borderColor: color('linea'), fillerColor: color('acento-f') + '99', handleStyle: { color: color('acento') }, dataBackground: { lineStyle: { color: color('barra2') }, areaStyle: { color: color('barra2') } }, textStyle: { color: color('tinta2') } }];

/** Serie temporal con hueco cuando faltan lecturas. */
export function conHuecos(t, v, corte = CORTE) { const o = []; for (let i = 0; i < t.length; i++) { if (i && t[i] - t[i - 1] > corte) o.push([ms(t[i - 1]) + 1, null]); o.push([ms(t[i]), v[i]]); } return o; }
export const linea = (name, data, col, extra = {}) => ({ name, type: 'line', data, showSymbol: false, symbolSize: 8, lineStyle: { width: 2, color: col }, itemStyle: { color: col }, connectNulls: false, ...extra });
export const barras = (name, data, col, extra = {}) => ({ name, type: 'bar', data, barMaxWidth: 26, itemStyle: { color: col, borderRadius: [4, 4, 0, 0] }, ...extra });
export const umbral = (y, texto, col) => ({ silent: true, symbol: 'none', lineStyle: { color: col ?? color('tinta3'), type: 'dashed', width: 1.5 }, label: { formatter: texto, position: 'insideEndTop', color: color('tinta2'), fontSize: 12.5 }, data: [{ yAxis: y }] });
export const hitos = (desde = 0) => ({ silent: true, symbol: 'none', lineStyle: { color: color('tinta3'), type: 'dotted', width: 1.5 }, label: { color: color('tinta2'), fontSize: 12.5, position: 'end', formatter: (p) => p.name }, data: D.base.contenido.diagnostico.hitos.filter((h) => aMin(h.t) >= desde).map((h) => ({ name: h.corto, xAxis: ms(aMin(h.t)) })) });

/** Tarjeta con gráfica, y botones para verla como tabla o bajarla. datos: () => ({cab, filas}) */
export function tarjeta(cont, { titulo, sub = '', alto = 280, opcion, datos = null, extra = '', clase = '' }) {
  const s = document.createElement('section'); s.className = 'carta ' + clase;
  s.innerHTML = `<div class="cab"><div><h2>${esc(titulo)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div><div class="acciones">${extra}${datos ? '<button class="boton mini" data-ver aria-pressed="false">Tabla</button><button class="boton mini" data-csv>CSV</button>' : ''}</div></div><div class="graf"></div><div class="tablon" hidden></div>`;
  cont.append(s);
  const g = s.querySelector('.graf'), t = s.querySelector('.tablon'); let c = null;
  if (opcion) c = pintar(g, alto, opcion);
  if (datos) {
    s.querySelector('[data-csv]').onclick = () => { const d = datos(); bajarCSV(titulo.toLowerCase().replace(/[^a-záéíóúñ0-9]+/g, '-').slice(0, 50), d.cab, d.filas); };
    s.querySelector('[data-ver]').onclick = (e) => {
      const ver = t.hidden; t.hidden = !ver; g.hidden = ver; e.target.setAttribute('aria-pressed', ver);
      if (ver) { const d = datos(); t.style.maxHeight = Math.max(alto, 240) + 'px'; t.innerHTML = `<table><thead><tr>${d.cab.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${d.filas.slice(0, 800).map((r) => `<tr>${r.map((x) => `<td>${typeof x === 'number' ? x.toLocaleString('es-ES', { maximumFractionDigits: 2 }) : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${d.filas.length > 800 ? `<p class="sub">Primeras 800 filas de ${d.filas.length.toLocaleString('es-ES')}. El CSV las trae todas.</p>` : ''}`; }
    };
  }
  return { s, g, c, cambiar: (o) => c.setOption(completar(o), true) };
}
