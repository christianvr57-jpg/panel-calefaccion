// Descarga y descifrado (AES-256-GCM + gzip). La clave va en el enlace, detrás de «~»: esa parte de la dirección no se envía a ningún servidor.
import { ORIGEN } from './config.js';

let clave = null;
const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

async function bajar(nombre) {
  const r = await fetch(ORIGEN + nombre, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`No se pudo descargar ${nombre} (${r.status})`);
  return r;
}
export const indice = async () => (await bajar('indice.json')).json();

/** Prepara la clave que trae el enlace (32 bytes en base64url). */
export async function usar(texto) {
  clave = await crypto.subtle.importKey('raw', b64(texto.replace(/-/g, '+').replace(/_/g, '/')), 'AES-GCM', false, ['decrypt']);
}
async function descifrar(nombre) {
  const b = new Uint8Array(await (await bajar(nombre)).arrayBuffer());
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, clave, b.slice(12));
}
export async function abrir(nombre) {
  const claro = new Blob([await descifrar(nombre)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(claro).json();
}
const fotos = new Map();
export function foto(id) {
  if (!fotos.has(id)) fotos.set(id, descifrar(`foto-${id}.bin`).then((b) => URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }))));
  return fotos.get(id);
}
