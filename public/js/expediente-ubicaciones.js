/* ============================================================
   expediente-ubicaciones.js — Añade la sección
   "Historial de ubicaciones" al expediente del trabajador,
   sin tocar el código existente del expediente.
   Se carga en expediente.html?id=<trabajadorId>
   ============================================================ */
(function () {
  const db = firebase.firestore();
  const id = new URLSearchParams(location.search).get('id');
  if (!id) return;

  // Espera un instante a que el contenido del expediente original se pinte,
  // luego añade la sección al final del contenedor.
  function montar() {
    const cont = document.getElementById('expedienteContainer');
    if (!cont) return setTimeout(montar, 300);

    const wrap = document.createElement('div');
    wrap.style.cssText = 'margin-top:24px;padding:18px;background:#fff;border-radius:12px;' +
                         'box-shadow:0 4px 12px rgba(0,0,0,.06)';
    wrap.innerHTML = `
      <h3 style="margin:0 0 12px">📍 Historial de ubicaciones</h3>
      <div id="ubicHist">Cargando...</div>`;
    cont.appendChild(wrap);
    cargar();
  }

  async function cargar() {
    const box = document.getElementById('ubicHist');
    try {
      const snap = await db.collection('ubicaciones')
        .where('trabajadorId', '==', id)
        .orderBy('timestamp', 'desc')
        .limit(200).get();

      if (snap.empty) {
        box.innerHTML = '<p class="muted">Aún no hay ubicaciones registradas.</p>';
        return;
      }

      box.innerHTML = `
        <div class="table-wrap"><table>
          <thead><tr>
            <th>Fecha</th><th>Hora</th><th>Tipo</th>
            <th>Dirección</th><th>Coordenadas</th><th>Mapa</th>
          </tr></thead>
          <tbody>
            ${snap.docs.map(d => {
              const r = d.data();
              const ind = r.tipo === 'Oficina' ? '🟢' : r.tipo === 'Campo' ? '🟡' : '🔴';
              const url = `https://maps.google.com/?q=${r.latitud},${r.longitud}`;
              return `<tr>
                <td>${r.fecha || ''}</td>
                <td>${r.hora || ''}</td>
                <td>${ind} ${r.tipo || ''}</td>
                <td>${r.direccion || ''}</td>
                <td>${(+r.latitud).toFixed(5)}, ${(+r.longitud).toFixed(5)}</td>
                <td><a class="btn btn-secondary" target="_blank" href="${url}">Ver mapa</a></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>`;
    } catch (e) {
      box.innerHTML = '<p class="error">Error: ' + e.message + '</p>';
    }
  }

  document.addEventListener('DOMContentLoaded', montar);
})();
