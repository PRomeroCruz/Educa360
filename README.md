<div align="center">

<img src="src/app/icon.svg" width="72" alt="Educa360">

<h1>Educa360</h1>

<p><strong>Portal clínico</strong></p>

<p>Gestión de citas, historia clínica y comunicación entre pacientes y profesionales, con seguridad y trazabilidad pensadas para el RGPD.</p>

<p>
  <a href="docs/TECNICO.md">Documentación técnica</a>
  &nbsp;·&nbsp;
  <a href="docs/ARQUITECTURA.md">Arquitectura</a>
  &nbsp;·&nbsp;
  <a href="docs/SEGURIDAD-Y-RGPD.md">Seguridad y RGPD</a>
  &nbsp;·&nbsp;
  <a href="#autor">Autor</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16-000?style=flat-square&logo=nextdotjs" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/Firebase-Auth_·_Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase">
  <img src="https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind 4">
  <a href="https://github.com/PRomeroCruz/Educa360/actions/workflows/comprobaciones.yml"><img src="https://github.com/PRomeroCruz/Educa360/actions/workflows/comprobaciones.yml/badge.svg" alt="Comprobaciones"></a>
</p>

<br>

<img src="docs/capturas/panel-paciente.png" width="32%" alt="Panel del paciente">
<img src="docs/capturas/agenda-profesional.png" width="32%" alt="Agenda del profesional">
<img src="docs/capturas/historia-paciente.png" width="32%" alt="Historia clínica">

</div>

<br>

## Sobre la aplicación

Educa360 es el portal web de una clínica. Los pacientes gestionan sus citas y consultan su historia clínica; los profesionales llevan su agenda, redactan y firman consultas y publican resultados; y la administración organiza el calendario, las agendas y los usuarios. Todo ello con un control de acceso estricto: cada perfil ve únicamente lo que le corresponde y cada consulta a datos clínicos queda registrada.

> Proyecto académico. Todos los datos son ficticios.

## Perfiles

| Perfil | Qué hace |
|---|---|
| **Paciente** | Gestiona sus citas, consulta su historia y resultados, descarga sus datos y ve quién ha accedido a ellos. |
| **Profesional sanitario** | Agenda, expedientes, firma de consultas, pruebas y resultados. |
| **Administración** | Calendario de la clínica, agendas, pacientes, profesionales y cuentas. |
| **Administrador de sistema** | Auditoría de accesos y acciones. |
| **Alumno en prácticas** | Casos formativos con los datos del paciente enmascarados. |
| **Editor** | Contenidos públicos del portal. |

## Aspectos técnicos destacados

- **Seguridad en dos capas.** Toda operación clínica se valida en el servidor y las reglas de Firestore deniegan por defecto, con una batería de pruebas que lo verifica.
- **Acceso basado en la relación asistencial.** Un profesional solo accede a sus pacientes; cualquier acceso excepcional exige un motivo, caduca y queda visible para el paciente.
- **Autenticación reforzada.** Verificación en dos pasos (TOTP) con códigos de respaldo, límite de intentos y cierre por inactividad.
- **Cumplimiento del RGPD.** Auditoría inmutable, enmascarado de datos y exportación de la información del paciente.
- **Reservas sin solapamientos** mediante transacciones.
- **Calidad.** Pruebas unitarias, de reglas y end-to-end con Playwright, e integración continua con GitHub Actions.

La puesta en marcha, las cuentas de prueba y la estructura del proyecto se detallan en la [documentación técnica](docs/TECNICO.md).

## Autor

**Pablo Andrés Romero Cruz** · Técnico Superior en Desarrollo de Aplicaciones Web

Proyecto desarrollado durante las prácticas (FCT) del C.F.G.S. en Desarrollo de Aplicaciones Web.

[GitHub](https://github.com/PRomeroCruz) · [LinkedIn](https://www.linkedin.com/in/pablo-romero-cruz-708b95419) · [parocruz18@gmail.com](mailto:parocruz18@gmail.com)
