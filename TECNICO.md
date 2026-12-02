# Documentación técnica · Educa360

[← Volver al README](../README.md)

## Índice

- [Requisitos e instalación](#requisitos-e-instalación)
- [Uso diario](#uso-diario)
- [Datos de prueba](#datos-de-prueba)
- [Cuentas de prueba](#cuentas-de-prueba)
- [Segundo factor](#segundo-factor)
- [Correos](#correos)
- [Comprobaciones](#comprobaciones)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Problemas frecuentes](#problemas-frecuentes)

Más detalle en [ARQUITECTURA.md](ARQUITECTURA.md), [DECISIONES.md](DECISIONES.md) y [SEGURIDAD-Y-RGPD.md](SEGURIDAD-Y-RGPD.md).

## Requisitos e instalación

- Node.js 20 o superior
- Java 11 o superior (para el emulador de Firestore)
- Firebase CLI: `npm install -g firebase-tools`

El proyecto está escrito en JavaScript. Los tipos del modelo de datos se documentan con JSDoc en `src/dominio/tipos.js`, lo que permite el autocompletado en Visual Studio Code.

```bash
npm install
cp .env.example .env.local   # en local no hace falta modificar nada
```

## Uso diario

Todo se arranca desde una sola terminal:

```bash
npm run dev
```

Este comando:

1. Arranca los emuladores de Firebase y recupera los datos guardados en `emulator-data/` (si ya estaban en marcha, los reutiliza).
2. Carga los datos de prueba si la base de datos está vacía.
3. Arranca la aplicación.

La salida de cada parte aparece etiquetada como `[firebase]`, `[seed]` o `[next]`.

| Dirección | Qué es |
|---|---|
| http://localhost:3000 | Aplicación |
| http://localhost:4000 | Interfaz de los emuladores |
| http://localhost:3000/dev/correos | Correos enviados y códigos del segundo factor |

Para detenerlo, pulsa `Ctrl + C` una sola vez y espera unos segundos: los emuladores guardan los datos antes de cerrarse.

Si prefieres arrancar cada parte por separado:

| Comando | Qué hace |
|---|---|
| `npm run emuladores` | Solo los emuladores, guardando los datos al cerrar |
| `npm run dev:next` | Solo la aplicación |

## Datos de prueba

Con `npm run dev` en marcha, desde otra terminal:

```bash
npm run seed:reset   # vacía los emuladores y carga todo desde cero
npm run seed         # actualiza los datos de prueba sin borrar lo creado
```

Las fechas se calculan a partir del día de carga (citas «mañana», vacaciones «dentro de 20 días»…). Si pasan semanas, conviene volver a cargarlos.

## Cuentas de prueba

Contraseña común: `Educa360!`

| Correo | Perfil | Para probar |
|---|---|---|
| paciente@educa360.test | Paciente | María: citas, historia, resultado publicado, mensajes y un acceso excepcional |
| paciente2@educa360.test | Paciente | José Antonio: cita mañana con un acto en borrador |
| paciente7@educa360.test | Paciente | Recién registrada: todas las pantallas vacías |
| medico@educa360.test | Profesional (tutora) | Dra. Laura Martínez: agenda, expedientes, firma, pruebas y casos formativos |
| cardiologia@educa360.test | Profesional | Holter con resultado sin publicar |
| dermatologia@educa360.test | Profesional | Biopsia informada, pendiente de publicar |
| pediatria@educa360.test | Profesional (tutor) | Caso de bronquiolitis asignado a una alumna |
| ginecologia@educa360.test | Profesional | Acceso excepcional a María |
| fisioterapia@educa360.test | Profesional | Acceso denegado (sin relación asistencial) |
| administracion@educa360.test | Administración | Citas, calendario, pacientes, agendas, catálogo y usuarios |
| antiguo@educa360.test | Administración | Cuenta desactivada: no puede entrar |
| sistema@educa360.test | Administrador de sistema | Solo auditoría |
| alumno@educa360.test | Alumno | Un caso vigente (enmascarado) y uno caducado |
| alumno2@educa360.test | Alumno | Un caso vigente y uno retirado por el tutor |
| editor@educa360.test | Editor | Contenidos publicados, en borrador y con cambios sin publicar |

La lista completa, con notas, aparece en la consola al ejecutar `npm run seed`.

## Segundo factor

Profesionales y alumnos introducen un código de 6 dígitos tras la contraseña. En desarrollo hay dos opciones:

- Abrir http://localhost:3000/dev/correos, que muestra el código actual de cada cuenta de prueba.
- Añadir a Google Authenticator la clave `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP`, común a las cuentas de prueba.

Las cuentas nuevas configuran su propio código con un QR la primera vez.

La primera vez que una cuenta supera el segundo factor, la aplicación muestra 10 códigos de respaldo de un solo uso. Solo se ven en ese momento y se pueden renovar en **Mi cuenta**. Para probarlos, en la pantalla del código pulsa «¿Has perdido el móvil? Usa un código de respaldo».

## Correos

Sin SMTP configurado, los correos (verificación, recuperación, avisos de citas…) no se envían: se guardan y se consultan en http://localhost:3000/dev/correos. Esa página solo funciona con los emuladores.

Desde ella, el botón **Enviar recordatorios de mañana** lanza manualmente la tarea que en producción se ejecuta cada tarde.

## Comprobaciones

```bash
npm test              # pruebas unitarias (fechas, huecos, enmascarado, TOTP, validaciones)
npm run test:reglas   # batería de permisos contra el emulador (detén antes npm run dev)
npm run verificar     # las dos anteriores
npm run e2e           # recorridos en navegador real con Playwright
npm run capturas      # regenera las capturas de docs/capturas/
```

La primera vez que uses Playwright, instala su navegador con `npx playwright install chromium`.

Los permisos críticos y sus pruebas se recogen en [tests/PERMISOS-CRITICOS.md](../tests/PERMISOS-CRITICOS.md).

## Estructura del proyecto

```
src/
  app/
    (publico)/        portada, cuadro médico y páginas de información
    (acceso)/         entrar, registro, recuperación, verificación y segundo factor
    (portal)/         área privada, una carpeta por perfil
    api/              servidor: una ruta por operación (Admin SDK)
    componentes/      catálogo de componentes y estados
    dev/correos/      bandeja de desarrollo
  components/         interfaz reutilizable (ui/, layout/, calendario, reserva…)
  dominio/            tipos, roles, validaciones, fechas, huecos y enmascarado (sin Firebase)
  servidor/           Admin SDK, sesión y permisos, auditoría, correo, TOTP y lógica de negocio
  lib/                cliente Firebase, cliente de la API, capa de datos, sesión y tema
scripts/seed/         carga de datos de prueba
tests/                unidad/ y reglas/
docs/                 arquitectura, decisiones, seguridad y despliegue
firestore.rules       reglas de seguridad (segunda barrera)
```

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| El emulador de Firestore no responde al hacer seed | Arranca antes `npm run dev` |
| `firebase: command not found` | Instala Firebase CLI: `npm install -g firebase-tools` |
| Seed bloqueado por seguridad | Hay variables de producción en el entorno; el seed solo actúa sobre el emulador |
| «No se ha podido abrir tu sesión» | Los emuladores se vaciaron: ejecuta `npm run seed` y vuelve a entrar |
| `Port 8080 is not available` en `test:reglas` | Detén los emuladores antes; la batería arranca los suyos |
| Las citas de prueba son antiguas | `npm run seed:reset` |
| «Has hecho demasiados intentos» | Espera el tiempo indicado o ejecuta `npm run seed` (reinicia los contadores) |
