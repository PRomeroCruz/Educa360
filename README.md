# Educa360 · Portal clínico

Portal de una clínica con seis perfiles: **paciente**, **profesional sanitario**, **administración**,
**administrador del sistema**, **alumno en prácticas** y **editor de contenidos**.
Next.js 16 + React 19 + JavaScript + Tailwind 4 + Firebase (Authentication y Firestore).

> Proyecto de prácticas. **Todos los datos son ficticios.** Antes de usarlo con pacientes reales,
> lee [`docs/SEGURIDAD-Y-RGPD.md`](docs/SEGURIDAD-Y-RGPD.md).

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

---

## 4. Comprobaciones

```bash
npm test              # pruebas unitarias (fechas, huecos, enmascarado, TOTP, validaciones)
npm run test:reglas   # batería de permisos contra el emulador (para antes `npm run dev`)
npm run verificar     # las dos
```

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
