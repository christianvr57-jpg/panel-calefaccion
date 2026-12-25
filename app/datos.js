// Modelo de datos: junta los meses y calcula lo que enseñan las vistas. Los tiempos son minutos desde el 1/1/2026, hora de España.
export const PISOS = ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B', '3C', '4A', '4B', '4C', '5A', '5B', '5C'];
export const BUENO = 300, MALO = 200, CORTE = 40;
export const CERO = Date.UTC(2026, 0, 1);
const DIA = 1440;
export const D = { pisos: {}, jornadas: [], dias: [], base: null, franjas: [] };

export const ms = (t) => CERO + t * 60000;
export const aFecha = (n) => new Date(CERO + n * DIA * 60000).toISOString().slice(0, 10);
export const aDia = (f) => Math.round((Date.parse(f.slice(0, 10) + 'T00:00Z') - CERO) / (DIA * 60000));
export const aMin = (f) => (Date.parse(f.replace(' ', 'T').slice(0, 16) + 'Z') - CERO) / 60000;
export function ahora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return aMin(`${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`);
}
export const mediana = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
export const media = (a) => { const b = a.filter((x) => x != null); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : null; };
export const suma = (a) => a.reduce((x, y) => x + (y || 0), 0);
export const estadoQ = (q) => (q == null || q <= 0 ? '' : q >= BUENO ? 'bien' : q >= MALO ? 'aviso' : 'mal');
export const nombre = (p) => D.base.quien[p] || '';

export function montar(base, paquetes) {
  D.base = base; D.pisos = {}; D.jornadas = []; D.errores = [];
  for (const x of paquetes) {
    for (const [p, c] of Object.entries(x.pisos)) {
      const d = (D.pisos[p] ??= { t: [], q: [], i: [], o: [], p: [], k: [], v: [], s: [] });
      for (const k in d) for (const y of c[k]) d[k].push(y);
    }
    D.jornadas.push(...x.jornadas); D.errores.push(...x.errores);
  }
  D.jornadas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  D.dias = D.jornadas.map((j) => j.fecha);
  D.total = suma(Object.values(D.pisos).map((c) => c.t.length));
  D.ultima = Math.max(...Object.values(D.pisos).map((c) => c.t.at(-1)));
  porDia(); franjas();
}

/** Resumen de cada piso y día: D.dia[fecha][piso]. */
function porDia() {
  D.dia = {};
  const manual = D.base.series.manual?.at(-1);
  for (const [p, c] of Object.entries(D.pisos)) {
    let ant = null, previa = manual?.kwh[p] ?? null, previaV = manual?.m3[p] ?? null, i = 0;
    while (i < c.t.length) {
      const n = Math.floor(c.t[i] / DIA); let f = i;
      while (f < c.t.length && Math.floor(c.t[f] / DIA) === n) f++;
      const K = [], V = [], on = [];
      for (let x = i; x < f; x++) { if (c.k[x] != null) { K.push(c.k[x]); V.push(c.v[x]); } if (c.q[x] > 0) on.push(x); }
      const j = D.jornadas.find((y) => y.fecha === aFecha(n))?.pisos.find((y) => y.piso === p);
      const r = { n: f - i, desde: c.t[i], hasta: c.t[f - 1], senal: mediana(c.s.slice(i, f)), cifrado: !K.length,
        q: mediana(on.map((x) => c.q[x])), ida: media(on.map((x) => c.i[x])), vuelta: media(on.map((x) => c.o[x])), w: mediana(on.map((x) => c.p[x])),
        minutos: suma((j?.tramos || []).map((t) => t[1] - t[0])), veces: j?.tramos.length || 0 };
      if (K.length) {
        r.k = K.at(-1); r.v = V.at(-1); r.kwh = previa == null ? K.at(-1) - K[0] : K.at(-1) - previa; r.m3 = previaV == null ? 0 : V.at(-1) - previaV;
        r.abarca = ant == null ? 1 : n - ant; ant = n;
        r.noche = previa == null ? 0 : K[0] - previa; previa = K.at(-1); previaV = V.at(-1);
      }
      ((D.dia[aFecha(n)] ??= {}))[p] = r; i = f;
    }
  }
}

/** Franjas de 15 minutos: qué recibía cada piso a la vez. `ida` es la entrada más alta (la que recién enciende aún trae el agua fría del tubo). */
function franjas() {
  const F = new Map();
  for (const [p, c] of Object.entries(D.pisos)) for (let x = 0; x < c.t.length; x++) {
    if (c.q[x] == null) continue;
    const t = Math.floor(c.t[x] / 15) * 15; let f = F.get(t); if (!f) F.set(t, (f = {}));
    (f[p] ??= []).push(x);
  }
  D.franjas = [...F].sort((a, b) => a[0] - b[0]).map(([t, f]) => {
    const on = [];
    for (const [p, X] of Object.entries(f)) { const c = D.pisos[p], q = mediana(X.map((x) => c.q[x])); if (q > 0) { const Y = X.filter((x) => c.q[x] > 0); on.push({ p, q, i: media(Y.map((x) => c.i[x])), o: media(Y.map((x) => c.o[x])), w: media(X.map((x) => c.p[x])) }); } }
    return { t, fecha: aFecha(Math.floor(t / DIA)), oidos: Object.keys(f).length, n: on.length, on, total: suma(on.map((x) => x.q)), kw: suma(on.map((x) => x.w)) / 1000, med: mediana(on.map((x) => x.q)), ida: on.length ? Math.max(...Object.entries(f).flatMap(([p, X]) => X.filter((x) => D.pisos[p].q[x] > 0).map((x) => D.pisos[p].i[x]))) : null, dif: media(on.map((x) => x.i - x.o)), vuelta: media(on.map((x) => x.o)) };
  });
}

