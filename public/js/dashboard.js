// ============================================================
// DASHBOARD ADMINISTRATIVO
// Lista, busca, edita, elimina y exporta trabajadores.
// ============================================================

let allWorkers = [];

document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("workersTable")) return;
  requireAuth();

  document.getElementById("logoutBtn")?.addEventListener("click", logoutAdmin);

  document.getElementById("searchInput")?.addEventListener("input", (e) => {
    renderWorkers(filterWorkers(e.target.value));
  });

  document.getElementById("exportBtn")?.addEventListener("click", exportToExcel);

  document.getElementById("generateLinkBtn")?.addEventListener("click", () => {
    const id = generateInviteId();
    const url = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, "")}registro.html?id=${id}`;
    const box = document.getElementById("inviteLinkBox");
    box.innerHTML = `<input readonly value="${url}" /> <button onclick="navigator.clipboard.writeText('${url}'); toast('Enlace copiado','success')">Copiar</button>`;
    box.classList.remove("hidden");
  });

  // Inyectar modal de edición en el body
  injectEditModal();

  // Esperar persistencia antes de conectar el listener
  (async () => {
    if (window.dbReady) await window.dbReady;
    db.collection(WORKERS_COLLECTION)
      .orderBy("fechaRegistro", "desc")
      .onSnapshot(snap => {
        allWorkers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        updateStats();
        const q = document.getElementById("searchInput")?.value || "";
        renderWorkers(filterWorkers(q));
      });
  })();
});

// ─────────────────────────────────────────────
// MODAL DE EDICIÓN
// ─────────────────────────────────────────────

function injectEditModal() {
  const modal = document.createElement("div");
  modal.id = "editModal";
  modal.style.cssText = `
    display:none; position:fixed; inset:0; background:rgba(0,0,0,.5);
    z-index:1000; align-items:center; justify-content:center; padding:16px;
  `;
  modal.innerHTML = `
    <div style="background:#fff; border-radius:12px; width:100%; max-width:540px;
                max-height:90vh; overflow-y:auto; padding:28px; position:relative;">
      <button onclick="closeEditModal()" style="position:absolute;top:14px;right:16px;
        background:none;border:none;font-size:22px;cursor:pointer;color:#666">✕</button>
      <h2 style="margin:0 0 20px">✏️ Editar trabajador</h2>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">

        <div style="grid-column:1/-1">
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Nombres completos *</label>
          <input id="edit_nombres" style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Cédula *</label>
          <input id="edit_cedula" style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Lugar de expedición</label>
          <input id="edit_lugarExpedicion" style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Fecha de expedición de cédula</label>
          <input id="edit_fechaExpedicion" type="date" style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Cargo</label>
          <input id="edit_cargo" style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Contacto de emergencia</label>
          <input id="edit_contactoEmergencia" placeholder="Nombre y teléfono"
            style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Estado</label>
          <select id="edit_estado" style="width:100%;padding:9px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box">
            <option value="Activo">🟢 Activo</option>
            <option value="Inactivo">🔴 Inactivo</option>
          </select>
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Nueva foto (opcional)</label>
          <input id="edit_foto" type="file" accept="image/*"
            style="width:100%;padding:6px;border:1px solid #ddd;border-radius:8px;font-size:13px;box-sizing:border-box">
          <img id="edit_fotoPreview" style="margin-top:8px;width:72px;height:72px;object-fit:cover;border-radius:8px;display:none">
        </div>

        <div>
          <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Nueva firma (opcional)</label>
          <input id="edit_firma" type="file" accept="image/*"
            style="width:100%;padding:6px;border:1px solid #ddd;border-radius:8px;font-size:13px;box-sizing:border-box">
          <img id="edit_firmaPreview" style="margin-top:8px;max-width:140px;max-height:60px;object-fit:contain;border:1px solid #eee;border-radius:6px;display:none">
        </div>

      </div>

      <div style="margin-top:22px;display:flex;gap:10px;justify-content:flex-end">
        <button onclick="closeEditModal()"
          style="padding:9px 20px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer;font-size:14px">
          Cancelar
        </button>
        <button id="editSaveBtn" onclick="saveEditWorker()"
          style="padding:9px 24px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;font-size:14px">
          💾 Guardar cambios
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Preview de imágenes al seleccionarlas
  document.getElementById("edit_foto").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const prev = document.getElementById("edit_fotoPreview");
    prev.src = URL.createObjectURL(file);
    prev.style.display = "block";
  });

  document.getElementById("edit_firma").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const prev = document.getElementById("edit_firmaPreview");
    prev.src = URL.createObjectURL(file);
    prev.style.display = "block";
  });

  // Cerrar al hacer clic fuera del modal
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeEditModal();
  });
}

let _editingId = null;

