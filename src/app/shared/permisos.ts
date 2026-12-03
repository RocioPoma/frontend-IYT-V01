// Roles y permisos del sistema (mismos grupos que el backend, según los casos de uso del documento).
import { jwtDecode } from 'jwt-decode';

export type Rol = 'admin' | 'presidente' | 'comite_tecnico' | 'comite_disciplinario' | 'responsable_categoria' | 'delegado';

export const ROLES: { valor: Rol; nombre: string }[] = [
  { valor: 'admin', nombre: 'Administrador' },
  { valor: 'presidente', nombre: 'Presidente' },
  { valor: 'comite_tecnico', nombre: 'Comité técnico' },
  { valor: 'comite_disciplinario', nombre: 'Comité disciplinario' },
  { valor: 'responsable_categoria', nombre: 'Responsable de categoría' },
  { valor: 'delegado', nombre: 'Delegado' },
];

export const GRUPOS = {
  TODOS: ['admin', 'presidente', 'comite_tecnico', 'comite_disciplinario', 'responsable_categoria', 'delegado'] as Rol[],
  ADMIN: ['admin'] as Rol[],
  // Gestión de usuarios: el comité técnico solo gestiona delegados
  USUARIOS: ['admin', 'comite_tecnico'] as Rol[],
  GESTION: ['admin', 'comite_tecnico'] as Rol[],
  PARTIDOS: ['admin', 'comite_tecnico', 'responsable_categoria'] as Rol[],
  EQUIPOS: ['admin', 'comite_tecnico', 'delegado'] as Rol[],
  NOTICIAS: ['admin', 'comite_tecnico', 'presidente'] as Rol[],
  AUSPICIO: ['admin', 'comite_tecnico', 'presidente'] as Rol[],
  NORMAS: ['admin', 'presidente'] as Rol[],
  // Disciplinas y categorías: solo el administrador las modifica
  CATALOGOS: ['admin'] as Rol[],
  // Bitácora y opciones exclusivas del administrador
  ADMIN_SISTEMA: ['admin'] as Rol[],
  // Visto bueno final de pases y solicitudes de jugadores (después del comité técnico)
  REVISION_FINAL: ['admin', 'comite_disciplinario'] as Rol[],
  // Clubs y delegados de la gestión (directorio con celular)
  DIRECTORIO: ['delegado'] as Rol[],
};

/**
 * Quién puede ENTRAR a un módulo para consultarlo, además de quien lo modifica:
 * el presidente ve todos los módulos del comité técnico (sin modificar) y genera reportes;
 * el comité técnico consulta disciplinas y categorías;
 * el comité disciplinario ve todo y solo da el visto bueno final a pases y solicitudes de jugadores.
 */
const VER_ADEMAS: Partial<Record<string, Rol[]>> = {
  GESTION: ['presidente', 'comite_disciplinario'],
  PARTIDOS: ['presidente', 'comite_disciplinario'],
  EQUIPOS: ['presidente', 'comite_disciplinario'],
  USUARIOS: ['presidente', 'comite_disciplinario'],
  CATALOGOS: ['comite_tecnico', 'presidente', 'comite_disciplinario'],
  NOTICIAS: ['comite_disciplinario'],
  AUSPICIO: ['comite_disciplinario'],
  NORMAS: ['comite_disciplinario'],
};

/** ¿Puede ver el módulo (aunque sea solo para consulta)? */
export function puedeVer(grupo: string, rol: string | null = rolActual()): boolean {
  if (!rol) return false;
  const r = rol === 'user' ? 'delegado' : rol;
  return ((GRUPOS as any)[grupo] as string[] | undefined)?.includes(r) || !!VER_ADEMAS[grupo]?.includes(r as Rol);
}

/**
 * Carnets: el administrador, y el presidente o el comité técnico de la gestión del campeonato.
 * Los delegados no generan carnets.
 */
export function puedeCarnets(gestion: number | string | null | undefined): boolean {
  const t = leerToken();
  if (!t) return false;
  if (t.role === 'admin') return true;
  if (t.role !== 'presidente' && t.role !== 'comite_tecnico') return false;
  return !!t.gestion && gestion !== null && gestion !== undefined && gestion !== '' && Number(t.gestion) === Number(gestion);
}
export type Grupo = keyof typeof GRUPOS;

export interface DatosToken {
  id?: number;
  nombre?: string;
  email?: string;
  role?: string;
  id_club?: number;
  gestion?: number | null;
  /** Usuario antiguo sin primer apellido: se le pide completarlo al ingresar */
  perfil_incompleto?: boolean;
  exp?: number;
}

export function leerToken(): DatosToken | null {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const datos = jwtDecode<DatosToken>(token);
    // Sesión vencida: se descarta para que la página muestre "Iniciar sesión" desde el inicio
    if (datos.exp && datos.exp * 1000 <= Date.now()) {
      localStorage.removeItem('token');
      return null;
    }
    if (datos.role === 'user') datos.role = 'delegado'; // tokens antiguos
    return datos;
  } catch {
    return null;
  }
}

export function rolActual(): Rol | null {
  return (leerToken()?.role as Rol) || null;
}

// Gestión del campeonato que se está viendo (la fija la ruta al entrar a un campeonato; null fuera de él)
let gestionAbierta: number | null = null;
export function abrirGestion(g: number | string | null | undefined): void {
  gestionAbierta = g === null || g === undefined || g === '' ? null : Number(g);
}

/** Módulos que pertenecen a un campeonato: fuera de su gestión, el comité técnico y el delegado solo consultan */
const GRUPOS_DE_CAMPEONATO: Grupo[] = ['GESTION', 'PARTIDOS', 'EQUIPOS'];

/** ¿El usuario puede modificar un campeonato de esa gestión? (el administrador siempre) */
export function puedeGestion(gestion: number | string | null | undefined, datos: DatosToken | null = leerToken()): boolean {
  if (!datos) return false;
  const rol = datos.role;
  if (rol !== 'comite_tecnico' && rol !== 'delegado') return true;
  if (gestion === null || gestion === undefined || gestion === '') return true;
  return !!datos.gestion && Number(datos.gestion) === Number(gestion);
}

/** Campeonato abierto de otra gestión: solo consulta */
export function soloConsultaGestion(): boolean {
  return gestionAbierta !== null && !puedeGestion(gestionAbierta);
}
export function gestionAbiertaActual(): number | null {
  return gestionAbierta;
}

export function puede(grupo: Grupo, rol: string | null = rolActual()): boolean {
  if (!rol || !(GRUPOS[grupo] as string[]).includes(rol)) return false;
  if (GRUPOS_DE_CAMPEONATO.includes(grupo) && soloConsultaGestion()) return false;
  return true;
}

export function nombreRol(rol: string | null | undefined): string {
  if (rol === 'user') rol = 'delegado';
  return ROLES.find((r) => r.valor === rol)?.nombre || rol || '';
}

/**
 * Compatibilidad con las pantallas existentes, que comparan role === 'admin' / role !== 'user':
 * devuelve 'admin' si el usuario puede modificar en ese módulo y 'user' si solo puede consultar.
 */
export function rolPantalla(grupo: Grupo): 'admin' | 'user' {
  return puede(grupo) ? 'admin' : 'user';
}

/** URL de un documento privado (documento del jugador, hoja de pase): incluye el token de sesión. */
export function urlDocumentoPrivado(base: string, nombre: string): string {
  const token = localStorage.getItem('token') || '';
  return `${base}${encodeURIComponent(nombre)}?token=${encodeURIComponent(token)}`;
}
