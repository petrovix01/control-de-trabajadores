/* ============================================================
   validaciones.js — Validación de cédula ÚNICA en Firestore.
   Se engancha al formulario #registroForm SIN modificar el JS
   existente: intercepta el submit en fase de captura, valida,
   y solo deja continuar si la cédula no existe.
   ============================================================ */
(function () {
  if (typeof firebase === 'undefined') return;
  const db = firebase.firestore();

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registroForm');
    if (!form) return;

    // Fase de captura: corre ANTES que el listener original
    form.addEventListener('submit', async (e) => {
      const cedulaInput = form.querySelector('[name="cedula"]');
      const cedula = (cedulaInput?.value || '').trim();
      if (!cedula) return;

      // Si estamos editando un trabajador existente, no validar duplicado
      const editId = new URLSearchParams(location.search).get('edit');
      if (editId) return;

      // Bloqueamos el flujo original mientras consultamos
      e.preventDefault();
      e.stopImmediatePropagation();

      try {
        const snap = await db.collection('trabajadores')
          .where('cedula', '==', cedula).limit(1).get();

        if (!snap.empty) {
          const existente = snap.docs[0];
          mostrarModalDuplicado(existente.id, existente.data());
          return;
        }

        // No existe → re-disparar submit dejando pasar al listener original
        form.dataset.cedulaValidada = '1';
        form.submit();
      } catch (err) {
        alert('Error validando cédula: ' + err.message);
      }
    }, true); // ← captura
  });

  function mostrarModalDuplicado(id, data) {
    const html = `
      <div id="dupModal" style="position:fixed;inset:0;background:rgba(0,0,0,.55);
        display:flex;align-items:center;justify-content:center;z-index:9999">
        <div style="background:#fff;border-radius:14px;padding:24px;max-width:420px;width:90%">
          <h3 style="margin:0 0 8px;color:#c0392b">❌ Cédula ya registrada</h3>
          <p>Ya existe un trabajador con esta cédula:</p>
          <div style="background:#f7f9fc;border-radius:10px;padding:12px;margin:10px 0">
            <b>${data.nombres || ''}</b><br>
            <small>CC ${data.cedula || ''} · ${data.cargo || ''}</small>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
            <button class="btn btn-secondary" id="dupCancel">Cancelar</button>
            <a class="btn" href="expediente.html?id=${id}">Ver trabajador existente</a>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
    document.getElementById('dupCancel').addEventListener('click', () =>
      document.getElementById('dupModal').remove());
  }
})();
