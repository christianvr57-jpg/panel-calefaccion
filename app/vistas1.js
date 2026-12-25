// Resumen, Día a día y Viviendas
import { BUENO, D, MALO, PISOS, aDia, aMin, ahora, criterio, cuota, edificioPorDia, enMomento, estadoQ, gasto, media, mediana, ms, nombre, porSimultaneos, suma } from './datos.js';
import { barras, color, conHuecos, hitos, linea, pintar, tarjeta, umbral, zoom } from './graf.js';
import { LEYENDA, horas, linea as lineaDia, selector } from './jornada.js';
import { casa, cuando, dia, diaLargo, diaSem, dur, esc, eur, hora, isoT, mesLargo, num, pastilla, tabla } from './util.js';

const kpi = (t, v, u = '', e = '') => `<div class="kpi"><span>${t}</span><b>${v}${u ? ` <small>${u}</small>` : ''}</b>${e ? `<em>${e}</em>` : ''}</div>`;
export const cinta = (k) => `<div class="kpis cinta">${k.map((x) => kpi(...x)).join('')}</div>`;
const franjasDe = (f) => D.franjas.filter((x) => x.fecha === f);
const evento = (t) => ({ trigger: 'axis', formatter: undefined, ...t });

/** Gráficas del edificio en un día: caudal total y pisos calentando. */
function graficasDia(cont, fecha, clase = '') {
  const F = franjasDe(fecha);
  tarjeta(cont, { clase, titulo: 'Agua que circula por el edificio', sub: 'Suma de los pisos que se leen, cada 15 minutos.', alto: 210,
    opcion: () => ({ tooltip: { formatter: ([p]) => { const f = F[p.dataIndex]; return `${hora(f.t)}<br><b>${num(f.total)} l/h</b> entre ${f.n} ${f.n === 1 ? 'piso' : 'pisos'}<br>${num(f.kw, 1)} kW`; } }, xAxis: { type: 'time' }, yAxis: { name: 'l/h' }, series: [linea('Caudal total', F.map((f) => [ms(f.t), f.total]), color('agua'), { step: 'end', areaStyle: { color: color('agua'), opacity: .14 } })] }),
    datos: () => ({ cab: ['Hora', 'Pisos', 'Caudal total l/h', 'Mediana por piso l/h', 'kW', 'Entrada °C'], filas: F.map((f) => [hora(f.t), f.n, f.total, f.med, f.kw, f.ida]) }) });
}

