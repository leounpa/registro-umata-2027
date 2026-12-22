# REGISTRO UMATA 2027 — PWA offline + Google Sheets + Google Drive (gratis)

> 📘 Para montarlo desde cero con otra cuenta: ver **[MANUAL.md](MANUAL.md)**.

App web instalable en el celular (PWA) que **funciona sin internet** y **se sincroniza sola** al volver la conexión. Reemplaza AppSheet sin licencias:

```
Celular / PC (web/ = PWA offline, IndexedDB)
        │  JSONP (leer) + POST (escribir)
        ▼
Google Apps Script (apps-script/Codigo.gs)  ← corre con tu cuenta Google
        ├──► Google Sheet "Sistema_Base_Datos_UMATA_2027_AppSheet"
        │      · pestaña REGISTRO_CAMPO  (una fila por productor, 29 columnas)
        │      · pestaña EVIDENCIAS_FOTOS (se crea sola: ID_FOTO | ID_REGISTRO | FOTO)
        └──► Google Drive "UMATA_2027_BASE_Y_EVIDENCIAS"
               · Evidencias/<CORREGIMIENTO>/<VEREDA>/<NOMBRE> - <PREDIO> - <FECHA>/<ID_FOTO>-F01.jpg…
               · el enlace de la carpeta se guarda en CARPETA_EVIDENCIAS
```

## Funcionamiento sin internet

- El **Service Worker** (`web/sw.js`) guarda la app en el celular: ábrela desde el icono aunque no haya datos.
- Al guardar, el registro y las fotos se almacenan en **IndexedDB** del dispositivo y aparecen en la lista con `⏳ Por subir`.
- La sincronización se dispara sola: al guardar (si hay internet), al abrir la app, al volver la conexión (`online`), al volver a la app y cada 30 s si hay pendientes. También con **Ajustes → Sincronizar ahora**.
- Cada envío es **idempotente** (IDs generados en el dispositivo):
  - `ID_REGISTRO` = `UMATA2027-AAAAMMDD-HHMMSS-NN`
  - `ID_FOTO` = `<ID_REGISTRO>-F01`, `-F02`, … (o sufijo único si agregas fotos después)
  - Antes de borrar de la cola local, la app confirma contra Google que el ID ya existe (`?action=estado`). Si falla, queda pendiente y se reintenta.
- Las fotos se comprimen en el dispositivo (máx. 1280 px, JPEG 0.75) antes de guardarse en la cola.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `apps-script/Codigo.gs` | Backend / API en Google Apps Script (lee/escribe la hoja y sube a Drive). |
| `web/index.html` | App completa (formulario, lista, ajustes, cola offline y sincronización). |
| `web/manifest.webmanifest` | Datos para instalar como app. |
| `web/sw.js` | Service Worker (caché offline). |
| `web/icons/` | Iconos de la app. |

---

## Paso 1 — Publicar la API (Apps Script)

1. Entra a <https://script.google.com> con la cuenta dueña de la hoja (por ejemplo `umatacali@cali.gov.co`).
2. **Nuevo proyecto** → nombre: `REGISTRO UMATA 2027 API`.
3. Borra todo el contenido de `Código.gs` y pega `apps-script/Codigo.gs`. Guarda (Ctrl+S).
4. **Implementar → Nueva implementación → Tipo: Aplicación web**:
   - Descripción: `v2`
   - **Ejecutar como:** `Yo`
   - **Quién tiene acceso:** `Cualquier usuario`  ← necesario para que la PWA (sin login) pueda leer/escribir.
   - **Implementar** → autoriza con tu cuenta (**Configuración avanzada → Ir a … (no seguro) → Permitir**).
5. Copia la **URL de la aplicación web** (termina en `/exec`).

> Si ya tenías una implementación del backend anterior, crea una **Nueva implementación** para que la URL `/exec` quede con este código v2. Para cambios futuros: editar el código y usar **Implementar → Gestionar implementaciones → ✏️ → Versión: nueva versión**.

> Seguridad: la URL `/exec` es accesible por quien la tenga. Opcional: en `Codigo.gs` pon `APP_PIN = '1234'` (línea 22) y guarda; crea nueva versión. La app lo pedirá en **Ajustes**.

## Paso 2 — Publicar la PWA (hosting gratis con HTTPS)

El Service Worker solo funciona sobre **HTTPS** (no `file://`). Opciones gratuitas:

**Opción A — Netlify Drop (la más fácil, sin instalar nada):**
1. Entra a <https://app.netlify.com/drop> e inicia sesión con Google.
2. Arrastra la carpeta **`web`** completa a la zona de carga.
3. Copia la URL que te da (ej. `https://algo-alegre.netlify.app`). Ya tiene HTTPS.

**Opción B — GitHub Pages:**
1. Crea un repositorio y sube el contenido de la carpeta `web` (que `index.html` quede en la raíz del repo).
2. Settings → Pages → Branch: `main` / root → Save.
3. URL: `https://<usuario>.github.io/<repo>/`.

**Opción C — Cloudflare Pages:** sube la carpeta `web` como sitio estático.

## Paso 3 — Conectar la app con tu API

1. Abre la URL de la PWA en **Chrome del celular**.
2. Ve a **Ajustes** → pega la URL `/exec` del Paso 1 (y el PIN si lo configuraste) → **Guardar conexión** → **Probar conexión** (debe decir *Conexión OK · versión 2.0*).
3. Instala la app: en Chrome, **⋮ → Instalar aplicación / Agregar a pantalla de inicio**. En iPhone: Safari → Compartir → Añadir a pantalla de inicio.

## Paso 4 — Probar sin internet

1. Abre la app instalada una vez con internet (para que quede cacheada) y verifica que el estado diga `✅ Todo sincronizado`.
2. Activa **modo avión**.
3. Abre la app desde el icono → **Registrar** → llena los obligatorios (*) y toma fotos → **Guardar registro**.
   - Verás: *“guardado en este dispositivo con N foto(s)… Cuando vuelva internet se subirá solo”* y el estado `📴 Sin conexión · N por subir`.
   - En **Registros** aparece el registro con `⏳ Por subir`.
4. Desactiva modo avión. La app sincroniza sola (o pulsa **Ajustes → Sincronizar ahora**).
5. Verifica:
   - En el Google Sheet: nueva fila en `REGISTRO_CAMPO` y fila(s) en `EVIDENCIAS_FOTOS` con `ID_FOTO | ID_REGISTRO | FOTO` (enlace al archivo en Drive).
   - En Drive: `UMATA_2027_BASE_Y_EVIDENCIAS → Evidencias → <CORREGIMIENTO> → <ID_REGISTRO> → archivos .jpg` y `CARPETA_EVIDENCIAS` con el enlace.

## Notas

- **No borres los datos del sitio** en Chrome si tienes elementos pendientes (se perdería la cola local). Con la app instalada, Chrome no los borra por cerrar la app.
- La app guarda en el dispositivo la última lista descargada para poder consultarla sin internet (**Registros** muestra “copia local”).
- AppSheet sigue funcionando en paralelo: esta app escribe en las mismas columnas de `REGISTRO_CAMPO` y en `EVIDENCIAS_FOTOS`.
- Si actualizas `web/index.html` en el hosting, sube la versión de caché en `web/sw.js` (`CACHE = 'umata-2027-v3'`) para que los celulares tomen la nueva versión.
- Para ver el diseño sin publicar: abre `web/index.html` en Chrome (modo demo; sin Service Worker ni envío real a Google).
