# 🚀 Despliegue de SapiensIA

Esta es una Single Page Application (SPA) ultra-ligera diseñada para ser desplegada en segundos sin necesidad de un proceso de compilación (build step).

## ⚡ Despliegue Rápido (1-Clic)

### Netlify / Vercel
1. Conecta tu repositorio de GitHub.
2. Configura el "Build Command" como vacío (o déjalo por defecto).
3. Configura el "Publish Directory" como el directorio raíz (`.`).
4. ¡Listo! La web estará viva.

### GitHub Pages
1. Ve a `Settings` > `Pages`.
2. Selecciona la rama `main` y la carpeta `/ (root)`.
3. Guarda y espera 1 minuto.

---

## 🛠️ Escalabilidad (Backend Connection)

La arquitectura está lista para integrar servicios externos:

1. **Autenticación:**
   - En `script.js`, el objeto `app.state.user` puede sincronizarse con **Firebase Auth** o **Supabase**.
   - Reemplaza `localStorage` por llamadas a la API del proveedor elegido.

2. **Base de Datos:**
   - Usa **Supabase** o **Firestore** para guardar el progreso (`xp`, `completedModules`, `badges`) de forma persistente.
   - Crea un endpoint `/profile` para cargar estos datos al iniciar la app.

3. **Nuevos Juegos:**
   - Añade una nueva función en `script.js` (ej: `gameNewChallenge`) y llámala desde `initMiniGame(type)`.
   - Define los estilos específicos en `styles.css`.

4. **Traducciones:**
   - Para manejar miles de líneas, considera mover `translations.json` a un CMS headless como **Strapi** o **Contentful**.

---

## 📈 SEO & Rendimiento
- **Imágenes:** Usa formatos `.webp` para optimizar la carga móvil.
- **PWA:** Se ha incluido un `manifest.json` placeholder. Para activar el modo offline, implementa un Service Worker real que cachee los assets principales.

---
*Creado por SapiensIA - Revolucionando el aprendizaje interactivo.*
