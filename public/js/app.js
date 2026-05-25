// ============================================================
// UTILIDADES COMPARTIDAS
// ============================================================

// ──────────────────────────────────────────────────────────────
// OPCIÓN A: Base64 en Firestore (sin Firebase Storage)
//   Comprime la imagen con Canvas antes de convertirla.
//   Límite recomendado: fotos < 800px y firmas < 400px.
//   Firestore soporta hasta 1 MB por documento.
// ──────────────────────────────────────────────────────────────
async function uploadFile(file, _path) {
  if (!file) return null;
  return await compressToBase64(file, 800, 0.75); // maxPx, quality (0‒1)
}

/**
 * Redimensiona una imagen al lado máximo indicado y la devuelve como
 * dataURL (base64). Compatible con todos los navegadores modernos.
 * @param {File}   file    - Archivo de imagen seleccionado por el usuario
 * @param {number} maxPx   - Lado máximo en píxeles (ancho o alto)
 * @param {number} quality - Calidad JPEG entre 0 y 1
 * @returns {Promise<string>} dataURL listo para <img src="...">
 */
function compressToBase64(file, maxPx = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        // Calcular dimensiones respetando la proporción
        let { width, height } = img;
        if (width > maxPx || height > maxPx) {
          if (width > height) {
            height = Math.round((height * maxPx) / width);
            width = maxPx;
          } else {
            width = Math.round((width * maxPx) / height);
            height = maxPx;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// ──────────────────────────────────────────────────────────────
// OPCIÓN B: Cloudinary (25 GB gratis/mes)
//   1. Crea una cuenta en https://cloudinary.com (gratis)
//   2. En Settings → Upload → Add upload preset → "Unsigned"
//   3. Reemplaza CLOUD_NAME y UPLOAD_PRESET abajo.
//   Descomenta esta función y comenta la Opción A de arriba.
// ──────────────────────────────────────────────────────────────
/*
const CLOUD_NAME   = "TU_CLOUD_NAME";    // ej. "mi-empresa"
const UPLOAD_PRESET = "TU_UPLOAD_PRESET"; // ej. "trabajadores_unsigned"

async function uploadFile(file, _path) {
  if (!file) return null;
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", UPLOAD_PRESET);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: "POST", body: fd }
  );
  if (!res.ok) throw new Error("Error al subir imagen a Cloudinary");
  const json = await res.json();
  return json.secure_url; // URL pública permanente
}
*/

// ──────────────────────────────────────────────────────────────
// OPCIÓN C: ImgBB (hosting gratuito, sin límite declarado)
//   1. Crea cuenta en https://api.imgbb.com y obtén tu API key.
//   2. Reemplaza IMGBB_API_KEY abajo.
//   Descomenta esta función y comenta la Opción A de arriba.
// ──────────────────────────────────────────────────────────────
/*
const IMGBB_API_KEY = "TU_API_KEY_IMGBB";

async function uploadFile(file, _path) {
  if (!file) return null;
  const base64 = await fileToBase64Raw(file); // base64 sin el prefijo dataURL
  const fd = new FormData();
  fd.append("key", IMGBB_API_KEY);
  fd.append("image", base64);
  const res = await fetch("https://api.imgbb.com/1/upload", {
    method: "POST", body: fd
  });
  if (!res.ok) throw new Error("Error al subir imagen a ImgBB");
  const json = await res.json();
  return json.data.url; // URL pública permanente
}

function fileToBase64Raw(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = (e) => resolve(e.target.result.split(",")[1]);
    r.readAsDataURL(file);
  });
}
*/

// ============================================================
// RESTO DE UTILIDADES (sin cambios)
// ============================================================

// Formatea timestamp de Firestore o Date a string legible
function formatDate(ts) {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString("es-CO", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit"
  });
}

// Genera un ID corto para enlaces de auto-registro
function generateInviteId() {
  return Math.random().toString(36).substring(2, 10) +
    Date.now().toString(36);
}

// Lee parámetro de la URL (?id=...)
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Toast simple
function toast(msg, type = "info") {
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("show"), 10);
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, 2800);
}
// ============================================================
// HELPERS OFFLINE
// ============================================================

/**
 * Espera a que la persistencia de Firestore esté lista
 * y luego ejecuta el callback con la consulta.
 * Si falla por falta de internet, reintenta desde caché.
 *
 * Uso:
 *   const snap = await safeGet(db.collection('trabajadores').orderBy('nombres'));
 */
async function safeGet(query) {
  // Esperar a que la persistencia esté lista antes de consultar
  if (window.dbReady) await window.dbReady;

  try {
    return await query.get();
  } catch (err) {
    // Sin internet y sin caché local aún
    console.warn("safeGet: red falló, intentando caché local →", err.message);
    try {
      return await query.get({ source: "cache" });
    } catch (cacheErr) {
      console.error("safeGet: sin datos en caché →", cacheErr.message);
      throw new Error("Sin conexión y sin datos guardados. Abre la app con internet al menos una vez.");
    }
  }
}

/**
 * Igual que safeGet pero para onSnapshot (tiempo real).
 * Si estás offline, Firestore sirve los datos del caché automáticamente.
 * Esta función solo asegura que la persistencia esté lista primero.
 */
async function safeSnapshot(query, callback, errorCallback) {
  if (window.dbReady) await window.dbReady;
  return query.onSnapshot(callback, err => {
    console.warn("onSnapshot error (posiblemente offline):", err.message);
    if (errorCallback) errorCallback(err);
  });
}

// Banner de estado offline/online
(function () {
  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.textContent = "📵 Sin conexión — mostrando datos guardados";
  banner.style.cssText = `
    display:none; position:fixed; top:0; left:0; right:0; z-index:99999;
    background:#92400e; color:#fff; text-align:center;
    padding:8px 16px; font-size:.85rem; font-weight:600;
  `;
  document.addEventListener("DOMContentLoaded", () => {
    document.body.prepend(banner);
    if (!navigator.onLine) banner.style.display = "block";
  });
  window.addEventListener("offline", () => banner.style.display = "block");
  window.addEventListener("online", () => {
    banner.style.display = "none";
    toast("✅ Conexión restaurada — datos actualizados", "success");
  });
})();