// De dónde se leen los datos cifrados. En local, de ./datos/; publicada, de la rama `datos` del repositorio.
export const REPO = 'christianvr57-jpg/panel-calefaccion';
export const ORIGEN = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'datos/' : `https://raw.githubusercontent.com/${REPO}/datos/`;
