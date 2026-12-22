/**********************************************************************
 * REGISTRO UMATA 2027 · Backend API (Google Apps Script) v2.0
 * Base de datos: Google Sheet (pestaña REGISTRO_CAMPO)
 * Evidencias:    Google Drive (carpeta UMATA_2027_BASE_Y_EVIDENCIAS)
 *
 * Se usa desde la PWA offline (carpeta web/):
 *  - Lecturas:  GET  ?action=...&callback=fn  (JSONP)
 *  - Escrituras: POST JSON (text/plain, no-cors), idempotentes por ID
 *
 * Desplegar: Implementar > Nueva implementación > Aplicación web
 *   Ejecutar como: Yo | Quién tiene acceso: Cualquier usuario
 **********************************************************************/

const SPREADSHEET_ID = '18UdMJnPLkT_mbwdndza-qtoSaB3HJpniZiIcoPsZc78';
const ROOT_FOLDER_ID  = '1a0i6SJ83BuCffGGxt_PxQ_zQLHSDsBm9';
const TABLE           = 'REGISTRO_CAMPO';
const PHOTOS_TABLE    = 'EVIDENCIAS_FOTOS';
const PHOTOS_FOLDER   = 'Evidencias';
const APP_PIN         = ''; // Opcional: ej. '1234' para exigir PIN en la app
const TZ              = 'America/Bogota';

const HEADERS = ['ID_REGISTRO','CORREGIMIENTO','EDAD','NOMBRE_COMPLETO','IDENTIFICACION_CC',
  'TELEFONO','CORREO_ELECTRONICO','GENERO','AFRO','PERTENECE_ASOCIACION','NOMBRE_ASOCIACION',
  'CONSEJO_COMUNITARIO_AFRO','TRANSFORMACION_ALIMENTOS','VEREDA_SECTOR','NOMBRE_FINCA_PREDIO',
  'AREA_PREDIO','UNIDAD_AREA','TIPO_CULTIVO','TIEMPO_CULTIVO','UBICACION_GPS','LATITUD','LONGITUD',
  'ALTITUD_MSNM','FECHA_VERIFICACION','PUNTAJE','PERSONAL_RESPONSABLE','N_ACTA_VISITA',
  'OBSERVACIONES','CARPETA_EVIDENCIAS'];

const PHOTO_HEADERS = ['ID_FOTO', 'ID_REGISTRO', 'FOTO'];
const NUMERICOS = ['EDAD','AREA_PREDIO','LATITUD','LONGITUD','ALTITUD_MSNM','PUNTAJE'];
const REQUERIDOS = ['CORREGIMIENTO','NOMBRE_COMPLETO','IDENTIFICACION_CC'];
const NO_CORREGIMIENTOS = ['REGISTRO_CAMPO','EVIDENCIAS_FOTOS','CONSOLIDADO_GENERAL','SELECCIONADOS_TOP'];
const CORREGIMIENTOS_DEFECTO = ['SALADITO','LA_BUITRERA','VILLACARMELO','EL_HORMIGUERO','GOLONDRINAS',
  'LA_PAZ','MONTEBELLO','PICHINDE','NAVARRO','LA_ELVIRA','LA_LEONERA','FELIDIA','LOS_ANDES',
  'LA_CASTILLA','PANCE'];

/* ============================ Web API ============================ */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var res = route_(p.action || 'ping', {
    pin: p.pin || '',
    q: p.q || '',
    tipo: p.tipo || '',
    ids: p.ids ? String(p.ids).split(',') : []
  });
  return responder_(res, p.callback || '');
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { body = {}; }
  var res = route_(body.action || '', body);
  return responder_(res, ''); // el cliente no-cors no lee esta respuesta; se confirma con GET ?action=estado
}