export function resumen(v, cab) {
  const t1 = ahora(), vivo = t1 - D.ultima < 25, fecha = D.dias.at(-1), base = aDia(fecha) * 1440, F = franjasDe(fecha), E = edificioPorDia(), hoy = E.at(-1), c = criterio();
  const on = PISOS.map((p) => enMomento(p, D.ultima)).filter((x) => x?.q > 0), med = mediana(on.map((x) => x.q)), est = estadoQ(med);
  cab('Resumen', vivo ? 'Cómo va la calefacción del edificio ahora mismo.' : `Los contadores solo emiten de lunes a viernes, de 6:40 a 18:10. Lo último es del ${diaLargo(D.ultima)}.`);
  const frase = on.length ? [`${vivo ? 'Calienta' : 'A última hora calentaba'}${on.length > 1 ? 'n' : ''} ${on.length} ${on.length > 1 ? 'pisos' : 'piso'}, con ${num(med)} l/h ${on.length > 1 ? 'cada uno' : ''}`, est === 'bien' ? 'Es un buen caudal.' : est === 'aviso' ? `Justo: lo bueno son ${BUENO} l/h o más.` : `Poco caudal: lo bueno son ${BUENO} l/h o más.`] : [vivo ? 'Ahora no calienta ningún piso' : 'A última hora no calentaba ningún piso', 'De los que se pueden leer.'];
  v.innerHTML = `<div class="pila"><div class="lema"><span class="punto ${est}"></span><div><strong>${frase[0]}</strong><span>${frase[1]} Lectura de las ${hora(D.ultima)}.</span></div></div>
    <div id="k"></div><div class="rejilla"><section class="carta c5" id="ed"></section><div class="c7 pila" id="der"></div><section class="carta c12" id="lin"></section><section class="carta c6" id="sab"></section><section class="carta c6" id="gas"></section></div></div>`;
  const pico = F.reduce((a, b) => (b.n > (a?.n ?? 0) ? b : a), null), Q = F.flatMap((f) => f.on.map((x) => x.q)), etq = `el ${diaSem(fecha)} ${dia(fecha)}`;
  v.querySelector('#k').innerHTML = cinta([['Gasto ' + etq, num(hoy.kwh), 'kWh', `${eur(hoy.kwh * D.base.precio_kwh)} entre todos${hoy.cubre > 1 ? ', con lo de los días sin emitir' : ''}`], ['Más pisos a la vez', num(pico?.n ?? 0), '', pico ? `hacia las ${hora(pico.t)}` : ''], ['Caudal de cada piso', num(mediana(Q)), 'l/h', 'mediana del día'], ['Agua de entrada', num(media(F.map((f) => f.ida))), '°C', 'media del día'], ['Horas encendidos', dur(hoy.minutos), '', `sumando ${hoy.pisos} pisos`]]);

  // Edificio con el mando de la hora
  const ed = v.querySelector('#ed'), m0 = Math.floor(Math.min(...F.map((f) => f.t))), m1 = D.ultima;
  ed.innerHTML = `<div class="cab"><div><h2>El edificio, piso a piso</h2><p class="sub">Mueve el mando para repasar el día. Pulsa un piso para ver su detalle.</p></div><button class="boton mini" id="play" aria-pressed="false">Reproducir</button></div><div class="edificio" style="margin-top:12px"></div><div class="mando"><input type="range" min="${m0}" max="${Math.ceil(m1)}" value="${Math.ceil(m1)}" aria-label="Hora del día"><output></output></div>${LEYENDA.replace(/<span><i style="background:var\(--aire\)"><\/i>.*?<\/span>/, '')}`;
  const caja = ed.querySelector('.edificio'), r = ed.querySelector('input'), sal = ed.querySelector('output');
  const pinta = () => {
    const t = +r.value; sal.textContent = hora(t);
    const tile = (p) => {
      const c = D.pisos[p], x = enMomento(p, t); let cl = '', q = '', g = '';
      if (!c) { q = '<span class="g">No se oye</span>'; g = 'La radio no llega'; } else if (!x) { q = '<span class="g">Sin lectura</span>'; g = 'a esta hora'; } else if (x.k == null) { q = '<span class="g">Cifrado</span>'; g = 'No se puede leer'; } else if (x.q == null) { q = `<span class="q">${num(x.k)} <small>kWh</small></span>`; g = 'No manda el caudal'; } else if (x.q > 0) { cl = 'on ' + estadoQ(x.q); q = `<span class="q">${num(x.q)} <small>l/h</small></span>`; g = `<i>${num(x.i)}°</i> → <u>${num(x.o)}°</u> · ${num(x.p / 1000, 1)} kW`; } else { q = '<span class="g">Apagado</span>'; g = '&nbsp;'; }
      return `<a class="piso ${cl}" href="#/viviendas/${p}"><span class="t">${p}<small>${esc(nombre(p))}</small></span>${q}<span class="g">${g}</span></a>`;
    };
    const vv = PISOS.map((p) => enMomento(p, t)).filter((x) => x?.q > 0);
    caja.innerHTML = `<a class="techo" href="#/sala/bc"><span>Cubierta: 2 bombas de calor</span></a>${[5, 4, 3, 2, 1].map((n) => `<div class="planta"><span class="n">${n}.º</span>${['A', 'B', 'C'].map((l) => tile(n + l)).join('')}</div>`).join('')}<a class="sala" href="#/sala"><span>Sala de máquinas</span><span>${vv.length ? `${num(suma(vv.map((x) => x.q)))} l/h hacia ${vv.length} ${vv.length > 1 ? 'pisos' : 'piso'}` : 'Sin caudal'}</span></a>`;
  };
  r.oninput = pinta; pinta();
  let id = null; const pl = ed.querySelector('#play'), para = () => { clearInterval(id); id = null; pl.textContent = 'Reproducir'; pl.setAttribute('aria-pressed', 'false'); };
  pl.onclick = () => { if (id) return para(); if (+r.value >= +r.max) r.value = r.min; pl.textContent = 'Parar'; pl.setAttribute('aria-pressed', 'true'); id = setInterval(() => { if (!ed.isConnected) return para(); r.value = +r.value + 5; pinta(); if (+r.value >= +r.max) para(); }, 130); };

  const der = v.querySelector('#der'); graficasDia(der, fecha);
  tarjeta(der, { titulo: 'Lo que recibe cada piso según cuántos calientan', sub: `Desde el 16/12. Lo bueno son ${BUENO} l/h o más. <a href="#/caudal">Ver el caudal a fondo</a>`, alto: 318, opcion: () => porN(porSimultaneos()) });
  const lin = v.querySelector('#lin'); lin.innerHTML = `<div class="cab"><div><h2>Quién encendió ${etq}</h2><p class="sub">La altura y el color de cada barra son el caudal. Pasa el ratón para ver los datos.</p></div><a class="boton mini" href="#/dia/${fecha}">Ver hora a hora</a></div><div></div>${LEYENDA}`;
  lineaDia(lin.children[1], fecha);
  const G = gasto(), ok = G.filter((x) => x.kwh != null), max = [...ok].sort((a, b) => b.kwh - a.kwh)[0], n1 = porSimultaneos().find((x) => x.n === 1), n4 = porSimultaneos().filter((x) => x.n >= 4), q4 = n4.length ? n4[0].q : null;
  v.querySelector('#sab').innerHTML = `<h2>Lo que hay que saber</h2><ul class="lista" style="margin-top:8px"><li><b>El caudal se reparte.</b> Un piso solo recibe ${num(n1?.q)} l/h; con 4 calentando, ${num(q4)} cada uno.</li><li><b>Prueba de que está arreglado:</b> ${BUENO} l/h por piso con 4 o más. ${c.q == null ? 'En los últimos 5 días no han coincidido 4 pisos.' : `En los últimos 5 días lo cumple el ${num(c.cumplen * 100)} % de las medidas.`}</li><li><b>El freno parece estar en la sala</b>, en un tramo común. Falta confirmarlo midiendo. <a href="#/diagnostico">Ver el diagnóstico</a></li><li><b>${max.p} es el que más ha gastado</b> desde la liquidación: ${num(max.kwh)} kWh.</li><li><b>Faltan 3 pisos en las cuentas:</b> 1A y 1C van cifrados y 2C no se oye. El 1B solo manda los kWh.</li></ul>`;
  v.querySelector('#gas').innerHTML = `<div class="cab"><h2>Gasto desde la liquidación (31/08/2026)</h2><a class="boton mini" href="#/gasto">Ver todo</a></div><div></div>`;
  tabla(v.querySelector('#gas').children[1], [{ t: 'Piso', v: (x) => x.p, h: (x) => casa(x.p), izq: true }, { t: 'kWh', v: (x) => x.kwh, h: (x) => `<span class="mini-barra" style="width:${Math.round(x.kwh / max.kwh * 90)}px"></span> ${num(x.kwh)}` }, { t: 'Energía', v: (x) => x.eur, h: (x) => eur(x.eur) }], ok.filter((x) => x.kwh > 0), { orden: 1, alto: 300 });
}
export const porN = (S) => ({ tooltip: { formatter: ([p]) => { const s = S[p.dataIndex]; return `<b>${s.n} ${s.n > 1 ? 'pisos' : 'piso'} a la vez</b><br>${num(s.q)} l/h cada uno<br>${num(s.total)} l/h en total<br>8 de cada 10 medidas: ${num(s.q10)}–${num(s.q90)} l/h<br>${s.franjas} cuartos de hora`; } }, xAxis: { type: 'category', data: S.map((s) => (s.n === 1 ? '1 piso' : s.n + ' pisos')) }, yAxis: { name: 'l/h por piso' }, series: [barras('Por piso', S.map((s) => ({ value: Math.round(s.q) })), color('barra'), { barMaxWidth: 46, label: { show: true, position: 'top', color: color('tinta'), fontSize: 13, formatter: (p) => num(p.value) }, markLine: umbral(BUENO, `Bueno: ${BUENO}`) })] });

