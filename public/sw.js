/* ============================================================
   sw.js — Service Worker v2
   Cachea TODOS los archivos del proyecto para funcionamiento
   completo sin internet después de la primera carga.
   ============================================================ */

const CACHE = "avales-v2";   // ← cambia la versión al actualizar archivos

// Todos los archivos que deben estar disponibles sin internet
const ARCHIVOS = [
  "/",
  "/index.html",
  "/login.html",
  "/dashboard.html",
  "/registro.html",
  "/expediente.html",
  "/ubicacion.html",
  "/ubicaciones.html",
  "/sw.js",
  "/css/styles.css",
  "/js/firebase-config.js",
  "/js/app.js",
  "/js/auth.js",
  "/js/dashboard.js",
  "/js/registro.js",
  "/js/ubicacion.js",
  "/js/ubicaciones.js",
  "/js/expediente-ubicaciones.js",
  "/js/validaciones.js",
  // Firebase SDK desde CDN
  "https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"
];

// ── Instalación: guarda todos los archivos en caché ──────────
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => {
      // addAll falla si cualquier archivo da error; usamos add individual
      // para que un archivo roto no bloquee todo el caché
      return Promise.allSettled(
        ARCHIVOS.map(url => cache.add(url).catch(err =>
          console.warn("SW: no se pudo cachear", url, err)
        ))
      );
    })
  );
  self.skipWaiting();
});

// ── Activación: borra cachés viejas ─────────────────────────
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE).map(k => {
          console.log("SW: borrando caché vieja →", k);
          return caches.delete(k);
        })
      )
    )
  );
  self.clients.claim();
});

// ── Fetch: red primero, caché de respaldo ────────────────────
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;

  // No interceptar llamadas a la API de Firebase (Firestore las maneja sola)
  const url = e.request.url;
  if (url.includes("firestore.googleapis.com") ||
    url.includes("firebase.googleapis.com") ||
    url.includes("identitytoolkit.googleapis.com") ||
    url.includes("securetoken.googleapis.com")) {
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then(res => {
        // Guardar copia fresca en caché si la respuesta es válida
        if (res && res.status === 200 && res.type !== "opaque") {
          const copia = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
        }
        return res;
      })
      .catch(() => {
        // Sin internet → servir desde caché
        return caches.match(e.request).then(cached => {
          if (cached) return cached;
          // Si es página HTML no cacheada, mostrar dashboard o login
          if (e.request.headers.get("accept")?.includes("text/html")) {
            return caches.match("/dashboard.html") ||
              caches.match("/login.html");
          }
        });
      })
  );
});

// ── Sincronización en segundo plano ─────────────────────────
self.addEventListener("sync", e => {
  console.log("SW: sync event →", e.tag);
  // Firestore con persistencia sincroniza automáticamente al recuperar internet
});