# REGISTRO UMATA · Manual completo (guardar, trasladar, recuperar)

Documento de memoria del proyecto: qué hay montado, cómo se hizo y cómo se vuelve a crear o recuperar con **otra cuenta de Gmail** o en otro equipo.

---

## 1. Resumen

**REGISTRO UMATA** es una aplicación web (PWA) para registrar productores rurales en campo desde el celular o la tablet. Funciona **sin internet** (guarda en el dispositivo) y **sincroniza sola** con Google Sheets (datos) y Google Drive (fotos de evidencia) usando un backend en Google Apps Script. No tiene costo mensual ni licencias por usuario (usa una cuenta de Gmail).

---

## 2. Estado actual (lo que está montado hoy)

| Pieza | Valor |
|---|---|
| Correo dueño | `leounpa@gmail.com` (nombre: Leonardo Caicedo · cargo EXTENSIONISTA · rol ADMIN) |
| PWA publicada | https://leounpa.github.io/registro-umata-2027/ |
| Repositorio | https://github.com/leounpa/registro-umata-2027 (público) |
| Backend (API) `/exec` | `https://script.google.com/macros/s/AKfycbwPuSDlecXWx2_2Zph678pUmD-nTDnV9ZQkFXT0QhDTQ9QBmmywPcY1KSm0MYFns5Ba3Q/exec` |
| Proyecto Apps Script | `REGISTRO UMATA 2027` · ID `1LlpkNkaXbRZD58Vi-YFUGnuB62MshrIbsq243IOsxR4ithiLhYfIbPCZ` |
| Google Sheet | `Sistema_Base_Datos_UMATA_2027_AppSheet` · ID `18UdMJnPLkT_mbwdndza-qtoSaB3HJpniZiIcoPsZc78` |
| Carpeta Drive raíz | `UMATA_2027_BASE_Y_EVIDENCIAS` · ID `1a0i6SJ83BuCffGGxt_PxQ_zQLHSDsBm9` |
| Presentación | `presentacion/REGISTRO_UMATA.pptx` (+ PDF en Descargas) |

> Los IDs no son contraseñas: el acceso a Sheet y Drive depende de los permisos de la cuenta. Los códigos de acceso de cada usuario viven en la pestaña `USUARIOS_APP` (no en el repositorio).

---

## 3. Arquitectura

```
┌────────────────────────┐     JSONP (leer) / POST JSON (escribir)     ┌──────────────────────────┐
│ PWA en celular/tablet  │ ─────────────────────────────────────────► │ Apps Script (backend)    │
│ web/index.html         │ ◄───────────────────────────────────────── │ apps-script/Codigo.gs    │
│ (GitHub Pages u otro)  │            corre como OWNER_EMAIL          │ corre en la cuenta dueña │
└────────────────────────┘                                            └───────────┬──────────────┘
                                                                                  │
                                     ┌────────────────────────────────────────────┴───────────────┐
                                     ▼                                                            ▼
                     Google Sheet (datos)                                        Google Drive (fotos)
            REGISTRO_CAMPO · EVIDENCIAS_FOTOS · USUARIOS_APP · EST_RESPONSABLES    UMATA_2027_BASE_Y_EVIDENCIAS/Evidencias/…
```

- La PWA guarda en **IndexedDB** (offline) y sincroniza cuando hay internet.
- El backend valida acceso (correo + código), guarda, sube fotos, manda correos y administra usuarios.
- Todo vive dentro de una sola cuenta de Google (Sheet, Drive, correos).

---

## 4. Archivos del proyecto

| Archivo | Qué es |
|---|---|
| `apps-script/Codigo.gs` | Backend completo (API, acceso, fotos, usuarios, borrado, correos, consolidado) |
| `web/index.html` | PWA: formulario, lista, admin, acceso, offline, sello de fotos |
| `web/sw.js` | Service worker (offline + actualización) · subir `umata-2027-vNN` al cambiar `web/` |
| `web/manifest.webmanifest` | Nombre, íconos y colores para instalar la app |
| `web/icons/` | Logo UMATA (`logo.png`), íconos 192/512, logo DAGMA |
| `docs/` | **Copia de `web/`** que publica GitHub Pages (mantener sincronizada) |
| `presentacion/` | PPTX de la presentación + script generador + capturas |
| `respaldos/` | Copias locales de datos (excluido de git) |
| `MANUAL.md` | Este documento |

---

## 5. Montarlo desde cero con otra cuenta de Gmail

### Paso 1 · Cuenta
Una cuenta de Gmail que será dueña de todo. En el código es `OWNER_EMAIL`.

