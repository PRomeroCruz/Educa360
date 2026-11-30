import {
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ClipboardList,
  FileHeart,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  MessagesSquare,
  Newspaper,
  ScrollText,
  ShieldCheck,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";

export function navegacionPara(perfil) {
  switch (perfil.rol) {
    case "paciente":
      return {
        accion: { texto: "Pedir cita", href: "/paciente/citas/nueva", icono: CalendarPlus },
        grupos: [
          {
            titulo: "Principal",
            elementos: [
              { texto: "Inicio", href: "/panel", icono: LayoutDashboard },
              { texto: "Mis citas", href: "/paciente/citas", icono: CalendarDays },
              { texto: "Mi historia", href: "/paciente/historia", icono: FileHeart },
              { texto: "Mensajes", href: "/mensajes", icono: MessagesSquare },
            ],
          },
          {
            titulo: "Privacidad",
            elementos: [
              { texto: "Mis datos", href: "/paciente/perfil", icono: UserRound },
              { texto: "Quién ha accedido", href: "/paciente/accesos", icono: ShieldCheck },
            ],
          },
        ],
      };
    case "profesional":
      return {
        accion: { texto: "Mi agenda", href: "/profesional/agenda", icono: CalendarClock },
        grupos: [
          {
            titulo: "Consulta",
            elementos: [
              { texto: "Inicio", href: "/panel", icono: LayoutDashboard },
              { texto: "Agenda", href: "/profesional/agenda", icono: CalendarDays },
              { texto: "Pacientes", href: "/profesional/pacientes", icono: Users },
              { texto: "Pruebas", href: "/profesional/solicitudes", icono: FlaskConical },
              { texto: "Mensajes", href: "/mensajes", icono: MessagesSquare },
            ],
          },
          ...(perfil.esTutor
            ? [{ titulo: "Docencia", elementos: [{ texto: "Casos formativos", href: "/profesional/formacion", icono: GraduationCap }] }]
            : []),
        ],
      };
    case "administracion":
      return {
        accion: { texto: "Nueva cita", href: "/administracion/citas/nueva", icono: CalendarPlus },
        grupos: [
          {
            titulo: "Gestión",
            elementos: [
              { texto: "Inicio", href: "/panel", icono: LayoutDashboard },
              { texto: "Citas", href: "/administracion/citas", icono: ClipboardList },
              { texto: "Calendario", href: "/administracion/calendario", icono: CalendarDays },
              { texto: "Pacientes", href: "/administracion/pacientes", icono: Users },
              { texto: "Pruebas", href: "/administracion/solicitudes", icono: FlaskConical },
            ],
          },
          {
            titulo: "Organización",
            elementos: [
              { texto: "Profesionales", href: "/administracion/profesionales", icono: Stethoscope },
              { texto: "Agendas", href: "/administracion/agendas", icono: CalendarClock },
              { texto: "Sedes y servicios", href: "/administracion/catalogo", icono: Building2 },
              { texto: "Usuarios", href: "/administracion/usuarios", icono: UserCog },
            ],
          },
        ],
      };
    case "admin_sistema":
      return {
        grupos: [{ titulo: "Sistema", elementos: [{ texto: "Auditoría", href: "/sistema/auditoria", icono: ScrollText }] }],
      };
    case "alumno":
      return {
        grupos: [{ titulo: "Formación", elementos: [{ texto: "Mis casos", href: "/alumno/casos", icono: GraduationCap }] }],
      };
    case "editor":
      return {
        accion: { texto: "Nuevo contenido", href: "/editor/contenidos/nuevo", icono: FileText },
        grupos: [
          {
            titulo: "Portal",
            elementos: [{ texto: "Contenidos", href: "/editor/contenidos", icono: Newspaper }],
          },
        ],
      };
  }
}
