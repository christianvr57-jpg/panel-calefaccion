// Descarga y descifrado (PBKDF2-SHA256 + AES-256-GCM + gzip). La clave nunca sale del navegador.
import { ORIGEN } from './config.js';

let clave = null;
const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

async function bajar(nombre) {
  const r = await fetch(ORIGEN + nombre, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`No se pudo descargar ${nombre} (${r.status})`);
  return r;
}
export const indice = async () => (await bajar('indice.json')).json();

export async function derivar(texto, ind) {
  const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(texto), 'PBKDF2', false, ['deriveKey']);
  clave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(ind.sal), iterations: ind.iteraciones }, m, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return clave;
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

// Recordar: se guarda la clave derivada NO extraíble en IndexedDB (no la contraseña).
const bd = () => new Promise((ok, mal) => {
  const r = indexedDB.open('panel-calefaccion', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('clave');
  r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
});
const pedir = async (modo, f) => { const d = await bd(); return new Promise((ok, mal) => { const r = f(d.transaction('clave', modo).objectStore('clave')); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); };
export const recordar = (sal) => pedir('readwrite', (s) => s.put({ clave, sal }, 'k'));
export const olvidar = () => pedir('readwrite', (s) => s.delete('k'));
export async function recuperar(ind) {
  try { const g = await pedir('readonly', (s) => s.get('k')); if (g?.sal === ind.sal) { clave = g.clave; return true; } } catch { /* sin IndexedDB: se pide la contraseña */ }
  return false;
}
