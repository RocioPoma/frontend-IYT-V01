// Nómina de jugadores de un club en una categoría (PDF). Se usa desde la ventana del equipo
// y desde la lista de categorías del campeonato (botón PDF del delegado).
import { exportarPDF } from './reporte-pdf';

export interface DatosNomina {
  /** Datos de la categoría (contempla): nombre_disciplina, nombre_categoria, numero_romano, nombre_campeonato, gestion */
  categoria: any;
  club: string;
  jugadores: any[];
}

export function exportarNomina(d: DatosNomina): void {
  const c = d.categoria || {};
  const disciplina = `${c.nombre_disciplina || ''} ${c.nombre_categoria || ''}`.trim().toUpperCase();
  const club = String(d.club || '').toUpperCase();
  const filas = (d.jugadores || []).map((j: any, i: number) => [
    i + 1, j.ci, `${j.nombre} ${j.ap_paterno || ''} ${j.ap_materno || ''}`.trim(), j.edad, j.fecha_nac, '', '',
  ]);
  exportarPDF({
    titulo: `NÓMINA ${disciplina} - CLUB ${club}`,
    subtitulo: [c.numero_romano ? c.numero_romano + ' ' + (c.nombre_campeonato || '') : c.nombre_campeonato, c.gestion ? 'Gestión ' + c.gestion : '']
      .filter(Boolean).join(' · '),
    columnas: ['Nº', 'CI', 'Nombre completo', 'Edad', 'Fecha de nacimiento', 'Nro. de Polera', 'Firma'],
    filas,
    archivo: `nomina_${club}`.replace(/\s+/g, '_'),
    // Ej.: NOMINA_FUTBOL LIBRE-CLUB TRES ESTRELLAS GESTION_2026
    nombreArchivo: `NOMINA_${disciplina}-CLUB ${club}${c.gestion ? ' GESTION_' + c.gestion : ''}`,
  });
}
