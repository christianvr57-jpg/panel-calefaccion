// Cómo debería ser: la instalación bien hecha, comparada con lo que miden los contadores
import { BUENO, D, mediana, porSimultaneos } from './datos.js';
import { barras, color, linea, tarjeta } from './graf.js';
import { esc, num, pastilla, tabla } from './util.js';

const TAG = { dato: 'De norma o manual', estimado: 'Estimado' }, PUNTO = { bien: 'bien', aviso: 'vigilar', mal: 'revisar', '': 'sin-datos' };
const DESDE = '2026-12-16';

/** Lo medido en los pisos que llevan al menos 45 minutos calentando: así no cuenta el arranque. */
function enRegimen() {
  const F = new Map(D.franjas.map((f) => [f.t, f])), L = [];
  for (const f of D.franjas) if (f.fecha >= DESDE && f.n) for (const x of f.on) if ([15, 30, 45].every((m) => F.get(f.t - m)?.on?.some((y) => y.p === x.p))) L.push(x);
  const g = (a, b) => { const X = L.filter((x) => x.q >= a && x.q < b); return X.length < 5 ? null : { kw: mediana(X.map((x) => x.w / 1000)), dif: mediana(X.map((x) => x.i - x.o)) }; };
  return { mucho: g(BUENO, 9999), poco: g(0, 200), ida: mediana(L.map((x) => x.i)) };
}

function dibujo(P) {
  const xy = { bc: [20, 40], inercia: [440, 40], bomba: [680, 40], tubos: [920, 40], filtros: [240, 150], piso: [920, 150], control: [20, 270], acs: [260, 270], apoyo: [480, 270], radiadores: [920, 270] };
  const tubo = (c, d) => `<path class="tubo ${c}" d="${d}"/><path class="corre" d="${d}"/>`;
  return `<svg class="esquema" viewBox="0 0 1120 356" role="group" aria-label="Esquema de una instalación bien hecha" style="min-width:820px">
  ${tubo('f', 'M920 302H780V182H590V104')}${tubo('f', 'M530 104V182H60V104')}${tubo('f', 'M350 334V348H7V72H20')}${tubo('c', 'M200 72H440M620 72H680M860 72H920M1010 104V150M1010 214V270')}${tubo('c', 'M222 72V302H260M440 302H480')}
  <path d="M130 270V104" fill="none" stroke="var(--tinta3)" stroke-width="2" stroke-dasharray="4 5"/>
  <text class="p" x="20" y="24">Máquinas</text><text class="p" x="440" y="24">Sala</text><text class="p" x="920" y="24">Pisos</text><text class="p" x="260" y="258">Agua de las duchas</text>
  ${P.map((p) => { const [x, y] = xy[p.id]; return `<g class="eq" data-p="${p.id}" tabindex="0" role="button" aria-label="${esc(p.nombre)}: ${esc(p.dice)}"><rect class="caja" x="${x}" y="${y}" width="180" height="64" rx="9"/><circle class="marca-${PUNTO[p.estado]}" cx="${x + 163}" cy="${y + 17}" r="6"/><text x="${x + 14}" y="${y + 28}">${esc(p.corto[0])}</text><text x="${x + 14}" y="${y + 47}">${esc(p.corto[1])}</text></g>`; }).join('')}</svg>`;
}

