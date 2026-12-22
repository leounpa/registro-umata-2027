# -*- coding: utf-8 -*-
"""
Genera la presentación REGISTRO UMATA (PowerPoint) con capturas de la interfaz.
Uso:  python presentacion\\generar_pptx.py
Salida: presentacion\\REGISTRO_UMATA.pptx
"""
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

BASE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(BASE, 'img')
LOGO = os.path.join(BASE, '..', 'web', 'icons', 'logo.png')
SALIDA = os.path.join(BASE, 'REGISTRO_UMATA.pptx')

VERDE_OSC = RGBColor(0x14, 0x53, 0x2D)
VERDE = RGBColor(0x1F, 0x7A, 0x45)
VERDE_CLARO = RGBColor(0xE8, 0xF5, 0xEC)
AZUL = RGBColor(0x1D, 0x6F, 0xD1)
AZUL_CLARO = RGBColor(0xEA, 0xF2, 0xFB)
GRIS = RGBColor(0x5B, 0x6B, 0x7C)
TEXTO = RGBColor(0x12, 0x21, 0x17)
BLANCO = RGBColor(0xFF, 0xFF, 0xFF)
AMARILLO = RGBColor(0xF4, 0xB4, 0x00)
FUENTE = 'Segoe UI'

ANCHO = Inches(13.333)
ALTO = Inches(7.5)


def slide_nueva(prs):
    return prs.slides.add_slide(prs.slide_layouts[6])


def caja(slide, x, y, w, h, color, radio=True):
    forma = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radio else MSO_SHAPE.RECTANGLE,
                                   Inches(x), Inches(y), Inches(w), Inches(h))
    forma.fill.solid()
    forma.fill.fore_color.rgb = color
    forma.line.fill.background()
    forma.shadow.inherit = False
    return forma


def texto(slide, x, y, w, h, txt, size=18, color=TEXTO, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, espaciado=6):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    lineas = txt if isinstance(txt, list) else [txt]
    for i, linea in enumerate(lineas):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(espaciado)
        run = p.add_run()
        run.text = linea
        run.font.name = FUENTE
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return tb


def titulo(slide, txt, sub=None):
    # barra verde + título
    caja(slide, 0.7, 0.55, 0.12, 0.55, VERDE, radio=False)
    texto(slide, 0.95, 0.42, 11.5, 0.8, txt, size=30, color=VERDE_OSC, bold=True)
    if sub:
        texto(slide, 0.95, 1.12, 11.5, 0.5, sub, size=14, color=GRIS)


PAGINA = [0]
def pie(slide):
    texto(slide, 0.7, 7.05, 8, 0.3, 'REGISTRO UMATA · UMATA Cali', size=10, color=GRIS)
    PAGINA[0] += 1
    texto(slide, 12.2, 7.05, 0.5, 0.3, str(PAGINA[0]), size=10, color=GRIS, align=PP_ALIGN.RIGHT)


def vineta(slide, x, y, w, titulo_v, detalle, color=VERDE, alto=0.95, tam_tit=16, tam_det=12):
    caja(slide, x, y, 0.1, alto - 0.15, color, radio=False)
    texto(slide, x + 0.22, y - 0.02, w - 0.2, 0.4, titulo_v, size=tam_tit, color=VERDE_OSC, bold=True)
    texto(slide, x + 0.22, y + 0.32, w - 0.2, alto - 0.3, detalle, size=tam_det, color=GRIS)


def captura(slide, archivo, x, y, w, borde=True):
    ruta = os.path.join(IMG, archivo)
    if borde:
        caja(slide, x - 0.06, y - 0.06, w + 0.12, 0.12 + w * 895 / 1296, VERDE_CLARO)
    return slide.shapes.add_picture(ruta, Inches(x), Inches(y), width=Inches(w))


