# REGISTRO UMATA 2027 · Manual para montarlo desde cero (con otra cuenta de Gmail)

Documenta todo lo construido para poder repetirlo con otro correo de Gmail, otro Google Sheet y otra carpeta de Drive.

---

## Arquitectura

```
┌────────────────────────┐      JSONP / POST JSON      ┌─────────────────────────┐
│  PWA (celular)         │ ──────────────────────────► │  Apps Script (API)      │
│  web/index.html        │                             │  apps-script/Codigo.gs  │
│  (GitHub Pages u otro) │ ◄────────────────────────── │  (cuenta dueña)         │
└────────────────────────┘                             └───────────┬─────────────┘
                                                                   │
                                     ┌─────────────────────────────┴──────────────┐
                                     ▼                                            ▼
                         Google Sheet (datos)                        Google Drive (fotos)
                   REGISTRO_CAMPO · EVIDENCIAS_FOTOS · USUARIOS_APP   UMATA_2027_BASE_Y_EVIDENCIAS/Evidencias/…
```

- La PWA funciona **sin internet**: guarda en el celular (IndexedDB) y sincroniza sola cuando vuelve la conexión.
- Apps Script es el único que toca el Sheet y Drive, con la cuenta dueña (`OWNER_EMAIL`).
- El acceso se controla con la pestaña `USUARIOS_APP` (correo + código personal, roles ADMIN/USUARIO).

---

## Archivos del proyecto

