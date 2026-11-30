import { PaginaLegal } from "@/components/legal";

export const metadata = { title: "Política de privacidad" };

export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad" actualizado="noviembre de 2026">
      <p>
        En el portal se tratan datos de salud, que la ley protege de forma especial. Aquí te explicamos, en lenguaje claro, quién
        los trata, para qué, durante cuánto tiempo y qué derechos tienes.
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <ul>
        <li>EDUCA360, S.L. · Plaza Mayor, 1 · 23700 Linares (Jaén).</li>
        <li>Delegado de protección de datos: dpd@educa360.test</li>
      </ul>

      <h2>2. Qué datos tratamos</h2>
      <ul>
        <li>Identificación y contacto: nombre, apellidos, documento, fecha de nacimiento, correo, teléfono y dirección.</li>
        <li>Datos de salud: citas, consultas, diagnósticos, pruebas y resultados que registran tus profesionales.</li>
        <li>Datos de uso: registro de accesos a tu información, para tu seguridad.</li>
      </ul>

      <h2>3. Para qué y con qué base legal</h2>
      <ul>
        <li>
          Prestarte asistencia sanitaria y gestionar tu historia clínica: art. 9.2.h del Reglamento General de Protección de Datos
          (RGPD) y Ley 41/2002, de autonomía del paciente.
        </li>
        <li>Gestionar tu cuenta, tus citas y los avisos que recibes: ejecución del servicio que pides (art. 6.1.b RGPD).</li>
        <li>Registrar quién accede a tus datos y proteger el portal: obligación legal y seguridad (arts. 6.1.c y 32 RGPD).</li>
      </ul>
      <p>No usamos tus datos para publicidad ni tomamos decisiones automatizadas sobre ti.</p>

      <h2>4. Quién puede ver tus datos</h2>
      <ul>
        <li>Los profesionales que te atienden, durante la relación asistencial (hasta 2 años después de tu última cita).</li>
        <li>Fuera de esa relación, solo en un acceso excepcional justificado, que queda registrado y puedes consultar.</li>
        <li>El personal de administración ve tus datos de contacto y tus citas, nunca tu historia clínica.</li>
        <li>El alumnado en prácticas solo ve casos formativos sin datos que te identifiquen.</li>
        <li>
          Proveedores tecnológicos que alojan el servicio, con contrato de encargo de tratamiento y garantías del RGPD. No cedemos
          tus datos a terceros salvo obligación legal.
        </li>
      </ul>

      <h2>5. Cuánto tiempo los conservamos</h2>
      <ul>
        <li>Historia clínica: como mínimo 5 años desde el alta de cada proceso asistencial (art. 17 de la Ley 41/2002).</li>
        <li>Datos de la cuenta: mientras esté activa. Si la cierras, se bloquean durante los plazos legales.</li>
        <li>Registro de accesos: el tiempo necesario para atender reclamaciones y requerimientos.</li>
      </ul>

      <h2>6. Tus derechos</h2>
      <p>
        Puedes pedir acceso a tus datos, su rectificación, su supresión (con los límites de la historia clínica), la limitación del
        tratamiento, oponerte a él y la portabilidad. Desde el portal ya puedes descargar una copia de tu historia en PDF o en un
        archivo de datos, y ver quién ha consultado tu información.
      </p>
      <p>
        Para el resto, escribe a dpd@educa360.test. Si crees que no hemos atendido bien tu petición, puedes reclamar ante la
        Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noreferrer">www.aepd.es</a>).
      </p>

      <h2>7. Seguridad</h2>
      <p>
        Los permisos se comprueban en el servidor, el personal con acceso clínico usa verificación en dos pasos, cada acceso a tu
        historia queda registrado y los avisos por correo nunca incluyen información clínica.
      </p>

      <h2 id="cookies">8. Cookies y almacenamiento</h2>
      <p>
        El portal solo usa almacenamiento técnico imprescindible: mantener tu sesión iniciada y recordar si prefieres el tema claro
        u oscuro. No usamos cookies de publicidad ni de analítica, por eso no te pedimos consentimiento para ellas (art. 22.2 de
        la Ley 34/2002, LSSI).
      </p>
    </PaginaLegal>
  );
}
