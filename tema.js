let tema = ''; try { tema = localStorage.getItem('tema'); } catch { /* sin permiso para guardar */ }
document.documentElement.dataset.tema = tema || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
// Si a los 25 segundos no ha arrancado, se dice en vez de dejar la página en «Cargando».
setTimeout(() => { const a = document.getElementById('aviso'); if (a && a.textContent.startsWith('Cargando')) a.textContent = 'Está tardando demasiado. Comprueba la conexión y recarga; si sigue igual, actualiza el navegador o prueba con otro.'; }, 25000);