function openEditModal(id) {
  const w = allWorkers.find(x => x.id === id);
  if (!w) return;
  _editingId = id;

  document.getElementById("edit_nombres").value = w.nombres || "";
  document.getElementById("edit_cedula").value = w.cedula || "";
  document.getElementById("edit_lugarExpedicion").value = w.lugarExpedicion || "";
  document.getElementById("edit_fechaExpedicion").value = w.fechaExpedicion || "";
  document.getElementById("edit_cargo").value = w.cargo || "";
  document.getElementById("edit_contactoEmergencia").value = w.contactoEmergencia || "";
  document.getElementById("edit_estado").value = w.estado || "Activo";

  // Mostrar foto/firma actuales como preview
  const fotoPreview = document.getElementById("edit_fotoPreview");
  if (w.fotoUrl) {
    fotoPreview.src = w.fotoUrl;
    fotoPreview.style.display = "block";
  } else {
    fotoPreview.style.display = "none";
  }

  const firmaPreview = document.getElementById("edit_firmaPreview");
  if (w.firmaUrl) {
    firmaPreview.src = w.firmaUrl;
    firmaPreview.style.display = "block";
  } else {
    firmaPreview.style.display = "none";
  }

  // Limpiar inputs de archivo
  document.getElementById("edit_foto").value = "";
  document.getElementById("edit_firma").value = "";

  const modal = document.getElementById("editModal");
  modal.style.display = "flex";
  document.body.style.overflow = "hidden";
}

function closeEditModal() {
  document.getElementById("editModal").style.display = "none";
  document.body.style.overflow = "";
  _editingId = null;
}

