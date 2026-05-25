// ============================================================
// AUTENTICACIÓN
// Maneja login del administrador y protección de rutas.
// ============================================================

// Protege una página: si no hay sesión, redirige a login.html
function requireAuth(redirect = "login.html") {
  auth.onAuthStateChanged(user => {
    if (!user) window.location.href = redirect;
  });
}

// Inicia sesión con email/password
async function loginAdmin(email, password) {
  const cred = await auth.signInWithEmailAndPassword(email, password);
  return cred.user;
}

// Cierra sesión
async function logoutAdmin() {
  await auth.signOut();
  window.location.href = "login.html";
}

// Engancha el formulario de login si existe en la página
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const errorBox = document.getElementById("loginError");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.textContent = "";
    const email = form.email.value.trim();
    const password = form.password.value;
    try {
      await loginAdmin(email, password);
      window.location.href = "dashboard.html";
    } catch (err) {
      errorBox.textContent = "Credenciales inválidas: " + err.message;
    }
  });
});