export function diaADia(v, cab, fecha) {
  if (!D.dias.includes(fecha)) fecha = D.dias.at(-1);
  const ir = (f) => (location.hash = '#/dia/' + f), i = D.dias.indexOf(fecha), e = edificioPorDia()[i], F = franjasDe(fecha), Q = F.flatMap((f) => f.on.map((x) => x.q));
  cab('Día a día', `${diaLargo(fecha)[0].toUpperCase() + diaLargo(fecha).slice(1)}: quién encendió, cuándo y con qué caudal.`);
  v.innerHTML = `<div class="pila"><div class="controles"><button class="boton" id="a" ${i ? '' : 'disabled'}>Anterior</button><div id="s"></div><button class="boton" id="b" ${i < D.dias.length - 1 ? '' : 'disabled'}>Siguiente</button><label>Ir a <input type="date" min="${D.dias[0]}" max="${D.dias.at(-1)}" value="${fecha}"></label></div><div id="k"></div>
    <section class="carta" id="l"><h2>Encendidos</h2><p class="sub">La altura y el color de cada barra son el caudal. Pulsa un piso para ver su detalle.</p><div></div>${LEYENDA}</section><div class="rejilla"><div class="c6 pila" id="g1"></div><div class="c6 pila" id="g2"></div></div>
    <section class="carta"><h2>Hora a hora</h2><p class="sub">Abre una hora para ver los datos de cada piso.</p><div id="h"></div></section><section class="carta"><h2>Cada piso este día</h2><div id="t"></div></section></div>`;
  selector(v.querySelector('#s'), fecha, ir); v.querySelector('#a').onclick = () => ir(D.dias[i - 1]); v.querySelector('#b').onclick = () => ir(D.dias[i + 1]);
  v.querySelector('input').onchange = (x) => { const f = D.dias.filter((d) => d <= x.target.value).at(-1); if (f) ir(f); };
  const pico = F.reduce((a, b) => (b.total > (a?.total ?? 0) ? b : a), null);
  v.querySelector('#k').innerHTML = cinta([['Gasto del edificio', num(e.kwh), 'kWh', e.cubre > 1 ? `incluye ${e.cubre - 1} días sin emitir` : eur(e.kwh * D.base.precio_kwh)], ['De noche', num(e.noche), 'kWh', 'antes de la primera lectura'], ['Pisos que calentaron', num(e.pisos), '', `de ${e.oidos} que se leen`], ['Horas encendidos', dur(e.minutos), '', 'sumando todos'], ['Caudal por piso', num(mediana(Q)), 'l/h', 'mediana'], ['Pico de caudal', num(pico?.total), 'l/h', pico ? `a las ${hora(pico.t)}, ${pico.n} pisos` : '']]);
  lineaDia(v.querySelector('#l').children[2], fecha); graficasDia(v.querySelector('#g1'), fecha);
    tarjeta(v.querySelector('#g2'), { titulo: 'Temperatura del agua', sub: 'Entrada: la más alta de los pisos que calentaban. Salida: la media.', alto: 210,
    opcion: () => ({ legend: {}, tooltip: { valueFormatter: (x) => num(x, 1) + ' °C' }, xAxis: { type: 'time' }, yAxis: { name: '°C', min: 20, max: 60 }, series: [linea('Entrada', conHuecos(F.filter((f) => f.n).map((f) => f.t), F.filter((f) => f.n).map((f) => f.ida)), color('ida')), linea('Salida', conHuecos(F.filter((f) => f.n).map((f) => f.t), F.filter((f) => f.n).map((f) => f.vuelta)), color('vuelta'))] }),
    datos: () => ({ cab: ['Hora', 'Entrada °C', 'Salida °C', 'Pisos'], filas: F.filter((f) => f.n).map((f) => [hora(f.t), f.ida, f.vuelta, f.n]) }) });
  horas(v.querySelector('#h'), fecha);
  const X = Object.entries(D.dia[fecha]).map(([p, x]) => ({ p, ...x }));
  tabla(v.querySelector('#t'), [{ t: 'Piso', v: (x) => x.p, h: (x) => casa(x.p), izq: true }, { t: 'kWh', v: (x) => x.kwh ?? null, h: (x) => (x.cifrado ? pastilla('', 'Cifrado') : num(x.kwh)) }, { t: 'De noche', v: (x) => x.noche ?? null, h: (x) => num(x.noche) }, { t: 'Encendido', v: (x) => x.minutos, h: (x) => (x.minutos ? dur(x.minutos) : '–') }, { t: 'Veces', v: (x) => x.veces, h: (x) => x.veces || '–' }, { t: 'Caudal', v: (x) => x.q, h: (x) => (x.q ? `<span class="punto ${estadoQ(x.q)}"></span> ${num(x.q)} l/h` : '–') }, { t: 'Entrada', v: (x) => x.ida, h: (x) => (x.ida ? num(x.ida, 1) + ' °C' : '–') }, { t: 'Salida', v: (x) => x.vuelta, h: (x) => (x.vuelta ? num(x.vuelta, 1) + ' °C' : '–') }, { t: 'Potencia', v: (x) => x.w, h: (x) => (x.w ? num(x.w / 1000, 1) + ' kW' : '–') }, { t: 'Lecturas', v: (x) => x.n }], X, { orden: 1, clave: (x) => x.p });
}

