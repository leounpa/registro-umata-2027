# Copia en KoboToolbox · REGISTRO UMATA

Formulario ya armado para importar: **`REGISTRO_UMATA_XLSForm.xlsx`** (generado con `generar_xlsform.py`).

## Cómo importarlo (en tu cuenta Kobo)
1. Entra a https://kf.kobotoolbox.org (o el servidor de tu institución) y crea el proyecto.
2. **Nuevo → Subir un XLSForm** (o "Importar" → "Cargar archivo") y elige `REGISTRO_UMATA_XLSForm.xlsx`.
3. Toca **Implementar (Deploy)**.
4. **Recolectar datos**:
   - Con **KoBoCollect** (Android, funciona sin internet): instala la app, inicia sesión con tu cuenta y descarga el formulario.
   - O con el **enlace web (Enketo)** del formulario.
5. En **Configuración → Compartir** del proyecto, agrega a las personas que van a registrar (cada una con su cuenta Kobo).

## Qué contiene el formulario
- Datos del productor: corregimiento, nombre, cédula, edad, género, teléfono, correo, grupo étnico, asociación, consejo comunitario, transformación.
- Finca: vereda, predio, área y unidad, cultivo y tiempo.
- GPS: captura la ubicación y calcula latitud, longitud y altitud.
- Visita: fecha y hora automática, puntaje, responsable, n.º de acta, observaciones.
- Evidencias: hasta 3 fotos en un grupo repetible (mínimo 1 obligatoria).

## Lo que cambia frente a la PWA
| | PWA actual | Kobo |
|---|---|---|
| Formulario y offline | ✅ | ✅ |
| Fotos en tu Drive con carpetas por corregimiento/vereda | ✅ automático | ❌ las fotos quedan en el servidor Kobo |
| Sello en la foto (DAGMA + ubicación) | ✅ | ❌ foto original |
| Alertar cédula repetida | ✅ | ❌ (no puede consultar el servidor sin internet) |
| Panel Admin, invitaciones por correo | ✅ | Se maneja con cuentas y permisos de Kobo |
| Hojas EST_, consolidado y gráficos | ✅ en tu Sheet | Se hacen al exportar los datos |

Si decides usarlo, los datos de Kobo se pueden exportar (XLS/CSV) y cargar al mismo Google Sheet para que sigan funcionando las hojas de estadística y el consolidado (habría que ajustar las fórmulas al formato de exportación de Kobo).