function responder_(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) callback = 'cb';
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function route_(action, d) {
  try {
    checkPin_(d.pin);
    switch (action) {
      case 'ping':    return { ok: true, version: '2.0', ts: Date.now() };
      case 'bootstrap': return apiBootstrap_();
      case 'listar':  return apiListar_(d.q);
      case 'estado':  return apiEstado_(d.tipo, d.ids);
      case 'guardar': return apiGuardar_(d.idRegistro, d.datos);
      case 'foto':    return apiSubirFoto_(d.idRegistro, d.idFoto, d.mime, d.base64);
      default:        return { ok: false, error: 'Acción desconocida: ' + action };
    }
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/* ============================ Acciones ============================ */

/** Configuración inicial para el formulario (corregimientos, personal, cultivos). */
function apiBootstrap_() {
  const sh = ensureSheet_(TABLE, HEADERS);
  const headers = getHeaders_(sh);
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const corregimientos = ss.getSheets().map(function (s) { return s.getName(); })
    .filter(function (n) { return n.indexOf('EST_') !== 0 && NO_CORREGIMIENTOS.indexOf(n) === -1; });
  if (!corregimientos.length) corregimientos.push.apply(corregimientos, CORREGIMIENTOS_DEFECTO);
  return {
    ok: true,
    corregimientos: corregimientos,
    personal: valoresUnicos_(sh, headers, 'PERSONAL_RESPONSABLE'),
    cultivos: valoresUnicos_(sh, headers, 'TIPO_CULTIVO'),
    hoy: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')
  };
}
function valoresUnicos_(sh, headers, col) {
  const idx = headers.indexOf(col);
  if (idx === -1 || sh.getLastRow() < 2) return [];
  const vals = sh.getRange(2, idx + 1, sh.getLastRow() - 1, 1).getValues();
  const vistos = {}, out = [];
  vals.forEach(function (r) { const v = limpiar_(r[0]); if (v && !vistos[v]) { vistos[v] = 1; out.push(v); } });
  return out;
}

/** Lista registros (más recientes primero) con conteo de fotos. */
function apiListar_(q) {
  const sh = ensureSheet_(TABLE, HEADERS);
  const headers = getHeaders_(sh);
  const last = sh.getLastRow();
  const fotosPorReg = conteoFotos_();
  const tzHoja = sh.getParent().getSpreadsheetTimeZone() || TZ;
  const out = [];
  if (last >= 2) {
    const values = sh.getRange(2, 1, last - 1, headers.length).getValues();
    const filtro = limpiar_(q || '').toLowerCase();
    for (var r = 0; r < values.length; r++) {
      const o = {};
      for (var c = 0; c < headers.length; c++) {
        var v = values[r][c];
        if (Object.prototype.toString.call(v) === '[object Date]') v = Utilities.formatDate(v, tzHoja, 'yyyy-MM-dd');
        o[headers[c]] = v;
      }
      if (!o.ID_REGISTRO) continue;
      o._fotos = fotosPorReg[String(o.ID_REGISTRO)] || 0;
      if (filtro) {
        const txt = [o.ID_REGISTRO, o.NOMBRE_COMPLETO, o.IDENTIFICACION_CC, o.CORREGIMIENTO, o.TELEFONO,
          o.VEREDA_SECTOR, o.NOMBRE_FINCA_PREDIO].join(' ').toLowerCase();
        if (txt.indexOf(filtro) === -1) continue;
      }
      out.push(o);
    }
  }
  return { ok: true, total: out.length, registros: out.reverse().slice(0, 500) };
}

/** Devuelve qué IDs ya existen: tipo=registro (REGISTRO_CAMPO) o tipo=foto (EVIDENCIAS_FOTOS). */
function apiEstado_(tipo, ids) {
  ids = (ids || []).map(function (x) { return limpiar_(x); }).filter(function (x) { return !!x; });
  const existe = {};
  ids.forEach(function (id) { existe[id] = false; });
  if (!ids.length) return { ok: true, existe: existe };
  if (tipo === 'foto') {
    const ph = ensureSheet_(PHOTOS_TABLE, PHOTO_HEADERS);
    const ultima = ph.getLastRow();
    if (ultima >= 2) {
      ph.getRange(2, 1, ultima - 1, 1).getValues().forEach(function (r) {
        const id = limpiar_(r[0]); if (id in existe) existe[id] = true;
      });
    }
  } else {
    const sh = ensureSheet_(TABLE, HEADERS);
    const headers = getHeaders_(sh);
    const idx = headers.indexOf('ID_REGISTRO');
    if (idx !== -1 && sh.getLastRow() >= 2) {
      sh.getRange(2, idx + 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) {
        const id = limpiar_(r[0]); if (id in existe) existe[id] = true;
      });
    }
  }
  return { ok: true, existe: existe };
}

/** Guarda un registro. Idempotente: si el ID ya existe no duplica. */
function apiGuardar_(idRegistro, datos) {
  datos = datos || {};
  idRegistro = limpiar_(idRegistro || datos.ID_REGISTRO || '');
  if (!idRegistro) return { ok: false, error: 'Falta ID_REGISTRO' };
  if (!/^[A-Za-z0-9_\-\.]{3,60}$/.test(idRegistro)) return { ok: false, error: 'ID_REGISTRO inválido' };

  const lock = bloquear_();
  if (!lock.ok) return lock;
  try {
    const sh = ensureSheet_(TABLE, HEADERS);
    const headers = getHeaders_(sh);
    if (buscarFila_(sh, headers, 'ID_REGISTRO', idRegistro)) {
      return { ok: true, id: idRegistro, existente: true };
    }
    for (var i = 0; i < REQUERIDOS.length; i++) {
      const f = REQUERIDOS[i];
      if (!String(datos[f] == null ? '' : datos[f]).trim()) {
        return { ok: false, error: 'Falta el campo obligatorio: ' + f };
      }
    }
    const ahora = new Date();
    const row = headers.map(function (h) {
      if (h === 'ID_REGISTRO') return idRegistro;
      if (h === 'CARPETA_EVIDENCIAS') return '';
      var v = datos[h];
      if (v == null || v === '') {
        if (h === 'FECHA_VERIFICACION') return Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd');
        return '';
      }
      if (NUMERICOS.indexOf(h) !== -1) {
        var n = Number(String(v).replace(',', '.'));
        return isNaN(n) ? '' : n;
      }
      return limpiar_(v);
    });
    sh.appendRow(row);
    return { ok: true, id: idRegistro, existente: false };
  } finally { lock.release(); }
}

/** Sube una foto (base64) a Drive y agrega fila en EVIDENCIAS_FOTOS. Idempotente por ID_FOTO. */
function apiSubirFoto_(idRegistro, idFoto, mime, base64) {
  idRegistro = limpiar_(idRegistro || '');
  idFoto = limpiar_(idFoto || '');
  if (!idRegistro) return { ok: false, error: 'Falta ID_REGISTRO' };
  if (!idFoto) return { ok: false, error: 'Falta ID_FOTO' };
  if (!/^[A-Za-z0-9_\-\.]{3,80}$/.test(idFoto)) return { ok: false, error: 'ID_FOTO inválido' };
  if (!base64) return { ok: false, error: 'Foto vacía' };
  if (base64.length > 12 * 1024 * 1024) return { ok: false, error: 'La foto es demasiado grande (máx 8 MB)' };
  mime = /^image\/(jpeg|png|webp)$/.test(mime || '') ? mime : 'image/jpeg';

  const lock = bloquear_();
  if (!lock.ok) return lock;
  try {
    const ph = ensureSheet_(PHOTOS_TABLE, PHOTO_HEADERS);
    if (existeFoto_(ph, idFoto)) return { ok: true, idFoto: idFoto, existente: true };

    const sh = ensureSheet_(TABLE, HEADERS);
    const headers = getHeaders_(sh);
    const fila = buscarFila_(sh, headers, 'ID_REGISTRO', idRegistro);
    if (!fila) return { ok: false, error: 'No existe el registro ' + idRegistro };
    const datos = leerFila_(sh, headers, fila);

    const folder = carpetaEvidencias_(datos);
    const ext = mime === 'image/png' ? '.png' : (mime === 'image/webp' ? '.webp' : '.jpg');
    let nombre = idFoto + ext;
    if (folder.getFilesByName(nombre).hasNext()) nombre = idFoto + '-' + Date.now() + ext;

    const blob = Utilities.newBlob(Utilities.base64Decode(base64), mime, nombre);
    const file = folder.createFile(blob);
    const url = file.getUrl();

    ph.appendRow([idFoto, idRegistro, url]);
    if (!datos.CARPETA_EVIDENCIAS) {
      sh.getRange(fila, headers.indexOf('CARPETA_EVIDENCIAS') + 1).setValue(folder.getUrl());
    }
    return { ok: true, idFoto: idFoto, url: url, carpeta: folder.getUrl(), existente: false };
  } finally { lock.release(); }
}

/* ============================ Utilidades ============================ */
function checkPin_(pin) {
  if (APP_PIN && String(pin == null ? '' : pin) !== APP_PIN) throw new Error('PIN incorrecto');
}
function bloquear_() {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(30000); } catch (e) { return { ok: false, error: 'Ocupado, intenta de nuevo.' }; }
  return { ok: true, release: function () { try { lock.releaseLock(); } catch (e) {} } };
}
function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }

