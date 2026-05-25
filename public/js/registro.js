// ============================================================
// REGISTRO DE TRABAJADORES
// Funciona en 2 modos:
//   - Admin (dashboard) crea un trabajador
//   - Auto-registro vía enlace público ?id=xxxx
// ============================================================

const MAX_FOTO_MB = 5;   // máximo permitido para foto (MB)
const MAX_FIRMA_MB = 2;   // máximo permitido para firma (MB)

// Valida el tamaño de un archivo, lanza error si supera el límite
function validarTamano(file, maxMB, nombre) {
  if (!file) return;
  const mb = file.size / 1024 / 1024;
  if (mb > maxMB) {
    throw new Error(
      `La ${nombre} pesa ${mb.toFixed(1)} MB. El máximo permitido es ${maxMB} MB. Por favor elige una imagen más pequeña.`
    );
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registroForm");
  if (!form) return;

  const inviteId = getQueryParam("id");
  const modeLabel = document.getElementById("modeLabel");
  if (modeLabel) {
    modeLabel.textContent = inviteId
      ? "Auto-registro (enlace de invitación)"
      : "Registro administrativo";
  }

  // Muestra advertencia en tiempo real al elegir la imagen
  form.foto.addEventListener("change", () => {
    const file = form.foto.files[0];
    if (!file) return;
    const mb = file.size / 1024 / 1024;
    if (mb > MAX_FOTO_MB) {
      toast(`⚠️ La foto pesa ${mb.toFixed(1)} MB, máximo ${MAX_FOTO_MB} MB`, "error");
    }
  });

  form.firma.addEventListener("change", () => {
    const file = form.firma.files[0];
    if (!file) return;
    const mb = file.size / 1024 / 1024;
    if (mb > MAX_FIRMA_MB) {
      toast(`⚠️ La firma pesa ${mb.toFixed(1)} MB, máximo ${MAX_FIRMA_MB} MB`, "error");
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Guardando...";

    try {
      const data = {
        nombres: form.nombres.value.trim(),
        cedula: form.cedula.value.trim(),
        lugarExpedicion: form.lugarExpedicion.value.trim(),
        fechaExpedicion: form.fechaExpedicion.value || "",
        cargo: form.cargo.value.trim(),
        contactoEmergencia: form.contactoEmergencia.value.trim(),
        estado: "Activo",
        fechaRegistro: firebase.firestore.FieldValue.serverTimestamp(),
        inviteId: inviteId || null,
        historial: [{
          fecha: new Date().toISOString(),
          accion: "Trabajador registrado",
          estado: "Activo"
        }]
      };

      // Validación de campos obligatorios
      if (!data.nombres || !data.cedula) {
        throw new Error("Nombres y cédula son obligatorios.");
      }

      // Archivos seleccionados
      const fotoFile = form.foto.files[0];
      const firmaFile = form.firma.files[0];

      // Validar tamaño ANTES de comprimir o subir
      validarTamano(fotoFile, MAX_FOTO_MB, "foto");
      validarTamano(firmaFile, MAX_FIRMA_MB, "firma");

      const slug = data.cedula.replace(/\D/g, "") || Date.now();

      if (fotoFile) {
        data.fotoUrl = await uploadFile(fotoFile, `fotos/${slug}_${Date.now()}`);
      }
      if (firmaFile) {
        data.firmaUrl = await uploadFile(firmaFile, `firmas/${slug}_${Date.now()}`);
      }

      // Guardar en Firestore
      await db.collection(WORKERS_COLLECTION).add(data);

      toast("Trabajador registrado correctamente", "success");
      form.reset();

      if (!inviteId && auth.currentUser) {
        setTimeout(() => window.location.href = "dashboard.html", 1000);
      } else {
        document.getElementById("successPanel")?.classList.remove("hidden");
        form.classList.add("hidden");
      }
    } catch (err) {
      toast("Error: " + err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Guardar trabajador";
    }
  });
});