const M = { q: ['Caudal', 'l/h', 0], i: ['Entrada', '°C', 0], o: ['Salida', '°C', 0], p: ['Potencia', 'kW', 1], dif: ['Diferencia entrada-salida', '°C', 0] };
const valor = (c, m, i) => (m === 'dif' ? (c.q[i] > 0 ? c.i[i] - c.o[i] : null) : m === 'p' ? c.p[i] / 1000 : m === 'q' ? c.q[i] : c.q[i] > 0 ? c[m][i] : null);

export function viviendas(v, cab, p) {
  if (PISOS.includes(p)) return vivienda(v, cab, p);
  const G = gasto();
  cab('Viviendas', `Todos los pisos, desde el ${dia(D.dias[0])}. Abre una fila para ver sus días, o entra en su detalle.`);
  v.innerHTML = `<div class="pila"><section class="carta"><div id="t"></div></section><section class="carta"><div class="cab"><div><h2>Comparar pisos</h2><p class="sub">Hasta 4 a la vez. Con Ctrl y la rueda del ratón se amplía; arrastrando te mueves.</p></div><div class="controles"><label>Ver <select id="m">${Object.entries(M).map(([k, x]) => `<option value="${k}">${x[0]}</option>`).join('')}</select></label></div></div><div class="controles" id="ps" style="margin-top:10px"></div><div class="graf"></div></section></div>`;
  const mk = Math.max(...G.map((x) => x.periodo || 0));
  tabla(v.querySelector('#t'), [
    { t: 'Piso', v: (x) => x.p, h: (x) => casa(x.p), izq: true }, { t: `kWh desde ${dia(D.dias[0])}`, v: (x) => x.periodo ?? null, h: (x) => (x.falta ? pastilla('', x.falta) : `<span class="mini-barra" style="width:${Math.round((x.periodo / mk) * 80)}px"></span> ${num(x.periodo)}`) + (x.cifrado && !x.falta ? ' ' + pastilla('', 'Ahora cifrado') : '') },
    { t: 'Últimos 7 días', v: (x) => x.semana ?? null, h: (x) => (x.semana == null ? '–' : num(x.semana) + ' kWh') }, { t: 'Encendido', v: (x) => x.minutos, h: (x) => (x.minutos ? dur(x.minutos) : '–') }, { t: 'Días con calor', v: (x) => x.dias, h: (x) => x.dias || '–' },
    { t: 'Caudal', v: (x) => x.q, h: (x) => (x.q ? `<span class="punto ${estadoQ(x.q)}"></span> ${num(x.q)} l/h` : '–') }, { t: 'Entra', v: (x) => x.ida ?? null, h: (x) => (x.ida ? num(x.ida) + ' °C' : '–') }, { t: 'Sale', v: (x) => x.vuelta ?? null, h: (x) => (x.vuelta ? num(x.vuelta) + ' °C' : '–') }, { t: 'Potencia', v: (x) => x.w ?? null, h: (x) => (x.w ? num(x.w / 1000, 1) + ' kW' : '–') },
    { t: 'Última lectura', v: (x) => x.t ?? null, h: (x) => (x.t ? cuando(x.t) : '–') }, { t: '', h: (x) => (x.oido ? `<a class="boton mini" href="#/viviendas/${x.p}">Detalle</a>` : '') }], G, { orden: 1, clave: (x) => x.p, alto: 900, abre: (x, td) => {
    if (!x.oido) { td.innerHTML = '<p>Desde donde está el receptor no se oye este contador.</p>'; return; } if (x.falta) { td.innerHTML = '<p>Sus telegramas llegan, pero van cifrados.</p>'; return; }
    const X = D.dias.filter((f) => D.dia[f]?.[x.p]); td.innerHTML = '<div style="width:100%"></div>'; pintar(td.firstChild, 190, () => ({ tooltip: { formatter: ([q]) => { const d = D.dia[X[q.dataIndex]][x.p]; return `${diaLargo(X[q.dataIndex])}<br><b>${num(d.kwh)} kWh</b><br>${dur(d.minutos)} encendido, ${num(d.q)} l/h`; } }, xAxis: { type: 'category', data: X.map(dia) }, yAxis: { name: 'kWh' }, series: [barras('kWh', X.map((f) => D.dia[f][x.p].kwh), color('barra'))] })); } });
  // comparador
  const con = G.filter((x) => x.q), sel = new Set([...con].sort((a, b) => b.periodo - a.periodo).slice(0, 3).map((x) => x.p)); let c = null; const g = v.querySelector('.graf'), ps = v.querySelector('#ps'), m = v.querySelector('#m');
  const pinta = () => {
    ps.innerHTML = con.map((x) => `<button class="boton mini" data-p="${x.p}" aria-pressed="${sel.has(x.p)}">${x.p}</button>`).join(''); c?.dispose();
    const k = m.value, S = [...sel].sort();
    c = pintar(g, 360, () => ({ legend: {}, dataZoom: zoom().map((z) => ({ ...z, startValue: ms((aDia(D.dias.at(-1)) - 2) * 1440 + 400) })), tooltip: { valueFormatter: (x) => (x == null ? '–' : `${num(x, M[k][2])} ${M[k][1]}`) }, xAxis: { type: 'time' }, yAxis: { name: M[k][1], scale: k === 'i' || k === 'o' }, series: S.map((p, i) => { const d = D.pisos[p]; return linea(p, conHuecos(d.t, d.t.map((_, j) => valor(d, k, j))), color('s' + (i + 1)), { markLine: k === 'q' && !i ? umbral(BUENO, `Bueno: ${BUENO}`) : undefined }); }) }));
  };
  ps.onclick = (e) => { const p = e.target.dataset.p; if (!p) return; sel.has(p) ? sel.size > 1 && sel.delete(p) : sel.size < 4 && sel.add(p); pinta(); }; m.onchange = pinta; pinta();
}