def crear():
    prs = Presentation()
    prs.slide_width = ANCHO
    prs.slide_height = ALTO

    # ---------- 1. Portada ----------
    s = slide_nueva(prs)
    caja(s, 0, 0, 13.333, 0.35, VERDE, radio=False)
    caja(s, 0, 0.35, 13.333, 0.05, AMARILLO, radio=False)
    s.shapes.add_picture(LOGO, Inches(0.9), Inches(1.0), height=Inches(2.6))
    texto(s, 0.9, 4.0, 11, 0.9, 'REGISTRO UMATA', size=54, color=VERDE_OSC, bold=True)
    texto(s, 0.9, 5.0, 11, 0.6, 'Registro de campo digital · funciona sin internet', size=22, color=GRIS)
    caja(s, 0.95, 5.75, 1.6, 0.06, AZUL, radio=False)
    texto(s, 0.9, 6.0, 11, 0.4, 'Unidad Municipal de Asistencia Técnica Agropecuaria · Cali, Colombia · 2026', size=12, color=GRIS)

    # ---------- 2. ¿Qué es? ----------
    s = slide_nueva(prs)
    titulo(s, '¿Qué es REGISTRO UMATA?', 'Una aplicación web que se instala en el celular y registra productores rurales en campo.')
    vineta(s, 0.8, 2.0, 3.8, 'Instalable', 'Se abre desde el navegador y se agrega a la pantalla de inicio como cualquier app.', VERDE)
    vineta(s, 4.8, 2.0, 3.8, 'Sin internet', 'Guarda los datos y las fotos en el celular y los sube solos cuando vuelve la conexión.', AZUL)
    vineta(s, 8.8, 2.0, 3.8, 'En tu Google', 'Sincroniza con Google Sheets (datos) y Google Drive (fotos de evidencia).', VERDE)
    caja(s, 0.8, 3.6, 11.8, 2.6, VERDE_CLARO)
    texto(s, 1.1, 3.85, 11.2, 0.5, 'Tres piezas, todo dentro de tu cuenta de Google', size=18, color=VERDE_OSC, bold=True)
    texto(s, 1.1, 4.4, 11.2, 1.8, [
        '1. La app (PWA) en el celular: formulario, registros, fotos, administración.',
        '2. El backend en Apps Script: recibe, valida y guarda (corre con tu cuenta Google).',
        '3. La base de datos: Google Sheet REGISTRO_CAMPO + carpeta de evidencias en Drive.',
        'Sin servidores propios, sin licencias por usuario y sin costo mensual.'
    ], size=14, color=TEXTO, espaciado=4)
    pie(s)

    # ---------- 3. ¿Para qué sirve? ----------
    s = slide_nueva(prs)
    titulo(s, '¿Para qué sirve?', 'Digitalizar el registro de campo de la UMATA.')
    filas = [
        ('Datos del productor', 'Nombre, cédula, edad, género, teléfono, correo, reconocimiento afro, asociaciones y consejo comunitario.'),
        ('Finca y producción', 'Vereda, predio, área, unidad de área, tipo y tiempo de cultivo.'),
        ('Ubicación GPS', 'Latitud, longitud y altitud capturadas desde el celular (funciona sin internet).'),
        ('Visita técnica', 'Fecha y hora automática, puntaje, personal responsable y número de acta.'),
        ('Evidencias fotográficas', 'Fotos tomadas o elegidas de la galería, guardadas en la carpeta del productor en Drive.'),
    ]
    y = 1.85
    for tit, det in filas:
        vineta(s, 0.8, y, 11.6, tit, det, VERDE if filas.index((tit, det)) % 2 == 0 else AZUL, alto=0.95, tam_tit=15, tam_det=12)
        y += 1.0
    pie(s)

    # ---------- 4. Funciona sin internet ----------
    s = slide_nueva(prs)
    titulo(s, 'Funciona sin internet (offline-first)', 'El trabajo de campo no depende de la señal.')
    pasos = [
        ('1. Captura', 'El usuario llena el formulario y toma las fotos en el celular.'),
        ('2. Guarda local', 'Todo queda en el almacenamiento del teléfono (IndexedDB) al instante.'),
        ('3. En cola', 'En la lista aparece "⏳ Por subir" hasta que haya conexión.'),
        ('4. Sincroniza', 'Al volver el internet sube solo: registro al Sheet y fotos a Drive.'),
        ('5. Confirma', 'Antes de borrar de la cola verifica contra Google que el dato ya existe.'),
    ]
    x = 0.8
    for i, (t, d) in enumerate(pasos):
        color = VERDE if i % 2 == 0 else AZUL
        caja(s, x, 2.0, 2.25, 3.0, VERDE_CLARO if i % 2 == 0 else AZUL_CLARO)
        texto(s, x + 0.18, 2.2, 1.95, 0.5, t, size=16, color=VERDE_OSC, bold=True)
        texto(s, x + 0.18, 2.75, 1.95, 2.0, d, size=12, color=TEXTO)
        x += 2.42
    texto(s, 0.8, 5.4, 11.8, 1.0, ['También sincroniza al abrir la app, al volver a ella, cada 30 segundos si hay pendientes', 'y con el botón "Sincronizar ahora". Cada envío es idempotente: nunca duplica registros.'], size=13, color=GRIS)
    pie(s)

    # ---------- 5. Acceso (captura login) ----------
    s = slide_nueva(prs)
    titulo(s, 'Acceso seguro', 'Solo entran los correos autorizados por el administrador.')
    captura(s, '01-login.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'Cómo funciona', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.5, [
        '• Cada persona entra con su correo y un código personal.',
        '• El código se envía por correo al invitarla (también lo ve el administrador).',
        '• Si el equipo ya está registrado, entra directo sin pedir nada.',
        '• El dueño de la app se crea solo con rol de administrador.',
    ], size=14, color=TEXTO, espaciado=8)
    pie(s)

    # ---------- 6. Formulario (captura) ----------
    s = slide_nueva(prs)
    titulo(s, 'Registrar en campo', 'Formulario completo del productor, con GPS y fotos.')
    captura(s, '02-formulario.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'Lo que captura', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.5, [
        '• 23 campos organizados por secciones.',
        '• Corregimiento, datos personales y finca.',
        '• Botón "Capturar mi ubicación": llena latitud, longitud y altitud.',
        '• Fecha y hora de visita automáticas.',
        '• 3 fotos de evidencia por registro.',
    ], size=14, color=TEXTO, espaciado=8)
    pie(s)

    # ---------- Sello en las fotos ----------
    s = slide_nueva(prs)
    titulo(s, 'Sello en las fotos', 'Cada evidencia queda marcada con la ubicación y el logo DAGMA.')
    captura(s, '06-sello.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'La foto incluye', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.5, [
        '• Corregimiento y departamento.',
        '• Vereda o lugar.',
        '• Latitud, longitud y altitud.',
        '• Logo DAGMA arriba a la derecha.',
        '• Se dibuja en el celular: funciona sin internet.',
    ], size=14, color=TEXTO, espaciado=6)
    pie(s)

    # ---------- 7. Lista (captura) ----------
    s = slide_nueva(prs)
    titulo(s, 'Consultar registros', 'Lista con búsqueda y estado de sincronización.')
    captura(s, '03-lista.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'Funciones', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.5, [
        '• Busca por nombre, cédula, ID o corregimiento.',
        '• Muestra si el registro está en Google o pendiente.',
        '• "Agregar fotos" a registros existentes (también offline).',
        '• "Editar" para corregir datos.',
        '• "Eliminar" solo para administradores.',
    ], size=14, color=TEXTO, espaciado=8)
    pie(s)

    # ---------- 8. Detalle (captura) ----------
    s = slide_nueva(prs)
    titulo(s, 'Ficha de cada registro', 'Todos los datos del productor en un solo lugar.')
    captura(s, '04-detalle.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'Además', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.5, [
        '• Se edita solo con la sesión activa.',
        '• Cada edición deja en OBSERVACIONES la nota de quién la hizo, con fecha y hora.',
        '• La fecha de visita solo la puede cambiar el administrador.',
        '• Los datos quedan respaldados en tu Google Sheet.',
    ], size=14, color=TEXTO, espaciado=8)
    pie(s)

    # ---------- 9. Evidencias en Drive ----------
    s = slide_nueva(prs)
    titulo(s, 'Evidencias en Drive', 'Las fotos se guardan solas en carpetas ordenadas.')
    caja(s, 0.8, 1.9, 6.2, 4.2, VERDE_CLARO)
    texto(s, 1.05, 2.1, 5.7, 3.9, [
        'UMATA_2027_BASE_Y_EVIDENCIAS',
        '  └─ Evidencias',
        '      └─ CORREGIMIENTO',
        '          └─ VEREDA',
        '              └─ NOMBRE - PREDIO - FECHA',
        '                  ├─ <ID_REGISTRO>-F01.jpg',
        '                  ├─ <ID_REGISTRO>-F02.jpg',
        '                  └─ <ID_REGISTRO>-F03.jpg',
    ], size=14, color=VERDE_OSC, espaciado=3)
    texto(s, 7.4, 1.95, 5.2, 0.5, 'Por qué así', size=20, color=VERDE_OSC, bold=True)
    texto(s, 7.4, 2.55, 5.2, 3.5, [
        '• El corregimiento es la carpeta raíz.',
        '• La vereda agrupa a todos los productores de la zona.',
        '• Cada registro tiene su carpeta con nombre, predio y fecha.',
        '• Cada foto lleva el ID del registro y su consecutivo (F01, F02, F03).',
        '• La URL de la carpeta queda guardada en la columna CARPETA_EVIDENCIAS.',
    ], size=14, color=TEXTO, espaciado=8)
    pie(s)

    # ---------- 10. Admin (captura) ----------
    s = slide_nueva(prs)
    titulo(s, 'Panel de administración', 'Control total de quién usa la app.')
    captura(s, '05-admin.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'Desde el panel', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.5, [
        '• Invitar por correo con rol y cargo (usuario o administrador).',
        '• Enviar la invitación automáticamente.',
        '• Activar o desactivar a cada persona.',
        '• Convertir usuario en administrador.',
        '• Eliminar el acceso de quien ya no la usa.',
        '• Ver el código de acceso de cada uno.',
    ], size=14, color=TEXTO, espaciado=6)
    pie(s)

    # ---------- 11. Roles ----------
    s = slide_nueva(prs)
    titulo(s, 'Roles y permisos', 'Cada persona ve solo lo que necesita.')
    caja(s, 0.8, 1.95, 5.7, 3.6, VERDE_CLARO)
    caja(s, 7.0, 1.95, 5.7, 3.6, AZUL_CLARO)
    texto(s, 1.05, 2.15, 5.2, 0.5, 'ADMINISTRADOR', size=20, color=VERDE_OSC, bold=True)
    texto(s, 1.05, 2.75, 5.2, 2.7, [
        '• Registrar y editar',
        '• Ver todos los registros',
        '• Eliminar registros (fila, fotos y carpeta)',
        '• Cambiar la fecha de visita',
        '• Invitar, activar/desactivar y asignar roles',
        '• Ajustes y códigos de acceso',
    ], size=14, color=TEXTO, espaciado=6)
    texto(s, 7.25, 2.15, 5.2, 0.5, 'USUARIO', size=20, color=AZUL, bold=True)
    texto(s, 7.25, 2.75, 5.2, 2.7, [
        '• Registrar en campo',
        '• Ver los registros',
        '• Editar registros (deja la nota de quién editó)',
        '• Agregar fotos',
        '• NO puede eliminar ni cambiar la fecha',
        '• NO ve Ajustes ni Admin',
    ], size=14, color=TEXTO, espaciado=6)
    pie(s)

    # ---------- Uso, tiempo y capacidad ----------
    s = slide_nueva(prs)
    titulo(s, 'Modo de uso, tiempo y capacidad', 'Se puede usar todo el año y por varias personas a la vez.')
    filas = [
        ('Cómo se usa', 'Se abre el enlace en el celular o tablet, se agrega a la pantalla de inicio y se inicia sesión. Luego se registra y se guarda.'),
        ('Cuánto tiempo dura', 'Sin fecha de vencimiento: se puede seguir usando año tras año (los datos quedan en el Google Sheet).'),
        ('Cuántas personas', '10 a 20 personas registrando al mismo tiempo sin problema (el backend soporta ~30 ejecuciones simultáneas).'),
        ('Volumen de trabajo', 'Cientos de registros al día. El límite real es la cuota diaria de Google, que se reinicia cada día.'),
        ('Sin internet', 'Funciona sin señal: guarda en el celular y sincroniza cuando vuelve la conexión.'),
    ]
    y = 1.85
    for tit_v, det in filas:
        vineta(s, 0.8, y, 11.6, tit_v, det, VERDE if filas.index((tit_v, det)) % 2 == 0 else AZUL, alto=0.95, tam_tit=15, tam_det=12)
        y += 1.0
    pie(s)

    # ---------- ¿Hay que pagar? ----------
    s = slide_nueva(prs)
    titulo(s, '¿Hay que pagar por el uso?', 'No: la app no tiene costo mensual ni licencias por usuario.')
    vineta(s, 0.8, 2.0, 3.8, 'Gratis', 'Usa la cuenta gratuita de Google: Sheets, Drive y Apps Script.', VERDE)
    vineta(s, 4.8, 2.0, 3.8, 'Sin licencias', 'No se paga por cada persona que use la app (a diferencia de AppSheet).', AZUL)
    vineta(s, 8.8, 2.0, 3.8, 'Único costo opcional', 'Si se llena el Drive gratuito (15 GB): Google One de 100 GB ≈ $1.99/mes.', VERDE)
    caja(s, 0.8, 3.5, 11.8, 1.7, VERDE_CLARO)
    texto(s, 1.1, 3.75, 11.2, 1.3, [
        'La PWA, el backend y la base de datos corren en servicios gratuitos de Google.',
        'No hay servidores propios ni contrato mensual.',
        'AppSheet (la otra app) sí cobra por usuario; esta versión web no.'
    ], size=14, color=TEXTO, espaciado=6)
    pie(s)

    # ---------- Consolidado para políticas públicas ----------
    s = slide_nueva(prs)
    titulo(s, 'Consolidado para políticas públicas', 'Los datos se convierten en tablas y gráficos listos para decidir.')
    captura(s, '07-consolidado.png', 0.8, 1.8, 7.4)
    texto(s, 8.6, 2.0, 4.0, 0.5, 'Qué permite ver', size=20, color=VERDE_OSC, bold=True)
    texto(s, 8.6, 2.6, 4.1, 3.8, [
        '• Área destinada a la agricultura por corregimiento, por vereda y total de la ciudad.',
        '• Promedio de tierra por productor en cada zona.',
        '• Cultivos más frecuentes con su porcentaje.',
        '• Con eso se prioriza la inversión, se focalizan programas y se comparan veredas.',
        '• Se actualiza sola cada vez que el administrador abre el panel.',
    ], size=13, color=TEXTO, espaciado=6)
    pie(s)

    # ---------- Hojas de la base de datos ----------
    hojas = [
        ('REGISTRO_CAMPO', 'La tabla principal de registros', '08-registro-campo.png', [
            '• Una fila por productor registrado.',
            '• 29 columnas: productor, finca, GPS, visita y evidencias.',
            '• El personal responsable se escribe solo con el usuario conectado.',
            '• Guarda el enlace de la carpeta de evidencias de cada registro.']),
        ('EVIDENCIAS_FOTOS', 'Las fotos de cada registro', '09-evidencias.png', [
            '• Una fila por foto subida.',
            '• ID_FOTO con consecutivo (F01, F02, F03).',
            '• ID_REGISTRO conecta la foto con su productor.',
            '• FOTO guarda el enlace del archivo en Drive.']),
        ('USUARIOS_APP', 'Quién puede usar la app', '10-usuarios.png', [
            '• Correos autorizados con nombre y cargo.',
            '• Rol: ADMIN o USUARIO.',
            '• Código personal de acceso.',
            '• Estado ACTIVO o INACTIVO.']),
        ('EST_RESPONSABLES', 'Atenciones por responsable', '11-est-responsables.png', [
            '• Atenciones realizadas por cada responsable.',
            '• Porcentaje de atención en el año.',
            '• Desagrega atenciones afro, mujeres y hombres.',
            '• Total general al pie y gráfico.']),
        ('EST_GENERO', 'Estadística por género', '12-est-genero.png', [
            '• Cuántas mujeres y hombres se atienden.',
            '• Porcentaje y gráfico circular.',
            '• Desglose por cada corregimiento.']),
        ('EST_AFRO', 'Estadística afro', '13-est-afro.png', [
            '• Población afrocolombiana atendida y no atendida.',
            '• Porcentaje y gráficos comparativos.',
            '• Desglose por cada corregimiento.']),
        ('EST_ORG_Y_TRANSF', 'Asociación y transformación', '14-est-org.png', [
            '• Pertenece a asociación (SI/NO).',
            '• Pertenece a consejo comunitario.',
            '• Realiza transformación de alimentos.',
            '• Cada pregunta con su tabla y gráfico.']),
        ('CONSOLIDADO_GENERAL', 'Resumen general por corregimiento', '15-consolidado-general.png', [
            '• Los 15 corregimientos con inscritos y puntajes.',
            '• Seleccionados por cupo y lista de espera.',
            '• Puntaje máximo y promedio.',
            '• Afro, mujeres y hombres. El cupo se ajusta en la hoja.']),
        ('SELECCIONADOS_TOP', 'Los mejores puntajes', '16-seleccionados.png', [
            '• Seleccionados automáticos por puntaje.',
            '• Hasta el cupo definido por corregimiento.',
            '• Puesto, nombre, cédula y contacto.',
            '• Listo para llamar o visitar.']),
    ]
    for nombre_hoja, sub_hoja, arch_hoja, puntos in hojas:
        s = slide_nueva(prs)
        titulo(s, nombre_hoja, sub_hoja)
        captura(s, arch_hoja, 0.8, 1.8, 7.4)
        texto(s, 8.6, 2.0, 4.0, 0.5, 'Qué contiene', size=20, color=VERDE_OSC, bold=True)
        texto(s, 8.6, 2.6, 4.1, 3.8, puntos, size=13, color=TEXTO, espaciado=6)
        pie(s)

    # ---------- 12. Cómo empezar ----------
    s = slide_nueva(prs)
    titulo(s, 'Cómo empezar', 'Todo está en línea y funcionando.')
    caja(s, 0.8, 1.95, 11.8, 1.1, VERDE_CLARO)
    texto(s, 1.05, 2.15, 11.2, 0.7, 'Abre la app en el celular:  https://leounpa.github.io/registro-umata-2027/', size=18, color=VERDE_OSC, bold=True)
    texto(s, 0.8, 3.4, 11.8, 3.2, [
        '1. Abre el enlace en el celular (Chrome / Safari).',
        '2. "Agregar a pantalla de inicio" para instalarla como app.',
        '3. Toca "Iniciar sesión" e ingresa tu correo y tu código de acceso.',
        '4. Llena el registro, toma las fotos y toca "Guardar registro".',
        '5. Comparte el enlace con las personas que autorices desde la pestaña Admin.',
    ], size=16, color=TEXTO, espaciado=10)
    pie(s)

    # ---------- 13. Cierre ----------
    s = slide_nueva(prs)
    caja(s, 0, 0, 13.333, 0.35, VERDE, radio=False)
    caja(s, 0, 0.35, 13.333, 0.05, AMARILLO, radio=False)
    s.shapes.add_picture(LOGO, Inches(5.35), Inches(1.4), height=Inches(2.4))
    texto(s, 1.0, 4.3, 11.3, 0.8, 'GRACIAS', size=48, color=VERDE_OSC, bold=True, align=PP_ALIGN.CENTER)
    texto(s, 1.0, 5.2, 11.3, 0.5, 'REGISTRO UMATA · UMATA Cali', size=20, color=GRIS, align=PP_ALIGN.CENTER)
    texto(s, 1.0, 5.7, 11.3, 0.5, 'leounpa@gmail.com', size=16, color=AZUL, align=PP_ALIGN.CENTER)

    prs.save(SALIDA)
    return SALIDA


if __name__ == '__main__':
    ruta = crear()
    print('Listo:', ruta)

