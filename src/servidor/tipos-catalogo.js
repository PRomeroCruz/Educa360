import { esquemaEspecialidad, esquemaSede, esquemaServicio } from "@/dominio/esquemas";

export const ESQUEMAS_CATALOGO = { sedes: esquemaSede, especialidades: esquemaEspecialidad, servicios: esquemaServicio };
export const esTipoCatalogo = (t) => t in ESQUEMAS_CATALOGO;
