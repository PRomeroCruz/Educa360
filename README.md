<div align="center">

<img src="src/app/icon.svg" width="72" alt="Logo de Educa360">

# Educa360 · Portal clínico

**Portal web de una clínica con citas, historia clínica y mensajería para seis perfiles de usuario,
con permisos validados en el servidor, verificación en dos pasos y auditoría pensada para el RGPD.**

[![Comprobaciones](https://github.com/PRomeroCruz/educa360/actions/workflows/comprobaciones.yml/badge.svg)](https://github.com/PRomeroCruz/educa360/actions/workflows/comprobaciones.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-ffca28?logo=firebase&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)

<!-- Cuando publiques la demo, cambia la línea siguiente por el enlace real. -->
**Demo:** _próximamente_ · **Autor:** [Pablo Andrés Romero Cruz](https://www.linkedin.com/in/pablo-romero-cruz-708b95419/)

</div>

> Proyecto de las prácticas (FCT) del CFGS de Desarrollo de Aplicaciones Web. **Todos los datos son ficticios.**
> Antes de usarlo con pacientes reales, lee [`docs/SEGURIDAD-Y-RGPD.md`](docs/SEGURIDAD-Y-RGPD.md).

## Capturas

| Panel del paciente | Pedir cita |
|---|---|
| ![Panel del paciente](docs/capturas/panel-paciente.png) | ![Pedir cita](docs/capturas/pedir-cita.png) |
| **Agenda del profesional** | **Calendario de administración** |
| ![Agenda del profesional](docs/capturas/agenda-profesional.png) | ![Calendario de administración](docs/capturas/calendario-administracion.png) |
| **Historia clínica del paciente** | **Auditoría de accesos** |
| ![Historia clínica](docs/capturas/historia-paciente.png) | ![Auditoría](docs/capturas/auditoria.png) |

## Qué hace

| Perfil | Puede |
|---|---|
| **Paciente** | Pedir, mover y cancelar citas; ver su historia y resultados; descargar sus datos o un informe en PDF; ver quién ha consultado su información; escribir a su profesional |
| **Profesional sanitario** | Agenda; expedientes de sus pacientes; redactar y firmar consultas; corregir con adendas; pedir pruebas y publicar resultados; acceso excepcional con motivo |
| **Administración** | Citas y calendario de la clínica; pacientes; agendas y bloqueos; profesionales; catálogo; cuentas y roles |
| **Administrador de sistema** | Solo la auditoría: quién hizo qué y cuándo |
| **Alumno en prácticas** | Casos formativos asignados, con los datos del paciente enmascarados |
| **Editor** | Páginas de información pública |

## Lo más destacable técnicamente

- **Permisos en dos barreras.** Toda escritura y toda lectura clínica pasa por el servidor (Admin SDK), y las
  reglas de Firestore lo niegan todo por defecto. **27 pruebas automáticas** de reglas lo comprueban.
- **Relación asistencial.** Un profesional solo ve a pacientes que ha atendido en los últimos 2 años; fuera de eso,
  acceso excepcional de 12 h con motivo escrito, que queda registrado y el paciente puede ver.
- **Seguridad de la cuenta.** Verificación en dos pasos (TOTP, RFC 6238) con 10 códigos de respaldo de un solo
  uso, límite de intentos en registro, recuperación y segundo factor, y cierre por inactividad.
- **RGPD.** Auditoría inmutable, avisos por correo sin datos clínicos, enmascarado para alumnado y exportación
  de los datos del paciente (derechos de acceso y portabilidad).
- **Reservas sin solapes.** Transacciones con un documento de cerrojo por hueco.
- **Eficiencia.** Caché en servidor y cliente, recuentos con `count()`, paginación por cursor y búsqueda indexada.
- **Calidad.** Pruebas unitarias, de reglas y de extremo a extremo (Playwright); integración continua en GitHub Actions.

---

## 1. Primera vez (una sola vez)

Necesitas Node.js 20 o superior, Java 11+ (para el emulador de Firestore) y Firebase CLI
(`npm install -g firebase-tools`).

El proyecto está en **JavaScript**. Los tipos del modelo de datos están documentados con
JSDoc en `src/dominio/tipos.js`, y Visual Studio Code los usa para autocompletar.

```bash
npm install
cp .env.example .env.local        # en Git Bash; no hace falta tocar nada para trabajar en local
```

## 2. Uso diario: UNA sola terminal

```bash
npm run dev
```

Este comando lo hace todo:

1. Arranca los emuladores de Firebase, recuperando los datos guardados en `emulator-data/`
   (si ya estaban arrancados en otra terminal, los reutiliza).
2. Si la base de datos está vacía, carga los datos de prueba automáticamente.
3. Arranca la aplicación.

Las líneas de cada parte salen con su etiqueta: `[firebase]`, `[seed]`, `[next]`.

| Dirección | Qué es |
|---|---|
| <http://localhost:3000> | Aplicación |
| <http://localhost:4000> | Interfaz de los emuladores |
| <http://localhost:3000/dev/correos> | Correos enviados y códigos del segundo factor |

**Parar:** `Ctrl + C` una sola vez y espera unos segundos: los emuladores guardan los datos antes de cerrarse.

### Reiniciar los datos de prueba

Con `npm run dev` en marcha, en otra terminal (es lo único que necesita una segunda):

```bash
npm run seed:reset    # VACÍA los emuladores y carga todo de cero
npm run seed          # actualiza los datos de prueba sin borrar lo que hayas creado tú
```

Las fechas de los datos se calculan respecto al día en que se cargan (citas de "mañana",
vacaciones "dentro de 20 días"…). Si pasan semanas, vuelve a cargarlos.

### Si prefieres separarlo

| Comando | Qué hace |
|---|---|
| `npm run emuladores` | Solo los emuladores, guardando los datos al cerrar |
| `npm run dev:next` | Solo la aplicación |

## 3. Cuentas de prueba

Contraseña de **todas**: `Educa360!`

| Correo | Perfil | Para probar |
|---|---|---|
| `paciente@educa360.test` | Paciente | María: citas, historia, resultado publicado, mensajes, un acceso excepcional |
| `paciente2@educa360.test` | Paciente | José Antonio: cita mañana con un acto en borrador |
| `paciente7@educa360.test` | Paciente | Recién registrada: todas las pantallas vacías |
| `medico@educa360.test` | Profesional (tutora) | Dra. Laura Martínez: agenda, expedientes, firma, pruebas, casos formativos |
| `cardiologia@educa360.test` | Profesional | Holter con resultado sin publicar |
| `dermatologia@educa360.test` | Profesional | Biopsia informada, pendiente de publicar |
| `pediatria@educa360.test` | Profesional (tutor) | Caso de bronquiolitis asignado a una alumna |
| `ginecologia@educa360.test` | Profesional | Hizo un acceso excepcional a María |
| `fisioterapia@educa360.test` | Profesional | Tuvo un acceso denegado (sin relación) |
| `administracion@educa360.test` | Administración | Citas, calendario, pacientes, agendas, catálogo, usuarios |
| `antiguo@educa360.test` | Administración | **Desactivada**: no puede entrar |
| `sistema@educa360.test` | Administrador del sistema | Solo auditoría |
| `alumno@educa360.test` | Alumno | Un caso vigente (enmascarado) y uno caducado |
| `alumno2@educa360.test` | Alumno | Un caso vigente y uno retirado por el tutor |
| `editor@educa360.test` | Editor | Contenidos publicados, en borrador y con cambios sin publicar |

La lista completa (con notas) sale en la consola al ejecutar `npm run seed`.

### Segundo factor (profesionales y alumnos)

Tras la contraseña se pide un código de 6 dígitos. En desarrollo tienes dos opciones:

- Abrir <http://localhost:3000/dev/correos>: muestra el código actual de cada cuenta de prueba.
- Añadir a Google Authenticator la clave `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP` (común a las cuentas de prueba).

Las cuentas nuevas que crees configuran su propio código con un QR la primera vez.

La primera vez que una cuenta pasa el segundo factor, la app enseña **10 códigos de respaldo**
(para entrar si se pierde el móvil). Solo se ven en ese momento; se pueden renovar en **Mi cuenta**.
Para probarlos: en la pantalla del código, pulsa «¿Has perdido el móvil? Usa un código de respaldo».

### Correos

Sin SMTP configurado, los correos (verificación, recuperación, avisos de citas…) no salen:
se guardan y se leen en <http://localhost:3000/dev/correos>. Esa página no funciona fuera de los emuladores.

Desde esa misma página, el botón **Enviar recordatorios de mañana** lanza a mano la tarea que en producción
se ejecuta cada tarde (correo y aviso en la app a cada paciente con cita al día siguiente).

---

## 4. Comprobaciones

```bash
npm test              # pruebas unitarias (fechas, huecos, enmascarado, TOTP, validaciones)
npm run test:reglas   # batería de permisos contra el emulador (para antes `npm run dev`)
npm run verificar     # las dos
npm run e2e           # recorridos en un navegador real (Playwright; arranca la app si hace falta)
npm run capturas      # regenera las imágenes de este README en docs/capturas/
```

La primera vez que uses Playwright, instala su navegador: `npx playwright install chromium`.

La lista de permisos críticos y su prueba está en [`tests/PERMISOS-CRITICOS.md`](tests/PERMISOS-CRITICOS.md).

---

## 5. Estructura

```
src/
  app/
    (publico)/        portada, cuadro médico, páginas de información
    (acceso)/         entrar, registro, recuperar, verificar correo, segundo factor
    (portal)/         área privada con barra lateral, una carpeta por perfil
    api/              servidor: una ruta por operación (Admin SDK)
    componentes/      catálogo de componentes y estados (/componentes)
    dev/correos/      bandeja de desarrollo
  components/         interfaz reutilizable (ui/, layout/, calendario, reserva…)
  dominio/            tipos, roles, validaciones, fechas, huecos, enmascarado (sin Firebase)
  servidor/           Admin SDK, sesión y permisos, auditoría, correo, TOTP, lógica de negocio
  lib/                cliente Firebase, cliente de la API, capa de datos, sesión, tema
scripts/seed/         carga de datos de prueba
tests/                unidad/ y reglas/
docs/                 arquitectura, decisiones, seguridad, despliegue
firestore.rules       reglas de seguridad (segunda barrera)
```

Más detalle en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) y en [`docs/DECISIONES.md`](docs/DECISIONES.md).

## 6. Problemas frecuentes

| Síntoma | Solución |
|---|---|
| `El emulador de Firestore no responde` al hacer seed | Arranca antes `npm run dev` |
| `firebase: command not found` | Instala Firebase CLI: `npm install -g firebase-tools` |
| `Seed BLOQUEADO por seguridad` | Hay variables de producción en tu entorno; el seed se niega a tocar algo que no sea el emulador |
| Pantalla «No se ha podido abrir tu sesión» | Los emuladores se vaciaron: `npm run seed` y vuelve a entrar |
| `Port 8080 is not available` en `test:reglas` | Para los emuladores antes; la batería arranca los suyos |
| Las citas de prueba son "antiguas" | `npm run seed:reset` |
| «Has hecho demasiados intentos» probando | Espera lo que indica, o `npm run seed` (pone los contadores a cero) |
