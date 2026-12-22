# -*- coding: utf-8 -*-
"""
Genera el XLSForm de REGISTRO UMATA para importar en KoboToolbox.
Uso: python kobo/generar_xlsform.py   →  kobo/REGISTRO_UMATA_XLSForm.xlsx
"""
import os
from openpyxl import Workbook

BASE = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(BASE, 'REGISTRO_UMATA_XLSForm.xlsx')

CORREGIMIENTOS = [
    ('SALADITO', 'Saladito'), ('LA_BUITRERA', 'La Buitrera'), ('VILLACARMELO', 'Villacarmelo'),
    ('EL_HORMIGUERO', 'El Hormiguero'), ('GOLONDRINAS', 'Golondrinas'), ('LA_PAZ', 'La Paz'),
    ('MONTEBELLO', 'Montebello'), ('PICHINDE', 'Pichindé'), ('NAVARRO', 'Navarro'),
    ('LA_ELVIRA', 'La Elvira'), ('LA_LEONERA', 'La Leonera'), ('FELIDIA', 'Felidia'),
    ('LOS_ANDES', 'Los Andes'), ('LA_CASTILLA', 'La Castilla'), ('PANCE', 'Pance'),
]

# (list_name, name, label)
CHOICES = [('corregimientos', n, l) for n, l in CORREGIMIENTOS] + [
    ('genero', 'F', 'Femenino'), ('genero', 'M', 'Masculino'),
    ('si_no', 'SI', 'Sí'), ('si_no', 'NO', 'No'),
    ('grupo_etnico', 'Indigena', 'Indígena'),
    ('grupo_etnico', 'Rom', 'Rom (gitano)'),
    ('grupo_etnico', 'Raizal', 'Raizal del archipiélago de San Andrés y Providencia'),
    ('grupo_etnico', 'Palenquero', 'Palenquero de San Basilio'),
    ('grupo_etnico', 'Afro', 'Negro, mulato, afrocolombiano o afrodescendiente'),
    ('grupo_etnico', 'Ninguno', 'Ningún grupo étnico'),
    ('unidad_area', 'Hectareas', 'Hectáreas'),
    ('unidad_area', 'Metros cuadrados', 'Metros cuadrados'),
    ('unidad_area', 'Fanegadas', 'Fanegadas'),
    ('unidad_area', 'Plazas', 'Plazas'),
]