| Archivo | Qué es |
|---|---|
| `apps-script/Codigo.gs` | Backend completo (API, acceso, fotos, usuarios, borrado, correos) |
| `web/index.html` | PWA: formulario, lista, admin, offline |
| `web/sw.js` | Service worker (funciona sin internet / actualización) |
| `web/manifest.webmanifest` | Manifest de instalación |
| `web/icons/` | Íconos de la app |
| `docs/` | Copia de `web/` publicada por GitHub Pages (**mantener igual a web/**) |
| `respaldos/` | Copias locales de datos (excluido de git) |
| `MANUAL.md` | Este documento |

---

## Paso 1 · Cuenta de Google

Una cuenta Gmail que será **dueña** de todo (Sheet, Drive, Apps Script). En el código es `OWNER_EMAIL`.

## Paso 2 · Crear el Google Sheet

1. Crea una hoja de cálculo nueva, p. ej. `Sistema_Base_Datos_UMATA_2027_AppSheet`.
2. **No hace falta crear pestañas ni encabezados**: el backend crea solos `REGISTRO_CAMPO`, `EVIDENCIAS_FOTOS` y `USUARIOS_APP` la primera vez que se usan, con sus encabezados.
3. Opcional: crea una pestaña vacía por cada corregimiento (ej. `SALADITO`, `LA_CASTILLA`). Sus nombres se vuelven las opciones del campo CORREGIMIENTO. Si no creas ninguna, se usan las 15 por defecto.
4. Copia el **ID** del Sheet desde la URL:
   `https://docs.google.com/spreadsheets/d/`**`ESTE_ES_EL_ID`**`/edit`

## Paso 3 · Crear la carpeta de evidencias en Drive

1. En Google Drive crea una carpeta raíz, p. ej. `UMATA_2027_BASE_Y_EVIDENCIAS`.
2. Copia su **ID** desde la URL:
   `https://drive.google.com/drive/folders/`**`ESTE_ES_EL_ID`**
3. No crees subcarpetas: el backend crea automáticamente
   `Evidencias / CORREGIMIENTO / VEREDA / NOMBRE - PREDIO - FECHA /` y adentro las fotos con `ID_FOTO` y consecutivo (`-F01`, `-F02`, `-F03`…).

## Paso 4 · Crear el proyecto de Apps Script

1. Entra a <https://script.google.com> con la cuenta dueña → **Nuevo proyecto**.
2. Renómbralo (ej. `REGISTRO UMATA 2027`).
3. Reemplaza el contenido de `Código.gs` por el archivo `apps-script/Codigo.gs` de este proyecto.
4. Ajusta las constantes del inicio:

| Constante | Qué poner |
|---|---|
| `SPREADSHEET_ID` | ID del Sheet del paso 2 |
| `ROOT_FOLDER_ID` | ID de la carpeta del paso 3 |
| `OWNER_EMAIL` | El Gmail dueño (recibe el código de administrador) |
| `APP_URL` | Enlace público de la PWA (paso 5) |
| `APP_PIN` | Opcional: PIN extra global (déjalo `''` si no) |
| `TZ` | Zona horaria, por defecto `America/Bogota` |
| `CORREGIMIENTOS_DEFECTO` | Lista usada si el Sheet no tiene pestañas de corregimientos |

5. Guarda (Ctrl+S) y **ejecuta una vez** una función cualquiera para autorizar permisos:
   aparecerá **"Se requiere autorización" → Revisar permisos → cuenta → Permitir**
   (permisos: Drive, Hojas de cálculo, enviar correo).
6. **Implementar → Nueva implementación → ⚙ Aplicación web**
   - Descripción: `REGISTRO UMATA 2027 API`
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - **Implementar** y copia la URL que termina en `/exec`.
7. Cada vez que cambies el código: **Implementar → Gestionar implementaciones → ✏️ Editar → Versión: Nueva versión → Implementar** (la URL `/exec` no cambia).

> Prueba rápida: abre `…/exec?action=ping` en el navegador; debe responder `{"ok":true,"version":"2.1",...}`.

## Paso 5 · Publicar la PWA

**Opción A · GitHub Pages (la usada aquí):**

```powershell
cd registro-umata-2027
git init -b main
git add -A
git commit -m "REGISTRO UMATA 2027"
gh repo create registro-umata-2027 --public --source . --remote origin --push
gh api -X POST repos/TU_USUARIO/registro-umata-2027/pages -f "source[branch]=main" -f "source[path]=/docs"
```

Queda en `https://TU_USUARIO.github.io/registro-umata-2027/`.
*(Pages gratuito requiere repositorio público; el repo no debe contener datos personales.)*

**Opción B · Otro hosting estático:** sube el contenido de `web/` a Netlify, Cloudflare Pages, etc. (debe ser HTTPS para que funcionen cámara, GPS y modo offline).

**Conectar la PWA con el backend:** en `web/index.html` (y `docs/index.html`) cambia:

```js
var CONFIG_URL_DEFECTO = 'https://script.google.com/macros/s/TU_ID/exec';
```

O dentro de la app: **Ajustes → URL de la aplicación web → Guardar conexión** (se guarda solo en ese dispositivo).

## Paso 6 · Primer ingreso

1. Abre la PWA → **Iniciar sesión**.
2. Correo: el `OWNER_EMAIL`. Código: el que llega por correo
   (la primera vez se crea la fila del dueño con un código aleatorio y se envía a su Gmail;
   también se puede ver en la pestaña `USUARIOS_APP`, columna `CODIGO`).
3. Entra a **Admin** para invitar gente.

## Paso 7 · Usuarios y permisos

En **Admin**:

| Acción | Efecto |
|---|---|
| Invitar usuario (correo, nombre, rol) | Autoriza + envía correo con enlace y código |
| Rol Usuario ↔ Administrador | Usuario: solo Registrar/Registros y editar. Admin: todo (Ajustes, Admin, eliminar registros, invitar) |
| Activar / Desactivar | Bloquea o permite el ingreso |
| 🗑️ Eliminar | Borra definitivamente el vínculo (si se reinvita, entra con el rol que le den) |

- La fecha/hora de visita se llena sola y **solo el administrador puede cambiarla** al editar.
- Toda edición deja la nota `[Editado por correo · fecha hora]` en OBSERVACIONES.
- Un registro no se guarda sin al menos una foto (se valida en la app **y** en el backend).

## Paso 8 · Estructura que se crea sola en Drive

```
UMATA_2027_BASE_Y_EVIDENCIAS
 └─ Evidencias
     └─ CORREGIMIENTO
         └─ VEREDA
             └─ NOMBRE COMPLETO - NOMBRE PREDIO - FECHA
                 ├─ <ID_REGISTRO>-F01.jpg
                 ├─ <ID_REGISTRO>-F02.jpg
                 └─ <ID_REGISTRO>-F03.jpg
```

## Paso 9 · AppSheet (opcional)

La otra app (AppSheet) lee las mismas tablas:

1. `Data → Tables → + New Table` → `REGISTRO_CAMPO` y `EVIDENCIAS_FOTOS` (fuente Google Sheets del paso 2).
2. En `EVIDENCIAS_FOTOS`: `ID_FOTO` Key con `Initial value UNIQUEID()`, `ID_REGISTRO` tipo Ref a `REGISTRO_CAMPO` con **Is a part of?**, `FOTO` tipo Image.
3. `FOTO → Image/File folder path`:
   `CONCATENATE("Evidencias/", [ID_REGISTRO].[CORREGIMIENTO], "/", [ID_REGISTRO].[VEREDA_SECTOR], "/", [ID_REGISTRO].[NOMBRE_COMPLETO], " - ", [ID_REGISTRO].[NOMBRE_FINCA_PREDIO], " - ", [ID_REGISTRO].[FECHA_VERIFICACION])`
4. `Settings → Information → Default app folder` = `/UMATA_2027_BASE_Y_EVIDENCIAS`.
5. Ojo: AppSheet cobra por usuario; la PWA no.

## Paso 10 · Mantenimiento

- **Respaldos**: copia el Sheet de vez en cuando (Archivo → Hacer una copia) o exporta los registros.
- **Cuotas** (cuenta Gmail gratuita): ~90 min/día de ejecución del backend, 100 correos/día, 15 GB de Drive.
  Con 10–20 personas × 5 registros/día alcanza, pero vigila el espacio de Drive (~250 KB por foto).
- **Actualizar la app**: al cambiar `web/`, copiar también a `docs/` y subir la versión del caché en `web/sw.js` (`umata-2027-vNN`). El service worker carga primero la red, así los celulares toman la última versión.
- **Datos personales**: no subir registros reales al repositorio público (la carpeta `respaldos/` está excluida en `.gitignore`).

---

## Lista rápida para una cuenta nueva

- [ ] Sheet creado → `SPREADSHEET_ID`
- [ ] Carpeta Drive creada → `ROOT_FOLDER_ID`
- [ ] `Codigo.gs` pegado con las constantes cambiadas
- [ ] Permisos autorizados
- [ ] Implementación web `/exec` creada
- [ ] `CONFIG_URL_DEFECTO` actualizado en `web/index.html` y `docs/index.html`
- [ ] PWA publicada (GitHub Pages / Netlify / …)
- [ ] Primer login con `OWNER_EMAIL` + código del correo
- [ ] Usuarios invitados desde Admin
- [ ] Prueba: registrar con 3 fotos → verificar carpeta en Drive
