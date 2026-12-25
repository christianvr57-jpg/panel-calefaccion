// Esquema de la instalación en SVG. Las posiciones son de dibujo, no a escala.
import { esc, num } from './util.js';

export function esquema(E, sel, vivo) {
  const e = (id) => E.find((x) => x.id === id);
  const lin = (t, d) => t.map((x, i) => `<tspan x="${d}" dy="${i ? 17 : 0}">${esc(x)}</tspan>`).join('');
  const eq = (id, x, y, w, h, tit, sub = [], extra = '', rx = 8) => `<g class="eq ${sel === id ? 'elegido' : ''}" data-e="${id}" tabindex="0" role="button" aria-label="${esc(e(id).nombre)}"><rect class="caja" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>${extra}<text x="${x + w / 2}" y="${y + h / 2 + 5 - (sub.length + tit.length - 1) * 8.5}" text-anchor="middle" font-weight="650">${lin(tit, x + w / 2)}</text>${sub.length ? `<text class="p" x="${x + w / 2}" y="${y + h / 2 + 5 - (sub.length + tit.length - 1) * 8.5 + tit.length * 17}" text-anchor="middle">${lin(sub, x + w / 2)}</text>` : ''}<circle class="marca-${e(id).estado}" cx="${x + w - 11}" cy="${y + 11}" r="5.5"/></g>`;
  const tubo = (c, d, lento = '') => `<path class="tubo ${c}" d="${d}"/><path class="corre ${lento}" d="${d}"/>`;
  const filtro = (id, x, y, n) => `<g class="eq ${sel === id ? 'elegido' : ''}" data-e="${id}" tabindex="0" role="button" aria-label="${esc(e(id).nombre)}"><rect class="caja" x="${x - 32}" y="${y - 24}" width="64" height="62" rx="8"/><path d="M${x - 20} ${y}H${x + 20}M${x} ${y}l17 23" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/><text class="p" x="${x}" y="${y + 56}" text-anchor="middle">${n}</text><circle class="marca-${e(id).estado}" cx="${x + 22}" cy="${y - 14}" r="5.5"/></g>`;
  const pisos = [5, 4, 3, 2, 1].map((n, i) => `<rect x="838" y="${196 + i * 38}" width="124" height="32" rx="4" fill="var(--carta2)" stroke="var(--linea)"/><text class="p" x="900" y="${217 + i * 38}" text-anchor="middle">${n}.º A, B y C</text>`).join('');
  return `<svg class="esquema" viewBox="0 0 1000 640" role="group" aria-label="Esquema de la instalación">
  <rect class="zona" x="8" y="8" width="984" height="128" rx="10"/><text class="p" x="22" y="30">Cubierta</text>
  <rect class="zona" x="8" y="152" width="790" height="480" rx="10"/><text class="p" x="786" y="174" text-anchor="end">Sala de máquinas</text>
  <text class="p" x="838" y="184">Viviendas</text>
  ${tubo('c', 'M250 108V210')}${tubo('c', 'M250 250V300H150V330')}${tubo('c', 'M290 230H440V290')}
  ${tubo('f', 'M100 330V108', 'lento')}${tubo('f', 'M400 410V480H60V108', 'lento')}
  ${tubo('c', 'M480 320H760V212H838')}${tubo('f', 'M838 372H776V540H440V410', 'lento')}
  ${eq('bc', 40, 42, 250, 66, ['Bombas de calor'], ['2 × 30 kW'])}
  ${eq('control', 330, 48, 150, 54, ['Control'], ['Sitio sin confirmar'])}
  ${eq('v3', 205, 208, 90, 46, ['3 vías'])}
  ${eq('acs', 80, 330, 150, 120, ['Agua caliente'], ['2 × 750 litros', 'para las duchas'], '', 18)}
  ${eq('bomba-acs', 80, 520, 150, 50, ['Bomba pequeña'], ['SB-50XA'])}<path d="M155 520V450" stroke="var(--ida)" stroke-width="5" stroke-dasharray="4 5" fill="none"/>
  ${eq('inercia', 372, 282, 116, 134, ['Depósito', 'azul'], ['260 litros'], '', 18)}
  ${filtro('filtro-ida', 540, 320, 'Filtro de ida')}
  <g class="eq ${sel === 'bomba' ? 'elegido' : ''}" data-e="bomba" tabindex="0" role="button" aria-label="Bomba roja"><circle class="caja" cx="632" cy="320" r="36"/><path d="M617 300l32 20-32 20z" fill="var(--q-mal)"/><text class="p" x="632" y="376" text-anchor="middle">Bomba roja</text><circle class="marca-${e('bomba').estado}" cx="658" cy="294" r="5.5"/></g>
  ${eq('puente', 566, 206, 132, 50, ['Puente'], ['Reloj: 3,2 bar'])}<path d="M586 256V290M678 256V290" stroke="var(--tinta3)" stroke-width="4" fill="none"/>
  <g class="eq ${sel === 'antirretorno' ? 'elegido' : ''}" data-e="antirretorno" tabindex="0" role="button" aria-label="Pieza azul"><rect class="caja" x="700" y="298" width="30" height="44" rx="5"/><rect x="708" y="304" width="14" height="32" rx="3" fill="var(--vuelta)"/><text class="p" x="715" y="362" text-anchor="middle">Pieza azul</text><circle class="marca-${e('antirretorno').estado}" cx="728" cy="296" r="5.5"/></g>
  ${filtro('filtro-vuelta', 560, 540, 'Filtro de vuelta')}
  ${eq('vaso', 264, 330, 88, 84, ['Vaso de', 'expansión'], ['140 l'], '', 30)}<path d="M352 372H372" stroke="var(--tinta3)" stroke-width="5"/>
  ${eq('llenado', 268, 520, 130, 50, ['Llenado'], ['2,68 m³'])}<path d="M333 520V446H384V416" stroke="var(--tinta3)" stroke-width="5" fill="none"/>
  ${eq('montantes', 640, 430, 118, 60, ['Tuberías'], ['a los pisos'])}
  ${pisos}
  ${eq('contadores', 838, 396, 124, 44, ['Contadores'])}${eq('radiadores', 838, 452, 124, 44, ['Radiadores'])}
  <text class="vivo" x="838" y="536" fill="var(--tinta)">${vivo.n ? `${num(vivo.q)} l/h` : 'Sin caudal'}</text><text class="p" x="838" y="556">${vivo.n ? `hacia ${vivo.n} ${vivo.n > 1 ? 'pisos' : 'piso'}` : 'nadie calienta'}</text><text class="p" x="838" y="574">a las ${vivo.hora.split(' ')[1]} del ${vivo.hora.split(' ')[0]}</text>
  <text class="vivo" x="744" y="272" text-anchor="end" style="fill:var(--ida)">${num(vivo.i)} °C</text><text class="vivo" x="690" y="526" text-anchor="end" style="fill:var(--vuelta)">${num(vivo.o)} °C</text>
  </svg>`;
}
