import { describe, expect, it } from "vitest";
import { diaLocal, edad, fechaLocal, horaLocal, sumarDias } from "../../src/dominio/fechas";
import { bloqueoCubre, calcularHuecos, franjasSeSolapan, idCerrojo, repartirColumnas } from "../../src/dominio/huecos";
import { enmascararPaciente, enmascararTexto } from "../../src/dominio/enmascarado";
import { documentoValido, esquemaAgenda, esquemaContenido, esquemaRegistro } from "../../src/dominio/esquemas";
import { destinoTrasLogin, puedeEntrar } from "../../src/dominio/roles";
import { codigoEn, base32, verificarCodigo } from "../../src/servidor/totp";
import { generarRespaldo, buscarRespaldo, respaldoRestantes } from "../../src/servidor/respaldo";

describe("Fechas en hora de Madrid", () => {
  it("convierte hora local a UTC en verano e invierno", () => {
    expect(fechaLocal("2026-07-15", "09:00").toISOString()).toBe("2026-07-15T07:00:00.000Z");
    expect(fechaLocal("2026-12-15", "09:00").toISOString()).toBe("2026-12-15T08:00:00.000Z");
  });
  it("vuelve de UTC a día y hora locales", () => {
    const f = new Date("2026-12-31T23:30:00Z");
    expect(diaLocal(f)).toBe("2027-01-01");
    expect(horaLocal(f)).toBe("00:30");
  });
  it("suma días cruzando de año", () => expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01"));
  it("calcula la edad cumplida", () => expect(edad("1985-03-12", new Date("2026-03-11T12:00:00Z"))).toBe(40));
});

describe("Huecos, bloqueos y solapes (Sprint 7)", () => {
  const agenda = { id: "a", profesionalId: "p", sedeId: "s", diaSemana: 1, inicio: "09:00", fin: "10:00", duracionMin: 20, activa: true };
  const ahora = new Date("2026-11-29T12:00:00Z");

  it("descuenta citas, bloqueos parciales y festivos", () => {
    const bloqueos = [
      {
        id: "b",
        tipo: "bloqueo",
        alcance: "profesional",
        profesionalId: "p",
        desde: "2026-12-07",
        hasta: "2026-12-07",
        horaInicio: "09:20",
        horaFin: "09:40",
        motivo: "x",
      },
      { id: "f", tipo: "festivo", alcance: "global", desde: "2026-12-14", hasta: "2026-12-14", motivo: "x" },
    ];
    const citas = [{ inicio: fechaLocal("2026-11-30", "09:00").toISOString(), fin: fechaLocal("2026-11-30", "09:20").toISOString() }];
    const h = calcularHuecos({ agendas: [agenda], bloqueos, citas, profesionalId: "p", desde: "2026-11-30", hasta: "2026-12-14", ahora });
    const etiquetas = h.map((x) => `${diaLocal(new Date(x.inicio))} ${horaLocal(new Date(x.inicio))}`);
    expect(etiquetas).toEqual(["2026-11-30 09:20", "2026-11-30 09:40", "2026-12-07 09:00", "2026-12-07 09:40"]);
  });

  it("no ofrece huecos pasados ni con menos de 1 h de antelación", () => {
    const h = calcularHuecos({
      agendas: [agenda],
      bloqueos: [],
      citas: [],
      profesionalId: "p",
      desde: "2026-11-30",
      hasta: "2026-11-30",
      ahora: fechaLocal("2026-11-30", "08:30"),
    });
    expect(h.map((x) => horaLocal(new Date(x.inicio)))).toEqual(["09:40"]);
  });

  it("un bloqueo de sede no afecta a otra sede", () => {
    const b = { id: "b", tipo: "bloqueo", alcance: "sede", sedeId: "otra", desde: "2026-11-30", hasta: "2026-11-30", motivo: "x" };
    expect(
      calcularHuecos({ agendas: [agenda], bloqueos: [b], citas: [], profesionalId: "p", desde: "2026-11-30", hasta: "2026-11-30", ahora }),
    ).toHaveLength(3);
    expect(bloqueoCubre(b, "2026-11-30", 540, 560)).toBe(true);
  });

  it("detecta solapes de la misma persona, también entre sedes", () => {
    expect(franjasSeSolapan({ diaSemana: 1, inicio: "09:00", fin: "13:00" }, { diaSemana: 1, inicio: "12:30", fin: "14:00" })).toBe(true);
    expect(franjasSeSolapan({ diaSemana: 1, inicio: "09:00", fin: "13:00" }, { diaSemana: 1, inicio: "13:00", fin: "14:00" })).toBe(false);
    expect(franjasSeSolapan({ diaSemana: 1, inicio: "09:00", fin: "13:00" }, { diaSemana: 2, inicio: "09:00", fin: "13:00" })).toBe(false);
  });

  it("el cerrojo es el mismo para el mismo profesional y minuto", () => {
    const i = fechaLocal("2026-12-01", "09:20").toISOString();
    expect(idCerrojo("p", i)).toBe(idCerrojo("p", new Date(i).toISOString()));
    expect(idCerrojo("p", i)).not.toBe(idCerrojo("q", i));
  });
});

describe("Enmascarado para el alumnado (Sprint 10)", () => {
  const p = {
    nombre: "María José",
    apellidos: "Álvarez-Méndez Núñez",
    documento: "12345678Z",
    telefono: "+34 600 111 004",
    email: "mj@correo.test",
    direccion: "Calle del Lago 10",
  };

  it("quita nombre, apellidos, documento, teléfono, correo y dirección", () => {
    const t = enmascararTexto(
      "María José Álvarez-Méndez Núñez (12345678Z, 600 111 004, mj@correo.test) vive en Calle del Lago 10. Refiere cefalea.",
      p,
    );
    for (const dato of ["María", "Álvarez", "12345678Z", "600", "mj@correo.test", "Lago"]) expect(t).not.toContain(dato);
    expect(t).toContain("Refiere cefalea.");
  });

  it("también oculta DNI y teléfonos de otras personas mencionadas", () => {
    expect(enmascararTexto("Su madre (DNI 87654321X, tel. 611 222 333) acompaña.", p)).not.toMatch(/87654321X|611/);
  });

  it("reduce la fecha de nacimiento al año", () => {
    const m = enmascararPaciente({ id: "pac-1", fechaNacimiento: "1985-03-12" });
    expect(m.anioNacimiento).toBe(1985);
    expect(JSON.stringify(m)).not.toContain("03-12");
    expect(JSON.stringify(m)).not.toContain("pac-1");
  });
});

describe("Validaciones compartidas", () => {
  it("valida la letra del DNI y del NIE", () => {
    expect(documentoValido("12345678Z")).toBe(true);
    expect(documentoValido("12345678A")).toBe(false);
    expect(documentoValido("X1234567L")).toBe(true);
  });
  it("el registro exige aceptar la privacidad y una contraseña segura", () => {
    const base = {
      nombre: "Ana",
      apellidos: "Ruiz",
      documento: "12345678Z",
      fechaNacimiento: "1990-01-01",
      telefono: "+34600000000",
      email: "ana@x.test",
      contrasena: "abcdefg1",
      aceptaPrivacidad: true,
    };
    expect(esquemaRegistro.safeParse(base).success).toBe(true);
    expect(esquemaRegistro.safeParse({ ...base, aceptaPrivacidad: false }).success).toBe(false);
    expect(esquemaRegistro.safeParse({ ...base, contrasena: "corta1" }).success).toBe(false);
  });
  it("no deja una imagen sin texto alternativo (Sprint 9)", () => {
    const c = { tipo: "pagina", slug: "hola", titulo: "Hola mundo", imagenUrl: "https://x.test/a.jpg", imagenAlt: "" };
    expect(esquemaContenido.safeParse(c).success).toBe(false);
    expect(esquemaContenido.safeParse({ ...c, imagenAlt: "Sala de espera luminosa" }).success).toBe(true);
  });
  it("una franja debe terminar después de empezar", () => {
    expect(
      esquemaAgenda.safeParse({ profesionalId: "p", sedeId: "s", diaSemana: 1, inicio: "10:00", fin: "09:00", duracionMin: 20 }).success,
    ).toBe(false);
  });
});

describe("Navegación por rol", () => {
  it("cada rol solo entra en su sección", () => {
    expect(puedeEntrar("paciente", "/paciente/historia")).toBe(true);
    expect(puedeEntrar("administracion", "/profesional/pacientes/x")).toBe(false);
    expect(puedeEntrar("admin_sistema", "/administracion/usuarios")).toBe(false);
    expect(puedeEntrar("editor", "/paciente/citas")).toBe(false);
  });
  it("no redirige a rutas externas ni a secciones ajenas", () => {
    expect(destinoTrasLogin("paciente", "//malo.test")).toBe("/panel");
    expect(destinoTrasLogin("paciente", "/sistema/auditoria")).toBe("/panel");
    expect(destinoTrasLogin("paciente", "/paciente/citas")).toBe("/paciente/citas");
  });
});

describe("Segundo factor TOTP (RFC 6238)", () => {
  const secreto = base32(Buffer.from("12345678901234567890"));
  it("coincide con los vectores oficiales", () => {
    expect(codigoEn(secreto, 59_000, 30, 8)).toBe("94287082");
    expect(codigoEn(secreto, 1_111_111_109_000, 30, 8)).toBe("07081804");
  });
  it("acepta ±30 s y rechaza códigos viejos", () => {
    const t = 1_700_000_000_000;
    expect(verificarCodigo(secreto, codigoEn(secreto, t - 30_000), t)).toBe(true);
    expect(verificarCodigo(secreto, codigoEn(secreto, t - 120_000), t)).toBe(false);
    expect(verificarCodigo(secreto, "12345", t)).toBe(false);
  });
});

describe("Códigos de respaldo del segundo factor", () => {
  it("se generan 10 distintos, con formato XXXX-XXXX y sin caracteres confusos", () => {
    const { codigos } = generarRespaldo("u1");
    expect(new Set(codigos).size).toBe(10);
    for (const c of codigos) {
      expect(c).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
      expect(c).not.toMatch(/[01OIL]/);
    }
  });
  it("valen escritos de cualquier forma, solo para su cuenta y una sola vez", () => {
    const { codigos, guardados } = generarRespaldo("u1");
    const c = codigos[2];
    expect(buscarRespaldo("u1", c, guardados)).toBe(2);
    expect(buscarRespaldo("u1", c.toLowerCase().replace("-", ""), guardados)).toBe(2);
    expect(buscarRespaldo("u2", c, guardados)).toBe(-1);
    guardados[2].usadoEn = new Date();
    expect(buscarRespaldo("u1", c, guardados)).toBe(-1);
    expect(respaldoRestantes(guardados)).toBe(9);
  });
  it("no se guarda el código en claro", () => {
    const { codigos, guardados } = generarRespaldo("u1");
    expect(JSON.stringify(guardados)).not.toContain(codigos[0]);
  });
});

describe("Calendario: citas que se solapan", () => {
  it("se reparten en columnas sin pisarse y las que no se tocan ocupan todo el ancho", () => {
    const r = repartirColumnas([
      { id: "a", ini: 600, fin: 630 },
      { id: "b", ini: 600, fin: 640 },
      { id: "c", ini: 615, fin: 645 },
      { id: "sola", ini: 700, fin: 730 },
    ]);
    expect(new Set(["a", "b", "c"].map((id) => r.get(id).col)).size).toBe(3);
    expect(r.get("a").cols).toBe(3);
    expect(r.get("sola")).toEqual({ col: 0, cols: 1 });
  });
});
