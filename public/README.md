# Gestión de Trabajadores — App Web (HTML + CSS + JS + Firebase)

Aplicación completa y lista para usar, sin frameworks.

## 🚀 Puesta en marcha

1. **Crear proyecto en Firebase** → https://console.firebase.google.com
2. Activar:
   - **Authentication** → método *Email/Password* y crea un usuario admin.
   - **Firestore Database** (modo producción).
   - **Storage**.
3. Copia tus credenciales del proyecto y pégalas en `js/firebase-config.js`.
4. Aplica las reglas:
   - `firestore.rules` → Firestore → Reglas
   - `storage.rules` → Storage → Reglas
5. Sirve la carpeta con cualquier servidor estático, por ejemplo:
   ```bash
   npx serve .
   # o
   python3 -m http.server 8080
   ```
6. Abre `index.html` en el navegador.

## 📁 Estructura

```
/index.html         → portada
/login.html         → acceso admin
/dashboard.html     → panel administrativo
/registro.html      → formulario (admin o auto-registro por enlace)
/expediente.html    → ficha completa del trabajador
/css/styles.css     → diseño completo
/js/firebase-config.js
/js/app.js          → utilidades
/js/auth.js         → login/logout y protección
/js/registro.js     → guardar nuevo trabajador
/js/dashboard.js    → tabla, búsqueda, estados, exportar Excel, expediente
/firestore.rules    → seguridad Firestore
/storage.rules      → seguridad Storage
```

## ✨ Funcionalidades incluidas

- ✅ Registro de trabajadores con foto y firma (Storage).
- ✅ Estado **🟢 Activo / 🔴 Inactivo** con botón para cambiarlo.
- ✅ Dashboard con totales (registrados / activos / inactivos).
- ✅ Buscador en tiempo real por nombre, cédula o cargo.
- ✅ Tabla con ver expediente, editar, eliminar.
- ✅ Expediente completo + **historial de cambios** automático.
- ✅ Generador de **enlace único** para auto-registro (`registro.html?id=...`).
- ✅ **Exportar a Excel** (.xlsx) usando SheetJS.
- ✅ Reglas Firebase privadas para admin / públicas para registro.
- ✅ Diseño responsive con sidebar, tarjetas, animaciones y toasts.