# (type, name, label, hint, required, relevant, constraint, calculation, default, appearance)
SURVEY = [
    ('start', 'start', '', '', '', '', '', '', '', ''),
    ('end', 'end', '', '', '', '', '', '', '', ''),
    ('today', 'today', '', '', '', '', '', '', '', ''),
    ('username', 'username', '', '', '', '', '', '', '', ''),
    ('deviceid', 'deviceid', '', '', '', '', '', '', '', ''),
    ('begin_group', 'datos_productor', 'Datos del productor', '', '', '', '', '', '', 'field-list'),
    ('calculate', 'id_registro', '', '', '', '', '', "concat('KOBO-', format-date-time(now(), '%Y%m%d-%H%M%S'))", '', ''),
    ('select_one corregimientos', 'corregimiento', 'Corregimiento', '', 'yes', '', '', '', '', ''),
    ('text', 'nombre_completo', 'Nombre completo', 'Nombres y apellidos', 'yes', '', '', '', '', ''),
    ('text', 'identificacion_cc', 'Identificación (C.C.)', 'Número de cédula', 'yes', '', 'regex(., "^[0-9]{5,12}$")', '', '', ''),
    ('integer', 'edad', 'Edad', 'Años', '', '', '. >= 0 and . <= 120', '', '', ''),
    ('select_one genero', 'genero', 'Género', '', '', '', '', '', '', ''),
    ('text', 'telefono', 'Teléfono', 'Celular / fijo', '', '', '', '', '', ''),
    ('text', 'correo_electronico', 'Correo electrónico', '', '', '', 'regex(., "^[^@ ]+@[^@ ]+[.][^@ ]+$") or . = ""', '', '', ''),
    ('select_one grupo_etnico', 'grupo_etnico', 'Grupo étnico', '', '', '', '', '', '', ''),
    ('select_one si_no', 'pertenece_asociacion', '¿Pertenece a asociación?', '', '', '', '', '', '', ''),
    ('text', 'nombre_asociacion', 'Nombre de la asociación', '', '', '${pertenece_asociacion} = "SI"', '', '', '', ''),
    ('text', 'consejo_comunitario', 'Consejo comunitario', '', '', '', '', '', '', ''),
    ('select_one si_no', 'transformacion_alimentos', '¿Transforma alimentos?', '', '', '', '', '', '', ''),
    ('end_group', '', '', '', '', '', '', '', '', ''),

    ('begin_group', 'finca', 'Finca y producción', '', '', '', '', '', '', 'field-list'),
    ('text', 'vereda_sector', 'Vereda / sector', '', '', '', '', '', '', ''),
    ('text', 'nombre_finca_predio', 'Nombre de la finca / predio', '', '', '', '', '', '', ''),
    ('decimal', 'area_predio', 'Área del predio', '', '', '', '. >= 0', '', '', ''),
    ('select_one unidad_area', 'unidad_area', 'Unidad de área', '', '', '', '', '', '', ''),
    ('text', 'tipo_cultivo', 'Tipo de cultivo', 'Ej: Café, plátano, frutas', '', '', '', '', '', ''),
    ('text', 'tiempo_cultivo', 'Tiempo del cultivo', 'Ej: 3 años', '', '', '', '', '', ''),
    ('geopoint', 'ubicacion_gps', 'Ubicación GPS', 'Captura la ubicación del predio', '', '', '', '', '', ''),
    ('calculate', 'latitud', '', '', '', '', '', 'selected-at(${ubicacion_gps}, 0)', '', ''),
    ('calculate', 'longitud', '', '', '', '', '', 'selected-at(${ubicacion_gps}, 1)', '', ''),
    ('calculate', 'altitud_msnm', '', '', '', '', '', 'selected-at(${ubicacion_gps}, 2)', '', ''),
    ('end_group', '', '', '', '', '', '', '', '', ''),

    ('begin_group', 'visita', 'Visita técnica', '', '', '', '', '', '', 'field-list'),
    ('dateTime', 'fecha_verificacion', 'Fecha y hora de visita', '', 'yes', '', '', '', 'now()', ''),
    ('integer', 'puntaje', 'Puntaje', '', '', '', '', '', '', ''),
    ('text', 'personal_responsable', 'Personal responsable', '', 'yes', '', '', '', '${username}', ''),
    ('text', 'num_acta_visita', 'N.º acta de visita', '', '', '', '', '', '', ''),
    ('text', 'observaciones', 'Observaciones', '', '', '', '', '', '', 'multiline'),
    ('end_group', '', '', '', '', '', '', '', '', ''),

    ('begin_group', 'evidencias', 'Evidencias fotográficas (1 a 3)', 'Agrega al menos una foto', '', '', '', '', '', ''),
    ('begin_repeat', 'foto', 'Foto', 'Toca el botón + para agregar otra (máx. 3)', '', '', '', '', '', ''),
    ('image', 'imagen', 'Foto de evidencia', '', 'yes', '', '', '', '', ''),
    ('end_repeat', '', '', '', '', '', '', '', '', ''),
    ('calculate', 'n_fotos', '', '', '', '', '', 'count(${evidencias})', '', ''),
    ('note', 'nota_fotos', 'Recuerda', 'Debe haber al menos una foto de evidencia.', '', '${n_fotos} = 0', '', '', '', ''),
    ('end_group', '', '', '', '', '', '', '', '', ''),
]

SETTINGS = [
    ('form_title', 'REGISTRO UMATA · Registro de campo'),
    ('form_id', 'registro_umata_2027'),
    ('version', '2026122201'),
    ('instance_name', 'concat(${nombre_completo}, " - ", ${id_registro})'),
    ('default_language', 'Español'),
]


def main():
    wb = Workbook()
    ws = wb.active
    ws.title = 'survey'
    ws.append(['type', 'name', 'label', 'hint', 'required', 'relevant', 'constraint', 'calculation', 'default', 'appearance'])
    for fila in SURVEY:
        ws.append(list(fila))

    wc = wb.create_sheet('choices')
    wc.append(['list_name', 'name', 'label'])
    for fila in CHOICES:
        wc.append(list(fila))

    wst = wb.create_sheet('settings')
    wst.append(['key', 'value'])
    for k, v in SETTINGS:
        wst.append([k, v])

    wb.save(SALIDA)
    return SALIDA


if __name__ == '__main__':
    print('Listo:', main())