function vivienda(v, cab, p) {
  const c = D.pisos[p], x = gasto().find((y) => y.p === p), i = PISOS.indexOf(p);
  cab(`Piso ${p}${nombre(p) ? ` · ${nombre(p)}` : ''}`, x.falta ? '' : `Contador de calefacción, con ${num(c.t.length)} lecturas desde el ${dia(c.t[0])}.`);
  const nav = `<div class="controles"><a class="boton" href="#/viviendas">Todos los pisos</a>${i ? `<a class="boton" href="#/viviendas/${PISOS[i - 1]}">${PISOS[i - 1]}</a>` : ''}${i < 14 ? `<a class="boton" href="#/viviendas/${PISOS[i + 1]}">${PISOS[i + 1]}</a>` : ''}</div>`;
  if (x.falta) { v.innerHTML = `<div class="pila">${nav}<section class="carta"><h2>${x.falta}</h2><p class="sub">${c ? `Llegan sus telegramas (${num(c.t.length)}), pero van cifrados. Se arregla quitando el cifrado con el programa del fabricante, o con la clave del contador.` : 'Desde donde está el receptor no llega la señal de este contador. Haría falta otro receptor más cerca.'} En la liquidación del 31/08/2026 marcaba ${num(x.liq)} kWh.</p></section></div>`; return; }
  const X = D.dias.filter((f) => D.dia[f]?.[p] && !D.dia[f][p].cifrado), J = D.jornadas.flatMap((j) => (j.pisos.find((y) => y.piso === p)?.tramos || []).map((t) => ({ f: j.fecha, t }))), b = D.base;
  v.innerHTML = `<div class="pila">${nav}${cinta([['Contador', num(x.k), 'kWh', cuando(x.t)], ['Desde la liquidación', num(x.kwh), 'kWh', eur(x.eur)], ['Con la cuota fija', eur(x.total), '', 'sin agua caliente'], ['Encendido', x.minutos ? dur(x.minutos) : '–', '', x.minutos ? `en ${x.dias} días` : 'no manda el caudal'], ['Caudal habitual', x.q ? num(x.q) : '–', 'l/h', x.q ? `da ${num(x.w / 1000, 1)} kW` : ''], ['Coste por hora', x.w ? eur(x.w / 1000 * b.precio_kwh) : '–', '', 'cuando calienta']])}<div class="rejilla" id="r"></div></div>`;
  const r = v.querySelector('#r');
  tarjeta(r, { clase: 'c6', titulo: 'kWh de cada día', sub: 'Los lunes incluyen el fin de semana, porque los contadores no emiten.', alto: 240, opcion: () => ({ tooltip: { formatter: ([q]) => { const d = D.dia[X[q.dataIndex]][p]; return `${diaLargo(X[q.dataIndex])}<br><b>${num(d.kwh)} kWh</b>, ${eur(d.kwh * b.precio_kwh)}<br>${num(d.noche)} kWh antes de la primera lectura`; } }, xAxis: { type: 'category', data: X.map(dia) }, yAxis: { name: 'kWh' }, series: [barras('kWh', X.map((f) => D.dia[f][p].kwh), color('barra'))] }), datos: () => ({ cab: ['Día', 'kWh', 'De noche', 'Minutos encendido', 'Caudal l/h', 'Entrada °C', 'Salida °C', 'm³'], filas: X.map((f) => { const d = D.dia[f][p]; return [f, d.kwh, d.noche, d.minutos, d.q, d.ida, d.vuelta, d.m3]; }) }) });
  if (x.q) tarjeta(r, { clase: 'c6', titulo: 'Tiempo encendido cada día', sub: 'En horario de emisión, de 6:40 a 18:10.', alto: 240, opcion: () => ({ tooltip: { formatter: ([q]) => { const d = D.dia[X[q.dataIndex]][p]; return `${diaLargo(X[q.dataIndex])}<br><b>${dur(d.minutos)}</b><br>${d.veces} encendidos`; } }, xAxis: { type: 'category', data: X.map(dia) }, yAxis: { name: 'horas', axisLabel: { formatter: (y) => dur(y * 60) }, nameTextStyle: { padding: [0, 0, 4, 0] } }, grid: { left: 62, right: 14, top: 30, bottom: 28 }, series: [barras('Encendido', X.map((f) => D.dia[f][p].minutos / 60), color('barra'))] }) });
  const H = p === b.piso_casa ? b.casa : null, une = (k) => { const a = H ? conHuecos(H[k].t, H[k].v.map((y, n) => (k === 'q' || k === 'p' ? y : H.q.v[H.q.t.indexOf(H[k].t[n])] > 0 ? y : null)), 90) : []; return [...a, ...conHuecos(c.t, c.t.map((_, n) => (k === 'q' ? c.q[n] : k === 'p' ? c.p[n] : c.q[n] > 0 ? c[k][n] : null)))]; };
  if (x.q) {
    const z = () => zoom().map((y) => ({ ...y, startValue: ms((aDia(D.dias.at(-1)) - 4) * 1440 + 400) })), nota = H ? ' Del 16 al 25/11 son medias por hora.' : '';
    tarjeta(r, { clase: 'c12', titulo: 'Caudal', sub: 'Todas las lecturas. Amplía con la barra de abajo.' + nota, alto: 280, opcion: () => ({ dataZoom: z(), tooltip: { valueFormatter: (y) => (y == null ? '–' : num(y) + ' l/h') }, xAxis: { type: 'time' }, yAxis: { name: 'l/h' }, series: [linea('Caudal', une('q'), color('agua'), { areaStyle: { color: color('agua'), opacity: .12 }, markLine: umbral(BUENO, `Bueno: ${BUENO}`) })] }), datos: () => ({ cab: ['Instante', 'Caudal l/h', 'Entrada °C', 'Salida °C', 'Potencia W', 'kWh', 'm³', 'Señal dBm'], filas: c.t.map((t, n) => [isoT(t), c.q[n], c.i[n], c.o[n], c.p[n], c.k[n], c.v[n], c.s[n]]).reverse() }) });
    tarjeta(r, { clase: 'c12', titulo: 'Temperatura del agua mientras calienta', sub: 'La distancia entre las dos líneas es el calor que se queda en casa.' + nota, alto: 260, opcion: () => ({ legend: {}, dataZoom: z(), tooltip: { valueFormatter: (y) => (y == null ? '–' : num(y) + ' °C') }, xAxis: { type: 'time' }, yAxis: { name: '°C', scale: true }, series: [linea('Entrada', une('i'), color('ida')), linea('Salida', une('o'), color('vuelta'))] }) });
  }
  if (p === '1B' && b.meses_1b.length) { const m = b.meses_1b; tarjeta(r, { clase: 'c6', titulo: 'Consumo de cada mes', sub: 'Este contador manda sus lecturas de fin de mes: es el único con historial de antes de noviembre.', alto: 240, opcion: () => ({ tooltip: { formatter: ([q]) => `${mesLargo(m[q.dataIndex + 1][0])}<br><b>${num(q.value)} kWh</b><br>marcaba ${num(m[q.dataIndex + 1][1])}` }, xAxis: { type: 'category', data: m.slice(1).map((y) => mesLargo(y[0]).slice(0, 3) + ' ' + y[0].slice(2, 4)) }, yAxis: { name: 'kWh' }, series: [barras('kWh', m.slice(1).map((y, n) => y[1] - m[n][1]), color('barra'))] }), datos: () => ({ cab: ['Mes', 'Lectura a fin de mes', 'kWh del mes'], filas: m.map((y, n) => [y[0], y[1], n ? y[1] - m[n - 1][1] : '']) }) }); }
  if (p === b.piso_casa && b.termostato.length) tarjeta(r, { clase: 'c6', titulo: 'Horas pidiendo calor, según el termostato', sub: 'De las 24 horas, fines de semana incluidos, desde el 30/10.', alto: 260, opcion: () => ({ grid: { left: 62, right: 14, top: 30, bottom: 28 }, tooltip: { formatter: ([q]) => `${diaLargo(b.termostato[q.dataIndex][0])}<br><b>${dur(b.termostato[q.dataIndex][1])}</b>` }, xAxis: { type: 'category', data: b.termostato.map((y) => dia(y[0])) }, yAxis: { axisLabel: { formatter: (y) => dur(y * 60) } }, series: [barras('Horas', b.termostato.map((y) => y[1] / 60), color('barra'))] }), datos: () => ({ cab: ['Día', 'Minutos'], filas: b.termostato }) });
  if (J.length) { const s = document.createElement('section'); s.className = 'carta ' + (p === b.piso_casa ? 'c6' : 'c12'); s.innerHTML = `<h2>Todos los encendidos</h2><p class="sub">${J.length} desde el ${dia(X[0])}. «~» es una hora aproximada.</p><div></div>`; r.append(s);
    tabla(s.lastChild, [{ t: 'Día', v: (y) => y.f, h: (y) => `${diaSem(y.f)} ${dia(y.f)}`, izq: true }, { t: 'Encendió', v: (y) => y.t[0], h: (y) => (y.t[2] & 1 ? 'antes de ' : y.t[2] & 4 ? '~' : '') + hora(y.t[0]) }, { t: 'Apagó', v: (y) => y.t[1], h: (y) => (y.t[2] & 2 ? 'después de ' : y.t[2] & 4 ? '~' : '') + hora(y.t[1]) }, { t: 'Duró', v: (y) => y.t[1] - y.t[0], h: (y) => dur(y.t[1] - y.t[0]) }], J, { orden: 0, alto: 260 }); }
}
