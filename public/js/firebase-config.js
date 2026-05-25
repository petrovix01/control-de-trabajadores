// ============================================================
// CONFIGURACIÓN DE FIREBASE
// ============================================================

const firebaseConfig = {
  apiKey: "AIzaSyAToLLxM3Km_6tPhu8iA2NAJGDpaUOnBik",
  authDomain: "avales-6a2cf.firebaseapp.com",
  projectId: "avales-6a2cf",
  storageBucket: "avales-6a2cf.firebasestorage.app",
  messagingSenderId: "817804016815",
  appId: "1:817804016815:web:79c49d12e0c4529fa6285a",
  measurementId: "G-BCGXGP818J"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

// ── Persistencia offline ─────────────────────────────────────
// dbReady es una promesa que resuelve cuando Firestore terminó
// de inicializar el caché local. Todos los scripts que hacen
// consultas deben esperarla con: await window.dbReady
window.dbReady = db.enablePersistence({ synchronizeTabs: true })
  .then(() => {
    console.log("✅ Persistencia offline activada");
    return true;
  })
  .catch(err => {
    if (err.code === "failed-precondition") {
      console.warn("⚠️ Persistencia: múltiples pestañas abiertas. Solo funciona en una.");
    } else if (err.code === "unimplemented") {
      console.warn("⚠️ Persistencia: navegador no compatible.");
    } else {
      console.warn("⚠️ Persistencia error:", err);
    }
    return false; // la app sigue funcionando, solo sin offline
  });

// ── Service Worker ───────────────────────────────────────────
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js")
      .then(reg => console.log("SW registrado:", reg.scope))
      .catch(err => console.warn("SW error:", err));
  });
}

// Colección principal de trabajadores
const WORKERS_COLLECTION = "trabajadores";