export function ideal(v, cab) {
  const I = D.base.contenido.ideal;
  cab('Cómo debería ser', 'Cómo funciona bien una aerotermia para 15 viviendas, y en qué se diferencia la de este edificio.');
  if (!I) { v.innerHTML = '<p class="vacio">Este apartado todavía se está subiendo. Recarga la página dentro de unos minutos.</p>'; return; }
  const S = porSimultaneos(DESDE), R = enRegimen(), uno = S[0], muchos = S.at(-1), tope = Math.max(...D.franjas.filter((f) => f.n && f.fecha >= DESDE).map((f) => f.total));
  const mide = {
    kw: () => [R.mucho && R.poco ? `${num(R.mucho.kw, 1)} kW con buen caudal, ${num(R.poco.kw, 1)} con poco` : '–', R.poco?.kw >= 3 ? 'bien' : 'aviso'],
    q: () => [`${num(uno.q)} l/h con ${uno.n === 1 ? 'un piso solo' : uno.n + ' pisos'}, ${num(muchos.q)} con ${muchos.n} a la vez`, muchos.q >= 260 ? 'bien' : 'mal'],
    total: () => [`${num(tope)} l/h como mucho`, tope >= 4000 ? 'bien' : 'mal'],
    ida: () => [`${num(R.ida)} °C`, 'aviso'],
    dif: () => [R.mucho && R.poco ? `${num(R.mucho.dif)} °C con buen caudal, ${num(R.poco.dif)} con poco` : '–', R.poco?.dif <= 11 ? 'bien' : 'mal'],
  };
  const C = I.comparacion.map((c) => { const [aqui, estado] = c.mide ? mide[c.mide]() : [c.aqui, c.estado]; return { ...c, aqui, estado }; });
  const pieza = (id) => `<a href="#/sala/${id}">Ver la ficha</a>`;
  v.innerHTML = `<div class="pila"><section class="lema"><div><strong>${esc(I.resumen.titulo)}</strong><span>${esc(I.resumen.texto)} Confianza ${esc(I.resumen.confianza)}.</span></div></section><div class="rejilla" id="r">
  <section class="carta c7"><h2>Los números</h2><p class="sub">Lo de este edificio sale de los contadores, desde el 16/12, y se actualiza solo.</p><div id="c"></div><p class="sub" style="margin-top:10px">${esc(I.nota)}</p></section></div>
  <div class="rejilla"><section class="carta c12"><h2>Una instalación bien hecha</h2><p class="sub">Pulsa una pieza para ver para qué sirve y cómo está aquí. El punto de color dice cómo está la vuestra.</p><div style="overflow-x:auto" id="d">${dibujo(I.piezas)}</div><div class="leyenda"><span><i style="background:var(--ida)"></i>Agua caliente</span><span><i style="background:var(--vuelta)"></i>Agua que vuelve</span><span><i style="background:var(--q-bien);border-radius:50%"></i>Está bien</span><span><i style="background:var(--q-aviso);border-radius:50%"></i>Punto débil</span><span><i style="background:var(--q-mal);border-radius:50%"></i>Hay que arreglarlo</span><span><i style="background:var(--aire);border-radius:50%"></i>Por confirmar</span></div></section>
  <section class="carta c6" id="p"><h2>Pieza a pieza</h2>${I.piezas.map((p) => `<details id="p-${p.id}"><summary><span>${esc(p.nombre)}</span>${pastilla(p.estado, p.dice)}</summary><div class="dentro"><p><b>Para qué sirve:</b> ${esc(p.para)}</p><p style="margin-top:6px"><b>En este edificio:</b> ${esc(p.aqui)} ${pieza(p.equipo)}</p></div></details>`).join('')}</section>
  <section class="carta c6"><h2>Qué mejorar, por orden</h2>${I.mejoras.map((m, i) => `<details open><summary><span>${i + 1}. ${esc(m.titulo)}</span><span class="pastilla">${esc(m.quien)}</span></summary><div class="dentro">${esc(m.texto)} ${pieza(m.equipo)}</div></details>`).join('')}</section></div>
  <div class="rejilla" id="r2"></div></div>`;
  tabla(v.querySelector('#c'), [{ t: '', h: (x) => `<b>${esc(x.que)}</b>`, izq: true, texto: true }, { t: 'Instalación correcta', h: (x) => `${esc(x.bien)}<br><small style="color:var(--tinta3)">${TAG[x.origen]}</small>`, izq: true, texto: true }, { t: 'Aquí', h: (x) => `<span class="punto ${x.estado}"></span> ${esc(x.aqui)}`, izq: true, texto: true }], C);
  tarjeta(v.querySelector('#r'), { clase: 'c5', titulo: 'El agua que circula y la que haría falta', sub: `Para que cada piso encendido reciba ${BUENO} l/h.`, alto: 478, opcion: () => ({ legend: {}, tooltip: { valueFormatter: (x) => num(x) + ' l/h' }, xAxis: { type: 'category', data: S.map((s) => (s.n === 1 ? '1 piso' : s.n + ' pisos')) }, yAxis: { name: 'l/h en total' }, series: [barras('Circula', S.map((s) => Math.round(s.total)), color('barra'), { barMaxWidth: 44, label: { show: true, position: 'insideBottom', color: color('carta'), fontSize: 13, formatter: (p) => num(p.value) } }), linea('Haría falta', S.map((s) => s.n * BUENO), color('s2'), { showSymbol: true })] }), datos: () => ({ cab: ['Pisos a la vez', 'Circula l/h', 'Haría falta l/h'], filas: S.map((s) => [s.n, Math.round(s.total), s.n * BUENO]) }) });
  const r2 = v.querySelector('#r2'), T = [[75, 65], [65, 55], [55, 45], [50, 40], [45, 35]].map(([a, b]) => [`${a} → ${b} °C`, Math.round(100 * (((a + b) / 2 - 20) / 50) ** 1.35)]);
  tarjeta(r2, { clase: 'c6', titulo: 'El mismo radiador, con agua menos caliente', sub: esc(I.radiadores), alto: 270, opcion: () => ({ tooltip: { formatter: ([p]) => `Entra y sale a ${T[p.dataIndex][0]}<br><b>${p.value} %</b> del calor` }, xAxis: { type: 'category', data: T.map((t) => t[0]) }, yAxis: { name: '% del calor', max: 110, interval: 25, axisLabel: { formatter: (x) => (x > 100 ? '' : x) } }, series: [barras('Calor', T.map((t) => t[1]), color('barra'), { barMaxWidth: 46, label: { show: true, position: 'top', color: color('tinta'), formatter: (p) => p.value + ' %' } })] }), datos: () => ({ cab: ['Agua', '% del calor'], filas: T }) });
  const s = document.createElement('section'); s.className = 'carta c6'; s.innerHTML = `<h2>Qué piden las normas</h2><ul class="lista" style="margin-top:8px">${I.norma.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h2 style="margin-top:20px">De dónde sale todo esto</h2><ul class="lista" style="margin-top:8px">${I.fuentes.map((f) => `<li><a href="${esc(f[1])}" target="_blank" rel="noopener noreferrer">${esc(f[0])}</a></li>`).join('')}</ul>`; r2.append(s);
  const abrir = (e) => { const g = e.target.closest('[data-p]'); if (!g) return; e.preventDefault(); const d = v.querySelector('#p-' + g.dataset.p); v.querySelectorAll('#p details').forEach((x) => (x.open = x === d)); v.querySelectorAll('#d .eq').forEach((x) => x.classList.toggle('elegido', x === g)); d.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const dib = v.querySelector('#d'); dib.onclick = abrir; dib.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') abrir(e); };
}