/** Última lectura de un piso en un minuto dado, si no tiene más de `max` minutos. */
export function enMomento(p, t, max = 20) {
  const c = D.pisos[p]; if (!c) return null;
  let a = 0, b = c.t.length - 1; if (c.t[0] > t) return null;
  while (a < b) { const m = (a + b + 1) >> 1; c.t[m] <= t ? (a = m) : (b = m - 1); }
  return t - c.t[a] > max ? null : { t: c.t[a], q: c.q[a], i: c.i[a], o: c.o[a], p: c.p[a], k: c.k[a], v: c.v[a], s: c.s[a] };
}

/** Caudal por piso según cuántos calientan a la vez. */
export function porSimultaneos(desde = '2026-12-16', hasta = '9999') {
  const g = {};
  for (const f of D.franjas) if (f.n && f.fecha >= desde && f.fecha <= hasta) { const x = (g[f.n] ??= { n: f.n, q: [], total: [], kw: [], franjas: 0 }); x.franjas++; x.q.push(...f.on.map((y) => y.q)); x.total.push(f.total); x.kw.push(f.kw); }
  return Object.values(g).filter((x) => x.franjas >= 3).map((x) => ({ n: x.n, franjas: x.franjas, q: mediana(x.q), q10: cuantil(x.q, .1), q90: cuantil(x.q, .9), total: mediana(x.total), kw: mediana(x.kw) }));
}
export const cuantil = (a, c) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(c * b.length))]; };

/** Criterio de reparación: con 4 o más pisos, cada uno ≥ 300 l/h. */
export function criterio(dias = 5) {
  const u = D.dias.slice(-dias), F = D.franjas.filter((f) => f.n >= 4 && u.includes(f.fecha)), Q = F.flatMap((f) => f.on.map((x) => x.q));
  return { franjas: F.length, q: mediana(Q), cumplen: Q.length ? Q.filter((q) => q >= BUENO).length / Q.length : null, desde: u[0], hasta: u.at(-1) };
}

export const cuota = (f = aFecha(Math.floor(ahora() / DIA))) => { const [a, m, d] = f.split('-').map(Number); return D.base.cuota_mes * ((a - 2026) * 12 + m - 9 + d / new Date(Date.UTC(a, m, 0)).getUTCDate()); };

/** Consumo de cada piso desde la liquidación. */
export function gasto() {
  const tope = aDia(D.dias.at(-1)) - 7, u7 = D.dias.filter((f) => aDia(f) > tope), b = D.base;
  return PISOS.map((p) => {
    const c = D.pisos[p], k = c ? c.k.findLast((x) => x != null) : null;
    const r = { p, liq: b.liquidacion[p], k, oido: !!c, minutos: 0, dias: 0, q: null };
    if (!c) return { ...r, falta: 'No se oye' };
    r.t = c.t[c.k.findLastIndex((x) => x != null)] ?? c.t.at(-1); r.cifrado = c.k.at(-1) == null; r.senal = mediana(c.s.slice(-80));
    if (k == null) return { ...r, falta: 'Cifrado', t: c.t.at(-1) };
    r.kwh = Math.max(0, k - r.liq); r.eur = r.kwh * b.precio_kwh; r.total = r.eur + cuota();
    r.m3 = c.v.findLast((x) => x != null);
    const X = D.dias.map((f) => D.dia[f]?.[p]).filter(Boolean);
    
    r.semana = r.cifrado ? null : suma(u7.map((f) => D.dia[f]?.[p]?.kwh)); r.hoy = D.dia[D.dias.at(-1)]?.[p]?.kwh ?? null; r.periodo = suma(X.map((x) => x.kwh));
    r.minutos = suma(X.map((x) => x.minutos)); r.dias = X.filter((x) => x.minutos > 0).length; r.sinCaudal = c.q.every((x) => x == null);
    const on = []; for (let i = 0; i < c.t.length; i++) if (c.q[i] > 0) on.push(i);
    if (on.length) { r.q = mediana(on.map((i) => c.q[i])); r.ida = media(on.map((i) => c.i[i])); r.vuelta = media(on.map((i) => c.o[i])); r.w = mediana(on.map((i) => c.p[i])); }
    return r;
  });
}

/** kWh de todo el edificio por día con lecturas; `cubre` = días de calendario que abarca (los lunes traen el fin de semana). */
export function edificioPorDia() {
  return D.dias.map((f, i) => { const X = Object.values(D.dia[f] || {}); return { fecha: f, kwh: suma(X.map((x) => x.kwh)), diario: suma(X.map((x) => (x.kwh || 0) / (x.abarca || 1))), noche: suma(X.map((x) => x.noche)), minutos: suma(X.map((x) => x.minutos)), pisos: X.filter((x) => x.minutos > 0).length, cubre: i ? aDia(f) - aDia(D.dias[i - 1]) : 1, oidos: X.filter((x) => !x.cifrado).length }; });
}
