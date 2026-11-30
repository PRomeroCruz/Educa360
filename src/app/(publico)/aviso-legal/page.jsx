import { PaginaLegal } from "@/components/legal";

export const metadata = { title: "Aviso legal" };

export default function AvisoLegal() {
  return (
    <PaginaLegal titulo="Aviso legal" actualizado="noviembre de 2026">
      <h2>1. Titular</h2>
      <ul>
        <li>EDUCA360, S.L. · Plaza Mayor, 1 · 23700 Linares (Jaén).</li>
        <li>Contacto: info@educa360.test · +34 953 000 101</li>
      </ul>

      <h2>2. Objeto</h2>
      <p>
        Este portal permite a los pacientes de EDUCA360 pedir y gestionar citas, consultar la información de su historia clínica que
        sus profesionales publican y comunicarse con ellos. Al personal de la clínica le permite gestionar la agenda y la
        documentación asistencial.
      </p>

      <h2>3. Uso del portal</h2>
      <ul>
        <li>La cuenta es personal: no compartas tu contraseña ni tus códigos de verificación.</li>
        <li>
          El portal no sustituye a una consulta presencial ni atiende urgencias. Ante una urgencia, llama al{" "}
          <a href="tel:112">112</a>.
        </li>
        <li>Los mensajes a tu profesional se responden en horario de consulta, no al momento.</li>
      </ul>

      <h2>4. Propiedad intelectual</h2>
      <p>Los textos, el diseño y el código del portal pertenecen a sus autores. No pueden reproducirse sin autorización.</p>

      <h2>5. Responsabilidad</h2>
      <p>
        Cuidamos que la información publicada sea correcta y que el servicio esté disponible, pero puede haber interrupciones por
        mantenimiento o causas ajenas. La información general del portal no es un consejo médico personal.
      </p>

      <h2>6. Ley aplicable</h2>
      <p>Este aviso se rige por la legislación española.</p>
    </PaginaLegal>
  );
}
