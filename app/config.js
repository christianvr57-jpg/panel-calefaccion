// De dónde se leen los datos cifrados. En local, de ./datos/; publicada, de las ramas `hoy`, `datos` y `fotos` del repositorio.
const REPO = 'christianvr57-jpg/panel-calefaccion', LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const donde = (n) => (LOCAL ? 'datos/' : `https://raw.githubusercontent.com/${REPO}/${n === 'hoy.bin' ? 'hoy' : n.startsWith('foto-') ? 'fotos' : 'datos'}/`) + n;