### Paso 2 · Google Sheet
1. Crea una hoja nueva (ej. `Sistema_Base_Datos_UMATA_2027_AppSheet`).
2. No crees pestañas: el backend crea `REGISTRO_CAMPO`, `EVIDENCIAS_FOTOS`, `USUARIOS_APP` con encabezados.
3. Opcional: una pestaña vacía por corregimiento (sus nombres llenan el campo CORREGIMIENTO). Si no, se usan las 15 por defecto.
4. Copia el **ID** de la URL: `docs.google.com/spreadsheets/d/`**`ID`**`/edit`.

### Paso 3 · Carpeta en Drive
1. Crea una carpeta raíz (ej. `UMATA_2027_BASE_Y_EVIDENCIAS`).
2. Copia su **ID**: `drive.google.com/drive/folders/`**`ID`**.
3. Las subcarpetas se crean solas: `Evidencias / CORREGIMIENTO / VEREDA / NOMBRE - PREDIO - FECHA`.

### Paso 4 · Backend en Apps Script
1. <https://script.google.com> → **Nuevo proyecto**.
2. Pega `apps-script/Codigo.gs`.
3. Ajusta las constantes del inicio:

| Constante | Qué poner |
|---|---|
| `SPREADSHEET_ID` | ID del Sheet |
| `ROOT_FOLDER_ID` | ID de la carpeta de Drive |
| `OWNER_EMAIL` | Gmail dueño (recibe su código de administrador) |
| `APP_URL` | Enlace público de la PWA |
| `APP_PIN` | Opcional, `''` si no |
| `TZ` | `America/Bogota` |
| `CORREGIMIENTOS_DEFECTO` | Lista usada si el Sheet no tiene pestañas de corregimiento |

4. Guarda y **ejecuta una vez** cualquier función para autorizar permisos (Drive, Hojas de cálculo, correo).
5. **Implementar → Nueva implementación → ⚙ Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Copia la URL `/exec`.
6. Cada cambio de código: **Implementar → Gestionar implementaciones → ✏️ → Versión nueva → Implementar** (la URL no cambia).

> Prueba: `…/exec?action=ping` → `{"ok":true,"version":"2.1",...}`

### Paso 5 · Publicar la PWA
```powershell
cd registro-umata-2027
git init -b main
git add -A
git commit -m "REGISTRO UMATA"
gh repo create registro-umata-2027 --public --source . --remote origin --push
gh api -X POST repos/TU_USUARIO/registro-umata-2027/pages -f "source[branch]=main" -f "source[path]=/docs"
```
Queda en `https://TU_USUARIO.github.io/registro-umata-2027/`.
*(GitHub Pages gratis requiere repositorio público. También sirve Netlify, Cloudflare Pages o cualquier hosting HTTPS.)*

En `web/index.html` y `docs/index.html` cambia:
```js
var CONFIG_URL_DEFECTO = 'https://script.google.com/macros/s/TU_ID/exec';
```
(o dentro de la app: **Ajustes → URL de la aplicación web → Guardar conexión**).

### Paso 6 · Primer ingreso
**Iniciar sesión** → correo del dueño + código. La primera vez se crea su fila en `USUARIOS_APP` con un código aleatorio que llega por correo (también se ve en la hoja, columna CODIGO).

### Paso 7 · Invitar al equipo
Admin → Invitar usuario: correo, nombre, rol (Usuario/Administrador) y **cargo** (Jefe, Coordinador, Gestor, Políticas públicas, Extensionista). Le llega un correo con el enlace y su código.

---

## 6. Lo que hace la app hoy

- Formulario de 23 campos: datos del productor, finca, cultivos, GPS, visita técnica, observaciones.
- **Grupo étnico** (Indígena, Rom, Raizal, Palenquero, Negro/afrocolombiano, Ningún grupo), **Consejo comunitario**, asociación, afro, etc.
- **Ubicación GPS** automática (la más precisa posible) **o manual** (latitud, longitud, altitud). Funciona sin internet.
- **Fecha y hora de visita automáticas**; solo el administrador puede cambiarla.
- **Personal responsable automático** con el nombre real del usuario conectado.
- **Fotos**: cámara continua (hasta 3), selección múltiple desde galería, compresión en el celular y **sello** en la foto con:
  - Corregimiento, Valle del Cauca
  - Vereda / lugar
  - Coordenadas y altitud
  - Logo DAGMA arriba a la derecha
- **Foto obligatoria** para guardar (se valida en la app y en el backend).
- Lista con búsqueda, estado de sincronización, editar y (admin) eliminar.
- **Borrado de registros** (admin): fila del Sheet + fotos + carpeta de Drive a la papelera.
- **Panel Admin**: usuarios, roles, cargos, activar/desactivar, eliminar, invitaciones por correo, consolidado de responsables, cambio de código.
- Todo **offline-first** con reintentos e idempotencia (no duplica registros).