async function saveEditWorker() {
  if (!_editingId) return;
  const w = allWorkers.find(x => x.id === _editingId);
  if (!w) return;

  const btn = document.getElementById("editSaveBtn");
  btn.disabled = true;
  btn.textContent = "Guardando...";

  try {
    const nombres = document.getElementById("edit_nombres").value.trim();
    const cedula = document.getElementById("edit_cedula").value.trim();
    const lugarExpedicion = document.getElementById("edit_lugarExpedicion").value.trim();
    const fechaExpedicion = document.getElementById("edit_fechaExpedicion").value || "";
    const cargo = document.getElementById("edit_cargo").value.trim();
    const contactoEmergencia = document.getElementById("edit_contactoEmergencia").value.trim();
    const estado = document.getElementById("edit_estado").value;

    if (!nombres || !cedula) throw new Error("Nombres y cédula son obligatorios.");

    const updates = {
      nombres, cedula, lugarExpedicion, fechaExpedicion,
      cargo, contactoEmergencia, estado,
      historial: firebase.firestore.FieldValue.arrayUnion({
        fecha: new Date().toISOString(),
        accion: "Datos editados por administrador",
        estado
      })
    };

    // Si eligió nueva foto, comprimirla y guardar
    const fotoFile = document.getElementById("edit_foto").files[0];
    if (fotoFile) {
      updates.fotoUrl = await uploadFile(fotoFile, `fotos/${cedula}_${Date.now()}`);
    }

    // Si eligió nueva firma, comprimirla y guardar
    const firmaFile = document.getElementById("edit_firma").files[0];
    if (firmaFile) {
      updates.firmaUrl = await uploadFile(firmaFile, `firmas/${cedula}_${Date.now()}`);
    }

    await db.collection(WORKERS_COLLECTION).doc(_editingId).update(updates);
    toast("Trabajador actualizado correctamente", "success");
    closeEditModal();
  } catch (err) {
    toast("Error: " + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "💾 Guardar cambios";
  }
}

// ─────────────────────────────────────────────
// RESTO DEL DASHBOARD (sin cambios)
// ─────────────────────────────────────────────

function filterWorkers(query) {
  const q = query.toLowerCase().trim();
  if (!q) return allWorkers;
  return allWorkers.filter(w =>
    (w.nombres || "").toLowerCase().includes(q) ||
    (w.cedula || "").toLowerCase().includes(q) ||
    (w.cargo || "").toLowerCase().includes(q)
  );
}

function updateStats() {
  const total = allWorkers.length;
  const activos = allWorkers.filter(w => w.estado === "Activo").length;
  const inactivos = total - activos;
  document.getElementById("statTotal").textContent = total;
  document.getElementById("statActivos").textContent = activos;
  document.getElementById("statInactivos").textContent = inactivos;
}

function renderWorkers(list) {
  const tbody = document.querySelector("#workersTable tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty">Sin resultados</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(w => `
    <tr>
      <td><img class="avatar" src="${w.fotoUrl || 'https://via.placeholder.com/48?text=%20'}" alt="${w.nombres}"></td>
      <td>${w.nombres || ''}</td>
      <td>${w.cedula || ''}</td>
      <td>${w.cargo || ''}</td>
      <td><span class="badge ${w.estado === 'Activo' ? 'badge-green' : 'badge-red'}">
        ${w.estado === 'Activo' ? '🟢' : '🔴'} ${w.estado || 'Activo'}
      </span></td>
      <td>${formatDate(w.fechaRegistro)}</td>
      <td class="actions">
        <a class="btn btn-sm" href="expediente.html?id=${w.id}">Ver</a>
        <button class="btn btn-sm btn-warn" onclick="toggleEstado('${w.id}','${w.estado || 'Activo'}')">
          ${w.estado === 'Activo' ? 'Inactivar' : 'Activar'}
        </button>
        <button class="btn btn-sm btn-secondary" onclick="openEditModal('${w.id}')">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deleteWorker('${w.id}')">Eliminar</button>
      </td>
    </tr>
  `).join("");
}

async function toggleEstado(id, current) {
  const nuevo = current === "Activo" ? "Inactivo" : "Activo";
  try {
    await db.collection(WORKERS_COLLECTION).doc(id).update({
      estado: nuevo,
      historial: firebase.firestore.FieldValue.arrayUnion({
        fecha: new Date().toISOString(),
        accion: `Estado cambiado a ${nuevo}`,
        estado: nuevo
      })
    });
    toast(`Estado actualizado a ${nuevo}`, "success");
  } catch (e) {
    toast("Error al actualizar estado", "error");
  }
}

async function deleteWorker(id) {
  if (!confirm("¿Eliminar este trabajador? Esta acción no se puede deshacer.")) return;
  try {
    await db.collection(WORKERS_COLLECTION).doc(id).delete();
    toast("Trabajador eliminado", "success");
  } catch (e) {
    toast("Error al eliminar", "error");
  }
}

function exportToExcel() {
  if (!allWorkers.length) return toast("No hay datos para exportar", "error");
  const rows = allWorkers.map(w => ({
    Nombre: w.nombres || "",
    Cedula: w.cedula || "",
    "Lugar expedición": w.lugarExpedicion || "",
    "Fecha exp. cédula": w.fechaExpedicion || "",
    Cargo: w.cargo || "",
    "Contacto emergencia": w.contactoEmergencia || "",
    Estado: w.estado || "",
    "Fecha registro": formatDate(w.fechaRegistro)
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Trabajadores");
  XLSX.writeFile(wb, `trabajadores_${Date.now()}.xlsx`);
}

window.toggleEstado = toggleEstado;
window.deleteWorker = deleteWorker;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.saveEditWorker = saveEditWorker;

// ============================================================
// EXPEDIENTE (página expediente.html)
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  const exp = document.getElementById("expedienteContainer");
  if (!exp) return;
  requireAuth();

  const id = getQueryParam("id");
  if (!id) { exp.innerHTML = "<p>ID no proporcionado</p>"; return; }

  db.collection(WORKERS_COLLECTION).doc(id).onSnapshot(doc => {
    if (!doc.exists) { exp.innerHTML = "<p>Trabajador no encontrado</p>"; return; }
    const w = doc.data();
    const historial = (w.historial || []).slice().reverse();
    exp.innerHTML = `
      <div class="exp-card">
        <div class="exp-header">
          <img class="exp-photo" src="${w.fotoUrl || 'https://via.placeholder.com/160?text=Sin+foto'}" alt="">
          <div>
            <h2>${w.nombres || ''}</h2>
            <p class="muted">${w.cargo || ''}</p>
            <span class="badge ${w.estado === 'Activo' ? 'badge-green' : 'badge-red'}">
              ${w.estado === 'Activo' ? '🟢' : '🔴'} ${w.estado || 'Activo'}
            </span>
            <div class="exp-actions">
              <button class="btn btn-warn" onclick="toggleEstado('${id}','${w.estado || 'Activo'}')">
                Cambiar a ${w.estado === 'Activo' ? 'Inactivo' : 'Activo'}
              </button>
              <a class="btn btn-secondary" href="dashboard.html">← Volver</a>
            </div>
          </div>
        </div>

        <div class="exp-grid">
          <div><strong>Cédula:</strong> ${w.cedula || ''}</div>
          <div><strong>Lugar expedición:</strong> ${w.lugarExpedicion || ''}</div>
          <div><strong>Fecha expedición cédula:</strong> ${w.fechaExpedicion || '—'}</div>
          <div><strong>Contacto emergencia:</strong> ${w.contactoEmergencia || ''}</div>
          <div><strong>Fecha registro:</strong> ${formatDate(w.fechaRegistro)}</div>
        </div>

        <h3>Firma</h3>
        ${w.firmaUrl ? `<img class="firma" src="${w.firmaUrl}">` : '<p class="muted">Sin firma</p>'}

        <h3>Historial de cambios</h3>
        <ul class="historial">
          ${historial.map(h => `<li><span>${new Date(h.fecha).toLocaleString('es-CO')}</span> — ${h.accion}</li>`).join('') || '<li class="muted">Sin movimientos</li>'}
        </ul>
      </div>
    `;
  });
});