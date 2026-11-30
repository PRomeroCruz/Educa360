# Permisos críticos → pruebas

Lista numerada de los accesos prohibidos de la matriz de permisos (Sprint 3) convertidos
en pruebas (Sprint 6). Cada una tiene su pareja permitida. Las marcadas con ★ son
imprescindibles: si fallan, no se publica.

Se ejecutan con `npm run test:reglas` (reglas de Firestore, contra el emulador).
Las comprobaciones del servidor (API) están indicadas con «API» y se prueban a mano
con las cuentas de prueba siguiendo la columna «Cómo».

| # | Cuenta | Acción | Resultado esperado | Dónde | ★ |
|---|--------|--------|--------------------|-------|---|
| 1 | Paciente (María) | Leer la ficha de otro paciente | Denegado | Reglas | ★ |
| 2 | Paciente | Leer un acto en borrador propio | Denegado | Reglas + API | ★ |
| 3 | Paciente | Leer un resultado no publicado | Denegado | Reglas + API | ★ |
| 4 | Paciente | Crear una cita o editar su ficha directamente en Firestore | Denegado | Reglas | ★ |
| 5 | Profesional sin relación | Abrir un expediente | Denegado (y queda auditado) | Reglas + API | ★ |
| 6 | Profesional con relación caducada | Abrir el expediente | Denegado | Reglas + API | ★ |
| 7 | Profesional sin segundo factor | Leer datos clínicos | Denegado | Reglas + API | ★ |
| 8 | Profesional autor | Modificar un acto firmado | Denegado | Reglas + API | ★ |
| 9 | Profesional | Ver el borrador de otro profesional | Denegado | Reglas + API | |
| 10 | Administración | Leer actos, diagnósticos o resultados | Denegado | Reglas + API | ★ |
| 11 | Administración | Ver el motivo de consulta de una cita | No viene en la respuesta | API | ★ |
| 12 | Administrador del sistema | Leer pacientes, citas o actos | Denegado | Reglas + API | ★ |
| 13 | Cualquiera | Crear, modificar o borrar la auditoría | Denegado | Reglas | ★ |
| 14 | Alumno | Leer el caso, el paciente o el acto originales | Denegado | Reglas | ★ |
| 15 | Alumno | Ver nombre, DNI, teléfono, dirección o correo en la respuesta | No vienen (pestaña de red) | API | ★ |
| 16 | Alumno con asignación caducada | Abrir el caso con la pestaña abierta | Denegado en la siguiente petición | API | ★ |
| 17 | Editor | Leer datos de pacientes o citas | Denegado | Reglas + API | |
| 18 | Sin sesión | Leer borradores de contenidos | Denegado | Reglas | |
| 19 | Cualquier usuario | Cambiarse el rol desde el navegador | Denegado | Reglas + API | ★ |
| 20 | Cualquier usuario | Leer el secreto del segundo factor | Denegado | Reglas | ★ |
| 21 | Dos pacientes a la vez | Reservar el mismo hueco | Solo uno lo consigue | API (transacción) | ★ |
| 22 | Paciente | Leer las notificaciones o mensajes de otro | Denegado | Reglas | |
| 23 | Correo de aviso | Contener datos clínicos (motivo, especialidad, prueba) | Nunca | API (/dev/correos) | ★ |
