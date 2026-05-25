/* ============================================================
   ubicaciones.js — Panel administrativo de ubicaciones.
   Protegido por sesión de admin (auth.js).
   ============================================================ */
(function () {
  const db = firebase.firestore();

  // Espera a sesión activa antes de cargar (auth.js redirige si no hay)
  firebase.auth().onAuthStateChanged(async user => {
    if (!user) { location.href = 'login.html'; return; }
    if (window.dbReady) await window.dbReady;
    init();
  });

  function init() {
    const hoy = new Date().toISOString().slice(0, 10);
    document.getElementById('fFecha').value = hoy;

    document.getElementById('btnFiltrar').addEventListener('click', cargar);
    document.getElementById('btnLimpiar').addEventListener('click', () => {
      document.getElementById('fFecha').value = '';
      document.getElementById('fTrab').value = '';
      document.getElementById('fTipo').value = '';
      cargar();
    });

    // Generar enlace único para compartir
    document.getElementById('genLinkUbic').addEventListener('click', () => {
      const token = 'ubic-' + Math.random().toString(36).slice(2, 10) +
        Date.now().toString(36);
      const url = location.origin + location.pathname.replace(/[^/]*$/, '') +
        'ubicacion.html?id=' + token;
      const box = document.getElementById('linkUbicBox');
      box.classList.remove('hidden');
      box.innerHTML =
        `<div class="stat-card">
           <div class="label">Enlace generado (compártelo con los trabajadores)</div>
           <input style="width:100%;padding:10px;margin-top:6px" value="${url}" readonly
             onclick="this.select()">
         </div>`;
    });

    cargar();
  }

  async function cargar() {
    const tbody = document.querySelector('#ubicTable tbody');
    tbody.innerHTML = '<tr><td colspan="7">Cargando...</td></tr>';

    let q = db.collection('ubicaciones').orderBy('timestamp', 'desc').limit(500);
    try {
      const snap = await safeGet(q);
      let regs = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Filtros locales
      const fFecha = document.getElementById('fFecha').value;
      const fTrab = document.getElementById('fTrab').value.trim().toLowerCase();
      const fTipo = document.getElementById('fTipo').value;
      if (fFecha) regs = regs.filter(r => r.fecha === fFecha);
      if (fTipo) regs = regs.filter(r => r.tipo === fTipo);
      if (fTrab) regs = regs.filter(r =>
        (r.nombreTrabajador || '').toLowerCase().includes(fTrab) ||
        (r.cedula || '').toLowerCase().includes(fTrab)
      );

      // Estadísticas (siempre referidas al filtro de fecha activo o "hoy")
      const refDate = fFecha || new Date().toISOString().slice(0, 10);
      const delDia = regs.filter(r => r.fecha === refDate);
      document.getElementById('stHoy').textContent = delDia.length;
      const ofIds = new Set(delDia.filter(r => r.tipo === 'Oficina').map(r => r.trabajadorId));
      const caIds = new Set(delDia.filter(r => r.tipo === 'Campo').map(r => r.trabajadorId));
      document.getElementById('stOf').textContent = ofIds.size;
      document.getElementById('stCa').textContent = caIds.size;

      // "Sin registro": trabajadores totales menos quienes registraron hoy
      const totalTrabs = await safeGet(db.collection('trabajadores'));
      const conRegistro = new Set(delDia.map(r => r.trabajadorId));
      document.getElementById('stSin').textContent =
        Math.max(0, totalTrabs.size - conRegistro.size);

      tbody.innerHTML = regs.length === 0
        ? '<tr><td colspan="7">Sin registros</td></tr>'
        : regs.map(r => {
          const ind = r.tipo === 'Oficina' ? '🟢' : r.tipo === 'Campo' ? '🟡' : '🔴';
          const mapUrl = `https://maps.google.com/?q=${r.latitud},${r.longitud}`;
          return `<tr>
              <td>${r.fecha || ''}</td>
              <td>${r.hora || ''}</td>
              <td>${r.nombreTrabajador || ''}<br><small class="muted">${r.cedula || ''}</small></td>
              <td>${ind} ${r.tipo || ''}</td>
              <td>${r.direccion || ''}</td>
              <td>${(+r.latitud).toFixed(5)}, ${(+r.longitud).toFixed(5)}</td>
              <td><a class="btn btn-secondary" target="_blank" href="${mapUrl}">Ver mapa</a></td>
            </tr>`;
        }).join('');
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="7">Error: ' + e.message + '</td></tr>';
    }
  }
})();