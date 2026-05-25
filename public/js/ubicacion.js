/* ============================================================
   ubicacion.js — Página pública para que un trabajador registre
   su ubicación GPS (Campo / Oficina). Requiere link con ?id=xxx
   ============================================================ */
(function () {
  const db = firebase.firestore();
  const params = new URLSearchParams(location.search);
  const linkId = params.get('id') || '';

  // Validación mínima: el link debe traer id (token de invitación)
  if (!linkId) {
    document.body.innerHTML =
      '<div class="ubic-card"><h2>❌ Enlace inválido</h2>' +
      '<p>Solicita al administrador un enlace válido de registro de ubicación.</p></div>';
    return;
  }

  let trabajadorSel = null;   // { id, nombres, cedula }
  let coords = null;           // { lat, lng, dir }
  let tipo = null;             // 'Campo' | 'Oficina'
  let guardando = false;       // evita registros duplicados simultáneos

  const $ = id => document.getElementById(id);

  // ---------- Paso 1: Búsqueda de trabajadores ----------
  const buscar = $('buscarTrab');
  const resultados = $('resultadosTrab');
  let cacheTrabs = [];

  // Carga inicial de trabajadores (se filtra en cliente)
  safeGet(db.collection('trabajadores').orderBy('nombres').limit(500))
    .then(snap => {
      cacheTrabs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      pintarLista('');
    })
    .catch(e => resultados.innerHTML = '<p class="err-msg">Error: ' + e.message + '</p>');

  buscar.addEventListener('input', () => pintarLista(buscar.value.trim().toLowerCase()));

  function pintarLista(q) {
    const lista = !q ? cacheTrabs.slice(0, 30) :
      cacheTrabs.filter(t =>
        (t.nombres || '').toLowerCase().includes(q) ||
        (t.cedula || '').toLowerCase().includes(q)
      ).slice(0, 30);

    resultados.innerHTML = lista.length === 0
      ? '<p class="muted">Sin resultados</p>'
      : lista.map(t =>
        `<div class="result-item" data-id="${t.id}">
             <b>${t.nombres || '(sin nombre)'}</b><br>
             <small class="muted">CC ${t.cedula || '—'} · ${t.cargo || ''}</small>
           </div>`).join('');

    resultados.querySelectorAll('.result-item').forEach(el => {
      el.addEventListener('click', () => {
        const t = cacheTrabs.find(x => x.id === el.dataset.id);
        seleccionar(t);
      });
    });
  }

  function seleccionar(t) {
    trabajadorSel = t;
    $('paso1').classList.add('hidden');
    $('paso2').classList.remove('hidden');
    $('trabSelNombre').textContent = t.nombres || '(sin nombre)';
    $('trabSelCedula').textContent = 'CC ' + (t.cedula || '—');
  }

  // ---------- Paso 2: Tipo + GPS ----------
  document.querySelectorAll('[data-tipo]').forEach(b => {
    b.addEventListener('click', () => {
      tipo = b.dataset.tipo;
      $('iTipo').textContent = tipo;
      $('gpsBox').classList.remove('hidden');
      capturarGPS();
    });
  });

  function capturarGPS() {
    $('btnGuardar').disabled = true;
    msg('📡 Obteniendo ubicación GPS... (puede tardar unos segundos)', 'info');

    if (!navigator.geolocation) {
      return msg('❌ Tu navegador no soporta GPS.', 'err');
    }

    // Intento 1: alta precisión con timeout generoso
    navigator.geolocation.getCurrentPosition(
      onGPSOk,
      err => {
        // Si falla alta precisión, reintenta con baja precisión
        console.warn('GPS alta precisión falló:', err.message, '— reintentando...');
        msg('⏳ Reintentando con GPS estándar...', 'info');
        navigator.geolocation.getCurrentPosition(
          onGPSOk,
          errFinal => {
            const msgs = {
              1: '❌ Permiso de GPS denegado. Activa el permiso de ubicación en tu navegador.',
              2: '❌ No se pudo obtener el GPS. Asegúrate de estar al aire libre o cerca de una ventana.',
              3: '❌ El GPS tardó demasiado. Toca de nuevo el botón de tipo de registro para reintentar.'
            };
            msg(msgs[errFinal.code] || '❌ Error GPS: ' + errFinal.message, 'err');
            $('btnGuardar').disabled = true;
          },
          // Segundo intento: sin alta precisión, sin timeout (espera indefinida)
          { enableHighAccuracy: false, timeout: 30000, maximumAge: 60000 }
        );
      },
      // Primer intento: alta precisión, 25 segundos
      { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 }
    );
  }

  async function onGPSOk(pos) {
    const { latitude: lat, longitude: lng } = pos.coords;
    const now = new Date();
    $('iFecha').textContent = now.toLocaleDateString('es-CO');
    $('iHora').textContent = now.toLocaleTimeString('es-CO');
    $('iLat').textContent = lat.toFixed(6);
    $('iLng').textContent = lng.toFixed(6);
    $('iDir').textContent = 'Buscando dirección...';

    // Mapa embebido (OpenStreetMap, sin API key, funciona offline si ya se cargó)
    $('miniMap').innerHTML =
      `<iframe width="100%" height="200" frameborder="0" style="border-radius:10px"
         src="https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.003}%2C${lat - 0.002}%2C${lng + 0.003}%2C${lat + 0.002}&layer=mapnik&marker=${lat}%2C${lng}"></iframe>`;

    // Geocodificación inversa — solo si hay internet
    let direccion = '';
    if (navigator.onLine) {
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
          { signal: AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined }
        );
        const j = await r.json();
        direccion = j.display_name || '';
      } catch (e) {
        direccion = '';
      }
    }

    $('iDir').textContent = direccion || `${lat.toFixed(5)}, ${lng.toFixed(5)} (sin internet)`;

    coords = { lat, lng, dir: direccion || `Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}` };
    $('btnGuardar').disabled = false;
    msg('✅ Ubicación capturada. Revisa los datos y guarda.', 'ok');
  }

  // ---------- Guardar ----------
  $('btnGuardar').addEventListener('click', async () => {
    if (guardando) return;          // evita doble click / duplicados
    if (!trabajadorSel || !coords || !tipo) return;
    guardando = true;
    $('btnGuardar').disabled = true;

    const now = new Date();
    const doc = {
      trabajadorId: trabajadorSel.id,
      nombreTrabajador: trabajadorSel.nombres || '',
      cedula: trabajadorSel.cedula || '',
      fecha: now.toISOString().slice(0, 10),
      hora: now.toTimeString().slice(0, 8),
      tipo,
      latitud: coords.lat,
      longitud: coords.lng,
      direccion: coords.dir,
      linkId,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      await db.collection('ubicaciones').add(doc);

      if (navigator.onLine) {
        msg('✅ Ubicación guardada correctamente en la nube.', 'ok');
      } else {
        msg('💾 Guardado sin internet. Se enviará automáticamente cuando vuelva la conexión.', 'ok');
      }

      setTimeout(() => location.reload(), 2500);
    } catch (e) {
      guardando = false;
      $('btnGuardar').disabled = false;
      msg('❌ Error al guardar: ' + e.message, 'err');
    }
  });

  function msg(txt, tipo) {
    const cls = tipo === 'ok' ? 'ok-msg' : tipo === 'err' ? 'err-msg' : 'ok-msg';
    $('msgBox').innerHTML = `<div class="${cls}">${txt}</div>`;
  }
})();