---

## 7. Dónde queda cada dato

| Dato | Dónde |
|---|---|
| Registros de campo | Sheet → `REGISTRO_CAMPO` (29 columnas por fila) |
| Fotos (URL de cada archivo) | Sheet → `EVIDENCIAS_FOTOS` (ID_FOTO · ID_REGISTRO · FOTO) |
| Archivos de fotos | Drive → `UMATA_2027_BASE_Y_EVIDENCIAS/Evidencias/CORREGIMIENTO/VEREDA/NOMBRE - PREDIO - FECHA/` |
| Enlace de la carpeta del registro | `REGISTRO_CAMPO` → columna `CARPETA_EVIDENCIAS` |
| Usuarios, cargos, códigos | Sheet → `USUARIOS_APP` (EMAIL · NOMBRE · CARGO · ROL · CODIGO · ESTADO · CREADO) |
| Consolidado de responsables | Sheet → `EST_RESPONSABLES` (nombres en B5:B29 y atenciones en C) |
| Código de la app y del backend | GitHub + proyecto Apps Script |

---

## 8. Trasladar, corregir o recuperar

**Recuperar un registro borrado**
1. Del Sheet: búscalo en una copia de respaldo (Archivo → Hacer una copia) o en el historial: Archivo → Historial de versiones.
2. Las fotos están en la papelera de Drive 30 días: restáuralas.
3. Si hiciste respaldo local (`respaldos/*.json`), los datos están ahí; se pueden volver a cargar a mano en el Sheet.

**Trasladar todo a otra cuenta de Gmail**
1. Copia el Sheet a la cuenta nueva (Compartir → Hacer una copia).
2. Comparte/copia la carpeta de Drive (o cópiala con "Organizar → Copiar").
3. Copia el proyecto de Apps Script (o créalo y pega `Codigo.gs` actualizado desde GitHub).
4. Cambia `SPREADSHEET_ID`, `ROOT_FOLDER_ID`, `OWNER_EMAIL` y `APP_URL`.
5. Vuelve a implementar la aplicación web y actualiza `CONFIG_URL_DEFECTO` en la PWA.
6. Borra `USUARIOS_APP` (se recrea con el nuevo dueño) o cambia el correo del dueño.

**Recuperar la app desde GitHub**
```powershell
git clone https://github.com/leounpa/registro-umata-2027
```
O descargar el ZIP del repositorio. `docs/` es la copia publicada.

**Si la PWA no muestra los últimos cambios**
- Abrir con internet dos veces (el service worker actualiza).
- En Chrome: borrar "Datos del sitio" y volver a abrir.

**Si necesitas el código/versión anterior del backend**
- En Apps Script: Archivo → Historial de versiones, o en la implementación puedes ver versiones anteriores.
- En GitHub: `git log` y `git checkout <commit>`.

---

## 9. Problemas que ya aparecieron (y su solución)

| Síntoma | Causa / solución |
|---|---|
| Un cambio del backend no se refleja de inmediato | La nueva versión tarda ~1 min en propagarse. Espera y recarga. |
| La app muestra una versión vieja | Caché del service worker. Abrir dos veces con internet o borrar datos del sitio. |
| Acentos rotos (`Seleccionarâ€¦`) | Se editó el HTML con PowerShell y se guardó con otra codificación. Usar UTF-8: `[System.IO.File]::WriteAllText(ruta, texto, (New-Object System.Text.UTF8Encoding($false)))`. |
| Fechas un día antes | Zona horaria. Se resolvió mostrando el valor tal como lo muestra la hoja (`getDisplayValues`). |
| La pestaña Admin no se veía | La sección estaba anidada dentro de Ajustes. Cada `view` debe ser hermana de las demás.
| La foto no llevaba sello | Variable local `pad` tapaba la función global `pad()`. |
| El GPS del navegador falla ("User denied Geolocation") | Permiso denegado; se usan los campos manuales de latitud/longitud/altitud. |

---

## 10. Lista rápida para una cuenta nueva

- [ ] Sheet creado → `SPREADSHEET_ID`
- [ ] Carpeta Drive creada → `ROOT_FOLDER_ID`
- [ ] `Codigo.gs` pegado con las constantes cambiadas
- [ ] Permisos autorizados (Drive, Sheets, correo)
- [ ] Implementación web `/exec`
- [ ] `CONFIG_URL_DEFECTO` en `web/index.html` y `docs/index.html`
- [ ] PWA publicada (GitHub Pages / Netlify / …)
- [ ] Primer login con `OWNER_EMAIL`
- [ ] Invitar usuarios desde Admin (con cargo)
- [ ] Prueba: registrar con 3 fotos → revisar carpeta en Drive
- [ ] Copia de respaldo del Sheet