function ensureSheet_(name, headers) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  } else if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sh;
}
function getHeaders_(sh) {
  const n = Math.max(1, sh.getLastColumn());
  return sh.getRange(1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); })
    .filter(function (h) { return h !== ''; });
}
function buscarFila_(sh, headers, col, valor) {
  const idx = headers.indexOf(col);
  if (idx === -1 || sh.getLastRow() < 2) return 0;
  const vals = sh.getRange(2, idx + 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) if (limpiar_(vals[i][0]) === valor) return i + 2;
  return 0;
}
function existeFoto_(ph, idFoto) {
  const last = ph.getLastRow();
  if (last < 2) return false;
  const vals = ph.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) if (limpiar_(vals[i][0]) === idFoto) return true;
  return false;
}
function conteoFotos_() {
  const ss = ss_();
  const ph = ss.getSheetByName(PHOTOS_TABLE);
  const out = {};
  if (!ph || ph.getLastRow() < 2) return out;
  const vals = ph.getRange(2, 2, ph.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    const id = limpiar_(vals[i][0]); if (id) out[id] = (out[id] || 0) + 1;
  }
  return out;
}
function leerFila_(sh, headers, fila) {
  const vals = sh.getRange(fila, 1, 1, headers.length).getValues()[0];
  const o = {};
  for (var i = 0; i < headers.length; i++) o[headers[i]] = vals[i];
  return o;
}
/**
 * Carpeta de evidencias de un registro:
 * UMATA_2027_BASE_Y_EVIDENCIAS / Evidencias / NOMBRE_COMPLETO / NOMBRE_FINCA_PREDIO / N_ACTA_VISITA
 * (las tres fotos de evidencia quedan dentro de esa subcarpeta)
 */
function carpetaEvidencias_(datos) {
  datos = datos || {};
  const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const ev = getOrCreateFolder_(root, PHOTOS_FOLDER);
  const f1 = getOrCreateFolder_(ev, sanitizarNombre_(datos.NOMBRE_COMPLETO || 'SIN_NOMBRE'));
  const f2 = getOrCreateFolder_(f1, sanitizarNombre_(datos.NOMBRE_FINCA_PREDIO || 'SIN_PREDIO'));
  return getOrCreateFolder_(f2, sanitizarNombre_(datos.N_ACTA_VISITA || 'SIN_ACTA'));
}
function getOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function sanitizarNombre_(s) {
  return String(s).replace(/[\\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim().substring(0, 120) || 'SIN_NOMBRE';
}
function limpiar_(v) {
  if (v == null) return '';
  var s = String(v).trim();
  // evita inyección de fórmulas sin dañar teléfonos que empiezan por +57
  if (/^[=@]/.test(s) || /^[+\-][^0-9\s]/.test(s)) s = "'" + s;
  return s;
}
