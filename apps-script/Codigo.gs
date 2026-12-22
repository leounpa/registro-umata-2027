/**********************************************************************
 * REGISTRO UMATA · Backend API (Google Apps Script) v2.1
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
const USERS_TABLE   = 'USUARIOS_APP';
const RESP_TABLE    = 'EST_RESPONSABLES';
const CONSOLIDADO_TABLE = 'CONSOLIDADO DE PRODUCCIÓN';
const USER_HEADERS  = ['EMAIL', 'NOMBRE', 'CARGO', 'ROL', 'CODIGO', 'ESTADO', 'CREADO'];
const OWNER_EMAIL   = 'leounpa@gmail.com'; // correo dueño de la app
const APP_URL       = 'https://leounpa.github.io/registro-umata-2027/'; // enlace público de la PWA
const NUMERICOS = ['EDAD','AREA_PREDIO','LATITUD','LONGITUD','ALTITUD_MSNM','PUNTAJE'];
const REQUERIDOS = ['CORREGIMIENTO','NOMBRE_COMPLETO','IDENTIFICACION_CC'];
const NO_CORREGIMIENTOS = ['REGISTRO_CAMPO','EVIDENCIAS_FOTOS','CONSOLIDADO_GENERAL','SELECCIONADOS_TOP','USUARIOS_APP','CONSOLIDADO DE PRODUCCIÓN'];
const CORREGIMIENTOS_DEFECTO = ['SALADITO','LA_BUITRERA','VILLACARMELO','EL_HORMIGUERO','GOLONDRINAS',
  'LA_PAZ','MONTEBELLO','PICHINDE','NAVARRO','LA_ELVIRA','LA_LEONERA','FELIDIA','LOS_ANDES',
  'LA_CASTILLA','PANCE'];

/* ============================ Web API ============================ */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var res = route_(p.action || 'ping', {
    pin: p.pin || '',
    email: p.email || '',
    codigo: p.codigo || '',
    nombre: p.nombre || '',
    telefono: p.telefono || '',
    corregimiento: p.corregimiento || '',
    nuevoEmail: p.nuevoEmail || '',
    usuarioEmail: p.usuarioEmail || '',
    rol: p.rol || '',
    cargo: p.cargo || '',
    estado: p.estado || '',
    idRegistro: p.idRegistro || '',
    datos: p.datos || '',
    codigoNuevo: p.codigoNuevo || '',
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
    // Acciones públicas (no requieren sesión)
    switch (action) {
      case 'ping':   return { ok: true, version: '2.1', ts: Date.now() };
      case 'acceso': return apiAcceso_(d.email, d.codigo);
      case 'solicitar': return apiSolicitar_(d.email, d.nombre, d.telefono, d.corregimiento);
      default: break;
    }
    // Requieren usuario autorizado
    const sesion = apiSesion_(d.email, d.codigo);
    switch (action) {
      case 'bootstrap': return apiBootstrap_();
      case 'listar':  return apiListar_(d.q);
      case 'estado':  return apiEstado_(d.tipo, d.ids);
      case 'guardar': return apiGuardar_(d.idRegistro, d.datos, sesion);
      case 'actualizar': return apiActualizar_(d.idRegistro, d.datos, sesion);
      case 'responsables': return apiResponsables_(sesion);
      case 'consolidado': return apiConsolidado_(sesion);
      case 'foto':    return apiSubirFoto_(d.idRegistro, d.idFoto, d.mime, d.base64);
      case 'eliminar': return apiEliminar_(d.idRegistro, sesion);
      case 'cambiarCodigo': return apiCambiarCodigo_(d.codigoNuevo, sesion);
      case 'usuarios': return apiUsuariosListar_(sesion);
      case 'usuarioAgregar': return apiUsuarioAgregar_(d.nuevoEmail, d.nombre, d.rol, d.cargo, sesion);
      case 'usuarioEliminar': return apiUsuarioEliminar_(d.usuarioEmail, sesion);
      case 'usuarioActualizar': return apiUsuarioActualizar_(d.usuarioEmail, d.estado, d.rol, sesion);
      case 'usuarioBorrar': return apiUsuarioBorrar_(d.usuarioEmail, sesion);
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
  const out = [];
  if (last >= 2) {
    const values = sh.getRange(2, 1, last - 1, headers.length).getValues();
    const display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
    const filtro = limpiar_(q || '').toLowerCase();
    for (var r = 0; r < values.length; r++) {
      const o = {};
      for (var c = 0; c < headers.length; c++) {
        var v = values[r][c];
        if (Object.prototype.toString.call(v) === '[object Date]') v = display[r][c];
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
function apiGuardar_(idRegistro, datos, sesion) {
  datos = datos || {};
  if (sesion && sesion.nombre) datos.PERSONAL_RESPONSABLE = sesion.nombre;
  idRegistro = limpiar_(idRegistro || datos.ID_REGISTRO || '');
  if (!idRegistro) return { ok: false, error: 'Falta ID_REGISTRO' };
  if (!/^[A-Za-z0-9_\-\.]{3,60}$/.test(idRegistro)) return { ok: false, error: 'ID_REGISTRO inválido' };
  if (!(Number(datos._nFotos || 0) >= 1)) return { ok: false, error: 'El registro debe incluir al menos una foto de evidencia' };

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
        if (h === 'FECHA_VERIFICACION') return Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd HH:mm');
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

/** Edita un registro existente y deja en OBSERVACIONES la nota de quién lo editó. */
function apiActualizar_(idRegistro, datos, sesion) {
  idRegistro = limpiar_(idRegistro || '');
  if (!idRegistro) return { ok: false, error: 'Falta ID_REGISTRO' };
  if (typeof datos === 'string') {
    try { datos = JSON.parse(datos); } catch (e) { return { ok: false, error: 'Datos inválidos' }; }
  }
  datos = datos || {};
  const lock = bloquear_();
  if (!lock.ok) return lock;
  try {
    const sh = ensureSheet_(TABLE, HEADERS);
    const headers = getHeaders_(sh);
    const fila = buscarFila_(sh, headers, 'ID_REGISTRO', idRegistro);
    if (!fila) return { ok: false, error: 'No existe el registro ' + idRegistro };
    const actual = sh.getRange(fila, 1, 1, headers.length).getValues()[0];
    const nota = '[Editado por ' + sesion.email + ' · ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') + ']';
    const filaNueva = headers.map(function (h, i) {
      if (h === 'ID_REGISTRO' || h === 'CARPETA_EVIDENCIAS') return actual[i];
      if (h === 'FECHA_VERIFICACION' && sesion.rol !== 'ADMIN') return actual[i];
      var v = datos[h];
      if (h === 'OBSERVACIONES') {
        var obs = String(v == null ? '' : v).trim();
        return (obs ? obs + '\n' : '') + nota;
      }
      if (v === undefined) return actual[i];
      if (NUMERICOS.indexOf(h) !== -1 && v !== '') {
        var n = Number(String(v).replace(',', '.'));
        return isNaN(n) ? '' : n;
      }
      return v === '' ? '' : limpiar_(v);
    });
    sh.getRange(fila, 1, 1, headers.length).setValues([filaNueva]);
    return { ok: true, id: idRegistro, nota: nota };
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

/* ============================ Usuarios y acceso ============================ */

/** Abre la pestaña de usuarios y le agrega la columna CARGO si falta (migración). */
function ensureUsers_() {
  const sh = ensureSheet_(USERS_TABLE, USER_HEADERS);
  const headers = getHeaders_(sh);
  if (headers.indexOf('CARGO') === -1) {
    const pos = headers.indexOf('NOMBRE') !== -1 ? headers.indexOf('NOMBRE') + 2 : headers.length + 1;
    sh.insertColumnBefore(pos);
    sh.getRange(1, pos).setValue('CARGO');
    const h2 = getHeaders_(sh);
    const filaDueno = buscarFila_(sh, h2, 'EMAIL', OWNER_EMAIL);
    const colCargo = h2.indexOf('CARGO') + 1;
    if (filaDueno && colCargo && !sh.getRange(filaDueno, colCargo).getValue()) sh.getRange(filaDueno, colCargo).setValue('JEFE');
  }
  return sh;
}

/** Arma la fila de usuario en el orden real de columnas de la hoja. */
function filaUsuario_(sh, obj) {
  const headers = getHeaders_(sh);
  return headers.map(function (h) { return obj[h] != null ? obj[h] : ''; });
}

/** Devuelve la sesión del usuario o lanza error si no está autorizado. */
function apiSesion_(email, codigo) {
  email = String(email == null ? '' : email).trim().toLowerCase();
  codigo = String(codigo == null ? '' : codigo).trim();
  if (!email) throw new Error('No autorizado: falta el correo.');
  const sh = ensureUsers_();
  ensureOwner_(sh);
  const headers = getHeaders_(sh);
  const fila = buscarFila_(sh, headers, 'EMAIL', email);
  if (!fila) throw new Error('No autorizado: ' + email + ' no tiene acceso. Pide una invitación al administrador.');
  const u = leerFila_(sh, headers, fila);
  if (String(u.ESTADO || '').toUpperCase() !== 'ACTIVO') throw new Error('No autorizado: el acceso de ' + email + ' está inactivo.');
  if (String(u.CODIGO || '').trim() !== codigo) throw new Error('No autorizado: el código es incorrecto.');
  return { email: email, nombre: String(u.NOMBRE || email), cargo: String(u.CARGO || ''), rol: String(u.ROL || 'USUARIO').toUpperCase() };
}

/** Crea la fila del dueño de la app si no existe (con código enviado por correo). */
function ensureOwner_(sh) {
  const headers = getHeaders_(sh);
  if (buscarFila_(sh, headers, 'EMAIL', OWNER_EMAIL)) return;
  const codigo = codigoAleatorio_();
  sh.appendRow(filaUsuario_(sh, { EMAIL: OWNER_EMAIL, NOMBRE: 'Administrador', CARGO: 'JEFE', ROL: 'ADMIN', CODIGO: codigo, ESTADO: 'ACTIVO', CREADO: new Date() }));
  try {
    MailApp.sendEmail(OWNER_EMAIL, 'REGISTRO UMATA · tu código de administrador',
      'Hola,\n\nTu código de acceso como administrador de REGISTRO UMATA es: ' + codigo +
      '\n\nPuedes verlo o cambiarlo en la pestaña ' + USERS_TABLE + ' del Google Sheet.');
  } catch (e) { /* si falla el correo, el código queda en el Sheet */ }
}

function codigoAleatorio_() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 6; i++) c += chars.charAt(Math.floor(Math.random() * chars.length));
  return c;
}

/** Login: valida correo + código y devuelve el rol. */
function apiAcceso_(email, codigo) {
  const s = apiSesion_(email, codigo);
  return { ok: true, email: s.email, nombre: s.nombre, cargo: s.cargo, rol: s.rol };
}

/** Solicitud de acceso: avisa al administrador por correo (no da acceso por sí sola). */
function apiSolicitar_(email, nombre, telefono, corregimiento) {
  email = String(email == null ? '' : email).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Correo inválido' };
  const destino = OWNER_EMAIL;
  const asunto = 'Solicitud de acceso · REGISTRO UMATA';
  const cuerpo = [
    'Solicitud de acceso a la aplicación REGISTRO UMATA:',
    '',
    'Correo: ' + email,
    'Nombre: ' + limpiar_(nombre || ''),
    'Teléfono: ' + limpiar_(telefono || ''),
    'Corregimiento: ' + limpiar_(corregimiento || ''),
    '',
    'Entra a la app como administrador → pestaña Admin → Invitar para darle acceso.'
  ].join('\n');
  try { MailApp.sendEmail(destino, asunto, cuerpo); }
  catch (e) { return { ok: false, error: 'No se pudo enviar la solicitud: ' + e }; }
  return { ok: true, enviado: true };
}

function apiUsuariosListar_(sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede ver los usuarios' };
  const sh = ensureUsers_();
  ensureOwner_(sh);
  const headers = getHeaders_(sh);
  const last = sh.getLastRow();
  const usuarios = [];
  if (last >= 2) {
    const vals = sh.getRange(2, 1, last - 1, headers.length).getValues();
    vals.forEach(function (r) {
      const o = {};
      headers.forEach(function (h, i) { o[h] = r[i]; });
      if (o.EMAIL) usuarios.push({ EMAIL: String(o.EMAIL), NOMBRE: String(o.NOMBRE || ''), CARGO: String(o.CARGO || ''), ROL: String(o.ROL || 'USUARIO'), CODIGO: String(o.CODIGO || ''), ESTADO: String(o.ESTADO || '') });
    });
  }
  return { ok: true, usuarios: usuarios };
}

function apiUsuarioAgregar_(email, nombre, rol, cargo, sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede invitar usuarios' };
  email = String(email == null ? '' : email).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Correo inválido' };
  rol = String(rol || '').toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USUARIO';
  cargo = limpiar_(cargo || '');
  nombre = limpiar_(nombre || '');
  const sh = ensureUsers_();
  const headers = getHeaders_(sh);
  const fila = buscarFila_(sh, headers, 'EMAIL', email);
  const codigo = codigoAleatorio_();
  if (fila) {
    sh.getRange(fila, headers.indexOf('CODIGO') + 1).setValue(codigo);
    sh.getRange(fila, headers.indexOf('ESTADO') + 1).setValue('ACTIVO');
    if (headers.indexOf('ROL') !== -1) sh.getRange(fila, headers.indexOf('ROL') + 1).setValue(rol);
    if (headers.indexOf('NOMBRE') !== -1 && nombre) sh.getRange(fila, headers.indexOf('NOMBRE') + 1).setValue(nombre);
    if (headers.indexOf('CARGO') !== -1 && cargo) sh.getRange(fila, headers.indexOf('CARGO') + 1).setValue(cargo);
  } else {
    sh.appendRow(filaUsuario_(sh, { EMAIL: email, NOMBRE: nombre, CARGO: cargo, ROL: rol, CODIGO: codigo, ESTADO: 'ACTIVO', CREADO: new Date() }));
  }
  const url = APP_URL;
  let invitacionEnviada = true, emailError = '';
  try {
    MailApp.sendEmail({
      to: email,
      subject: 'Invitación a REGISTRO UMATA',
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px">' +
        '<h2 style="color:#14532d">REGISTRO UMATA</h2>' +
        '<p>Hola' + (nombre ? ' <b>' + nombre + '</b>' : '') + ', te invitaron a usar la aplicación de registro en campo de la UMATA.</p>' +
        '<p><b>Enlace:</b> <a href="' + url + '">' + url + '</a></p>' +
        '<p><b>Tu correo:</b> ' + email + '<br><b>Tu código de acceso:</b> <span style="font-size:20px;letter-spacing:3px;font-weight:bold">' + codigo + '</span></p>' +
        '<p>Ingresa el correo y el código una sola vez en el celular. No compartas el código.</p>' +
        '</div>'
    });
  } catch (e) { invitacionEnviada = false; emailError = String((e && e.message) || e); }
  return { ok: true, email: email, rol: rol, codigo: codigo, invitacionEnviada: invitacionEnviada, emailError: emailError };
}

function apiUsuarioEliminar_(email, sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede quitar accesos' };
  email = String(email == null ? '' : email).trim().toLowerCase();
  if (!email) return { ok: false, error: 'Falta el correo' };
  if (email === String(OWNER_EMAIL).toLowerCase()) return { ok: false, error: 'No se puede quitar el acceso del dueño de la app' };
  const sh = ensureUsers_();
  const headers = getHeaders_(sh);
  const fila = buscarFila_(sh, headers, 'EMAIL', email);
  if (!fila) return { ok: false, error: 'Ese correo no está en la lista' };
  sh.getRange(fila, headers.indexOf('ESTADO') + 1).setValue('INACTIVO');
  return { ok: true, email: email };
}

/** Activa/desactiva o cambia el rol de un usuario. Solo administrador. */
function apiUsuarioActualizar_(email, estado, rol, sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede cambiar usuarios' };
  email = String(email == null ? '' : email).trim().toLowerCase();
  if (!email) return { ok: false, error: 'Falta el correo' };
  if (email === String(OWNER_EMAIL).toLowerCase()) return { ok: false, error: 'No se puede cambiar el acceso del dueño de la app' };
  const sh = ensureUsers_();
  const headers = getHeaders_(sh);
  const fila = buscarFila_(sh, headers, 'EMAIL', email);
  if (!fila) return { ok: false, error: 'Ese correo no está en la lista' };
  if (estado != null && estado !== '') {
    sh.getRange(fila, headers.indexOf('ESTADO') + 1).setValue(String(estado).toUpperCase() === 'ACTIVO' ? 'ACTIVO' : 'INACTIVO');
  }
  if (rol != null && rol !== '') {
    sh.getRange(fila, headers.indexOf('ROL') + 1).setValue(String(rol).toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USUARIO');
  }
  return { ok: true, email: email };
}

/** Borra definitivamente un usuario de la lista de acceso. Solo administrador. */
function apiUsuarioBorrar_(email, sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede eliminar usuarios' };
  email = String(email == null ? '' : email).trim().toLowerCase();
  if (!email) return { ok: false, error: 'Falta el correo' };
  if (email === String(OWNER_EMAIL).toLowerCase()) return { ok: false, error: 'No se puede eliminar al dueño de la app' };
  const sh = ensureUsers_();
  const headers = getHeaders_(sh);
  const fila = buscarFila_(sh, headers, 'EMAIL', email);
  if (!fila) return { ok: false, error: 'Ese correo no está en la lista' };
  sh.deleteRow(fila);
  return { ok: true, email: email };
}

/** Cambia el código de acceso del usuario que tiene la sesión. */
function apiCambiarCodigo_(codigoNuevo, sesion) {
  codigoNuevo = String(codigoNuevo == null ? '' : codigoNuevo).trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(codigoNuevo)) return { ok: false, error: 'El código debe tener entre 4 y 12 letras o números' };
  const sh = ensureUsers_();
  const headers = getHeaders_(sh);
  const fila = buscarFila_(sh, headers, 'EMAIL', sesion.email);
  if (!fila) return { ok: false, error: 'No se encontró tu usuario' };
  sh.getRange(fila, headers.indexOf('CODIGO') + 1).setValue(codigoNuevo);
  return { ok: true, email: sesion.email };
}

/** Elimina un registro (fila, fotos y carpeta de Drive). Solo administrador. */
function apiEliminar_(idRegistro, sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede eliminar registros' };
  idRegistro = limpiar_(idRegistro || '');
  if (!idRegistro) return { ok: false, error: 'Falta ID_REGISTRO' };
  const lock = bloquear_();
  if (!lock.ok) return lock;
  try {
    const sh = ensureSheet_(TABLE, HEADERS);
    const headers = getHeaders_(sh);
    const fila = buscarFila_(sh, headers, 'ID_REGISTRO', idRegistro);
    let carpeta = '';
    if (fila) {
      const datos = leerFila_(sh, headers, fila);
      carpeta = String(datos.CARPETA_EVIDENCIAS || '');
      sh.deleteRow(fila);
    }
    // filas de fotos del registro
    const ph = ensureSheet_(PHOTOS_TABLE, PHOTO_HEADERS);
    let fotos = 0;
    for (let k = ph.getLastRow(); k >= 2; k--) {
      if (String(ph.getRange(k, 2).getValue()).trim() === idRegistro) { ph.deleteRow(k); fotos++; }
    }
    // carpeta de evidencias a la papelera
    let carpetaBorrada = false;
    const mid = carpeta.match(/folders\/([A-Za-z0-9_-]+)/);
    if (mid) {
      try { DriveApp.getFolderById(mid[1]).setTrashed(true); carpetaBorrada = true; } catch (e) { /* ya no existe */ }
    }
    return { ok: true, id: idRegistro, filaEliminada: !!fila, fotosEliminadas: fotos, carpetaBorrada: carpetaBorrada };
  } finally { lock.release(); }
}

/** Actualiza EST_RESPONSABLES y CONSOLIDADO DE PRODUCCIÓN. Solo administrador. */
function apiResponsables_(sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede ver el consolidado' };
  const responsables = actualizarResponsables_();
  try { actualizarConsolidado_(); } catch (e) { /* el consolidado no bloquea el panel */ }
  return { ok: true, responsables: responsables };
}

function actualizarResponsables_() {
  const sh = ensureSheet_(TABLE, HEADERS);
  const headers = getHeaders_(sh);
  const idx = headers.indexOf('PERSONAL_RESPONSABLE');
  const counts = {};
  if (idx !== -1 && sh.getLastRow() >= 2) {
    sh.getRange(2, idx + 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) {
      const v = limpiar_(r[0]);
      if (v) counts[v] = (counts[v] || 0) + 1;
    });
  }
  const orden = Object.keys(counts).sort(function (a, b) { return (counts[b] - counts[a]) || a.localeCompare(b); }).slice(0, 25);
  const est = ensureSheet_(RESP_TABLE, ['', 'PERSONAL RESPONSABLE', 'ATENCIONES REALIZADAS']);
  est.getRange(5, 2, 25, 2).clearContent();
  if (orden.length) est.getRange(5, 2, orden.length, 2).setValues(orden.map(function (n) { return [n, counts[n]]; }));
  return orden.map(function (n) { return { nombre: n, atenciones: counts[n] }; });
}

/* ============================ Consolidado agrícola ============================ */

const HA_POR_UNIDAD = { 'HECTAREAS': 1, 'HECTÁREAS': 1, 'HA': 1, 'M2': 0.0001, 'M²': 0.0001, 'METROS CUADRADOS': 0.0001, 'FANEGADAS': 0.64, 'PLAZAS': 0.64 };

function apiConsolidado_(sesion) {
  if (sesion.rol !== 'ADMIN') return { ok: false, error: 'Solo el administrador puede ver el consolidado' };
  return { ok: true, resumen: actualizarConsolidado_() };
}

function normalizarClave_(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

/** Recalcula la pestaña CONSOLIDADO (áreas por corregimiento/vereda/ciudad y cultivos con %). Solo administrador. */
function actualizarConsolidado_() {
  const sh = ensureSheet_(TABLE, HEADERS);
  const headers = getHeaders_(sh);
  const last = sh.getLastRow();
  const ix = {};
  ['CORREGIMIENTO', 'VEREDA_SECTOR', 'AREA_PREDIO', 'UNIDAD_AREA', 'TIPO_CULTIVO'].forEach(function (h) { ix[h] = headers.indexOf(h); });
  const filas = last >= 2 ? sh.getRange(2, 1, last - 1, headers.length).getValues() : [];
  const porCorr = {}, porVereda = {}, cultivos = {};
  let areaTotal = 0, n = 0, sinArea = 0, menciones = 0;
  filas.forEach(function (r) {
    if (!limpiar_(r[0])) return;
    n++;
    const corr = limpiar_(r[ix.CORREGIMIENTO]) || 'SIN CORREGIMIENTO';
    const ver = limpiar_(r[ix.VEREDA_SECTOR]) || 'SIN VEREDA';
    const area = Number(String(r[ix.AREA_PREDIO] == null ? '' : r[ix.AREA_PREDIO]).replace(',', '.'));
    const unidad = String(r[ix.UNIDAD_AREA] == null ? '' : r[ix.UNIDAD_AREA]).trim().toUpperCase();
    const ha = (!isNaN(area) && area > 0) ? area * (HA_POR_UNIDAD[unidad] != null ? HA_POR_UNIDAD[unidad] : 1) : 0;
    if (!ha) sinArea++;
    areaTotal += ha;
    if (!porCorr[corr]) porCorr[corr] = { n: 0, ha: 0 };
    porCorr[corr].n++; porCorr[corr].ha += ha;
    const kv = corr + '||' + ver;
    if (!porVereda[kv]) porVereda[kv] = { corr: corr, ver: ver, n: 0, ha: 0 };
    porVereda[kv].n++; porVereda[kv].ha += ha;
    String(r[ix.TIPO_CULTIVO] == null ? '' : r[ix.TIPO_CULTIVO]).split(/[,;/]|\sy\s/i)
      .map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (c) {
        const k = normalizarClave_(c);
        if (!k) return;
        if (!cultivos[k]) cultivos[k] = { nombre: c.charAt(0).toUpperCase() + c.slice(1), n: 0 };
        cultivos[k].n++; menciones++;
      });
  });
  const corrs = Object.keys(porCorr).sort(function (a, b) { return porCorr[b].ha - porCorr[a].ha; });
  const veredas = Object.keys(porVereda).sort(function (a, b) { return porVereda[b].ha - porVereda[a].ha; });
  const tops = Object.keys(cultivos).sort(function (a, b) { return cultivos[b].n - cultivos[a].n; }).slice(0, 12);
  const totalMenciones = menciones || 1;

  const est = ensureSheet_(CONSOLIDADO_TABLE, ['CONSOLIDADO DE PRODUCCIÓN']);
  est.getCharts().forEach(function (c) { est.removeChart(c); });
  est.clear();
  est.setHiddenGridlines(true);
  est.getRange('A1').setValue('CONSOLIDADO DE PRODUCCIÓN · ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')).setFontWeight('bold').setFontSize(14);
  est.getRange('A2').setValue('Áreas convertidas a hectáreas (ha). Registros sin área: ' + sinArea).setFontColor('#666666');

  // TOTAL CIUDAD
  est.getRange(4, 1, 1, 3).setValues([['TOTAL CIUDAD', 'REGISTROS', 'AREA (ha)']]).setFontWeight('bold').setBackground('#dbe9d5');
  est.getRange(5, 1, 1, 3).setValues([['Todos los corregimientos', n, areaTotal]]);
  est.getRange(5, 3).setNumberFormat('0.00');

  // POR CORREGIMIENTO
  let f = 7;
  est.getRange(f, 1, 1, 4).setValues([['POR CORREGIMIENTO', 'REGISTROS', 'AREA (ha)', 'PROMEDIO (ha)']]).setFontWeight('bold').setBackground('#dbe9d5');
  const filaCorr = f + 1;
  if (corrs.length) {
    est.getRange(filaCorr, 1, corrs.length, 4).setValues(corrs.map(function (c) { return [c, porCorr[c].n, porCorr[c].ha, porCorr[c].n ? porCorr[c].ha / porCorr[c].n : 0]; }));
    est.getRange(filaCorr, 3, corrs.length, 2).setNumberFormat('0.00');
  }
  f = filaCorr + Math.max(corrs.length, 1) + 2;

  // POR VEREDA
  est.getRange(f, 1, 1, 4).setValues([['POR VEREDA', 'REGISTROS', 'AREA (ha)', 'PROMEDIO (ha)']]).setFontWeight('bold').setBackground('#dbe9d5');
  const filaVer = f + 1;
  if (veredas.length) {
    est.getRange(filaVer, 1, veredas.length, 4).setValues(veredas.map(function (k) { const v = porVereda[k]; return [v.corr + ' / ' + v.ver, v.n, v.ha, v.n ? v.ha / v.n : 0]; }));
    est.getRange(filaVer, 3, veredas.length, 2).setNumberFormat('0.00');
  }
  f = filaVer + Math.max(veredas.length, 1) + 2;

  // CULTIVOS
  est.getRange(f, 1, 1, 3).setValues([['CULTIVO', 'CANTIDAD', '% DEL TOTAL']]).setFontWeight('bold').setBackground('#dbe9d5');
  const filaCult = f + 1;
  if (tops.length) {
    est.getRange(filaCult, 1, tops.length, 3).setValues(tops.map(function (k) {
      return [cultivos[k].nombre, cultivos[k].n, Math.round(cultivos[k].n * 1000 / totalMenciones) / 10];
    }));
    est.getRange(filaCult, 3, tops.length, 1).setNumberFormat('0.0"%"');
  }
  est.getRange(f + Math.max(tops.length, 1) + 1, 1).setValue('Porcentaje sobre ' + menciones + ' menciones de cultivos (un registro puede tener varios).').setFontColor('#666666');
  est.autoResizeColumns(1, 4);

  // GRAFICOS
  if (corrs.length) {
    try {
      const ch1 = est.newChart().setChartType(Charts.ChartType.BAR)
        .addRange(est.getRange(filaCorr, 1, corrs.length, 1))
        .addRange(est.getRange(filaCorr, 3, corrs.length, 1))
        .setPosition(4, 6, 0, 0)
        .setOption('title', 'Área por corregimiento (ha)')
        .setOption('legend', { position: 'none' }).build();
      est.insertChart(ch1);
    } catch (e) { /* si no hay gráficos disponibles, quedan las tablas */ }
  }
  if (tops.length) {
    try {
      const ch2 = est.newChart().setChartType(Charts.ChartType.PIE)
        .addRange(est.getRange(filaCult, 1, tops.length, 2))
        .setPosition(filaCult, 6, 0, 0)
        .setOption('title', 'Cultivos más frecuentes').build();
      est.insertChart(ch2);
    } catch (e) {}
  }

  return {
    totalRegistros: n,
    areaTotalHa: Math.round(areaTotal * 100) / 100,
    sinArea: sinArea,
    corregimientos: corrs.map(function (c) { return { nombre: c, registros: porCorr[c].n, ha: Math.round(porCorr[c].ha * 100) / 100 }; }),
    cultivos: tops.map(function (k) { return { nombre: cultivos[k].nombre, cantidad: cultivos[k].n, porcentaje: Math.round(cultivos[k].n * 1000 / totalMenciones) / 10 }; })
  };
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
 * UMATA_2027_BASE_Y_EVIDENCIAS / Evidencias / CORREGIMIENTO / VEREDA / NOMBRE - PREDIO - FECHA
 * (las fotos quedan dentro con su ID y consecutivo)
 */
function carpetaEvidencias_(datos) {
  datos = datos || {};
  const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const ev = getOrCreateFolder_(root, PHOTOS_FOLDER);
  const f1 = getOrCreateFolder_(ev, sanitizarNombre_(datos.CORREGIMIENTO || 'SIN_CORREGIMIENTO'));
  const f2 = getOrCreateFolder_(f1, sanitizarNombre_(datos.VEREDA_SECTOR || 'SIN_VEREDA'));
  const fecha = datos.FECHA_VERIFICACION instanceof Date
    ? Utilities.formatDate(datos.FECHA_VERIFICACION, TZ, 'yyyy-MM-dd')
    : String(datos.FECHA_VERIFICACION || '').replace(/[T ]\d{2}:\d{2}.*$/, '').trim();
  const nombre = [datos.NOMBRE_COMPLETO || 'SIN_NOMBRE', datos.NOMBRE_FINCA_PREDIO || 'SIN_PREDIO', fecha || 'SIN_FECHA'].join(' - ');
  return getOrCreateFolder_(f2, sanitizarNombre_(nombre));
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
