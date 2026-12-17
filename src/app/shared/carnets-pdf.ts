// Carnets de jugador: 8 por página (2 columnas × 4 filas) en hoja OFICIO (carnets de 10 × 8,2 cm)
// o CARTA (carnets de 10 × 6,4 cm); el diseño se adapta al tamaño de hoja. Los datos del encabezado salen del campeonato:
// número en romanos, comunidad anfitriona, gestión y categoría; el logo es el del club anfitrión
// (o el de la integración si no tiene) y la foto es la del jugador registrada en el sistema.
import { jsPDF } from 'jspdf';
import { guardarReporte } from './reporte-pdf';

export interface DatosCarnets {
  jugadores: { nombre: string; ap_paterno: string; ap_materno: string; foto?: string | null }[];
  club: string;               // equipo / club del jugador
  categoria: string;          // p. ej. "FUTBOL VARONES LIBRES"
  numeroRomano?: string | null;
  comunidadAnfitriona?: string | null;
  gestion?: number | string | null;
  logoAnfitrion?: string | null; // nombre del archivo del logo del club anfitrión
  urlArchivos: string;
  archivo: string;
  /** Tamaño de hoja: 'oficio' (por defecto) o 'carta' */
  hoja?: TamanoHoja;
}

export type TamanoHoja = 'oficio' | 'carta';

const ANCHO = 100;
const SEP = 3;
const POR_FILA = 2;
const POR_PAGINA = 8;

/** Medidas (mm) y tamaños de letra de cada diseño; las posiciones son relativas a la esquina del carnet. */
const DISENOS = {
  oficio: {
    formato: 'legal', alto: 82, logo: 14,
    letraTitulo: 9, yTitulo: [8, 11.8], letraSede: 8, ySede: 15.4, ySub: 19, anchoSub: ANCHO - 34, interlineaSub: 1.15,
    foto: { x: 5, y: 26, lado: 28 }, letraDatos: 9, xDatos: 38, yDatos: 31, pasoDatos: 4.5,
    yFirmas: 59, letraFirmas: 7, sepFirma: 4,
  },
  carta: {
    formato: 'letter', alto: 64, logo: 11,
    letraTitulo: 8, yTitulo: [6.5, 9.7], letraSede: 7, ySede: 12.8, ySub: 15.8, anchoSub: ANCHO - 30, interlineaSub: 1.1,
    foto: { x: 5, y: 21.5, lado: 20 }, letraDatos: 8, xDatos: 29, yDatos: 25.5, pasoDatos: 3.9,
    yFirmas: 46, letraFirmas: 6, sepFirma: 3,
  },
} as const;

/** Carga una imagen y la entrega como dataURL. Con "cuadrado" la recorta al centro (fotos). */
function cargar(url: string, lado: number, cuadrado: boolean, formato: 'image/png' | 'image/jpeg'): Promise<{ datos: string; w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
        if (cuadrado) {
          const m = Math.min(sw, sh);
          sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m;
          c.width = c.height = lado;
        } else {
          const esc = Math.min(1, lado / Math.max(sw, sh));
          c.width = Math.max(1, Math.round(sw * esc));
          c.height = Math.max(1, Math.round(sh * esc));
        }
        const ctx = c.getContext('2d')!;
        if (formato === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
        resolve({ datos: c.toDataURL(formato, 0.85), w: c.width, h: c.height });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function exportarCarnets(d: DatosCarnets): Promise<void> {
  const fondo = await cargar('assets/img/fondo-carnet.jpg', 1024, false, 'image/jpeg');
  const logo =
    (d.logoAnfitrion ? await cargar(d.urlArchivos + d.logoAnfitrion + '?ancho=320', 320, false, 'image/png') : null) ||
    (await cargar('assets/img/logo-iyt.png', 320, false, 'image/png'));
  const fotos = await Promise.all(
    d.jugadores.map((j) => (j.foto ? cargar(d.urlArchivos + j.foto + '?ancho=320', 320, true, 'image/jpeg') : Promise.resolve(null))),
  );

  const D = DISENOS[d.hoja || 'oficio'];
  const ALTO = D.alto;
  const doc = new jsPDF('portrait', 'mm', D.formato);
  const anchoPag = doc.internal.pageSize.getWidth();
  const x0 = (anchoPag - (ANCHO * POR_FILA + SEP)) / 2; // carnets centrados
  const filas = POR_PAGINA / POR_FILA;
  const y0 = (doc.internal.pageSize.getHeight() - (ALTO * filas + SEP * (filas - 1))) / 2;

  const titulo = `${(d.numeroRomano || '').trim().toUpperCase()} CAMPEONATO`.trim();
  const sede = [String(d.comunidadAnfitriona || '').toUpperCase(), d.gestion ? String(d.gestion) : ''].filter(Boolean).join(' - ');

  d.jugadores.forEach((j, i) => {
    const enPagina = i % POR_PAGINA;
    if (i > 0 && enPagina === 0) doc.addPage();
    const x = x0 + (enPagina % POR_FILA) * (ANCHO + SEP);
    const y = y0 + Math.floor(enPagina / POR_FILA) * (ALTO + SEP);

    if (fondo) doc.addImage(fondo.datos, 'JPEG', x, y, ANCHO, ALTO, 'fondo-carnet', 'FAST');
    doc.setDrawColor(0, 0, 0);
    doc.rect(x, y, ANCHO, ALTO, 'S');

    // logo del club anfitrión (o de la integración) arriba a la derecha, sin deformarlo
    if (logo) {
      const caja = D.logo;
      const esc = Math.min(caja / logo.w, caja / logo.h);
      const w = logo.w * esc, h = logo.h * esc;
      doc.addImage(logo.datos, 'PNG', x + ANCHO - 3 - caja + (caja - w) / 2, y + 3 + (caja - h) / 2, w, h, 'logo-anfitrion', 'FAST');
    }

    // encabezado
    doc.setTextColor(1, 50, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(D.letraTitulo);
    doc.text(titulo, x + ANCHO / 2, y + D.yTitulo[0], { align: 'center' });
    doc.text('INTEGRACION YARETANENCE', x + ANCHO / 2, y + D.yTitulo[1], { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(D.letraSede);
    if (sede) doc.text(sede, x + ANCHO / 2, y + D.ySede, { align: 'center' });
    const sub = doc.splitTextToSize('CARNET DE JUGADOR ' + d.categoria.toUpperCase(), D.anchoSub);
    // la categoría puede ocupar dos líneas (p. ej. CARNET DE JUGADOR FUTBOL VARONES LIBRES)
    doc.text(sub.slice(0, 2), x + ANCHO / 2, y + D.ySub, { align: 'center', lineHeightFactor: D.interlineaSub });

    // foto: la del sistema o el recuadro vacío
    const foto = fotos[i];
    const F = D.foto;
    if (foto) doc.addImage(foto.datos, 'JPEG', x + F.x, y + F.y, F.lado, F.lado, undefined, 'FAST');
    doc.setTextColor(0, 0, 0);
    doc.rect(x + F.x, y + F.y, F.lado, F.lado);

    // datos del jugador
    doc.setFontSize(D.letraDatos);
    const ancho = ANCHO - D.xDatos - 6;
    let ty = y + D.yDatos;
    for (const linea of [
      `Club: ${d.club}`,
      `Nombre: ${j.nombre}`,
      `Apellidos: ${[j.ap_paterno, j.ap_materno].filter(Boolean).join(' ')}`,
      'Nro. Camiseta: .......',
    ]) {
      const partes = doc.splitTextToSize(linea, ancho);
      doc.text(partes, x + D.xDatos, ty);
      ty += D.pasoDatos * partes.length;
    }

    // firmas por encima del diseño verde del pie del carnet
    const fy = y + D.yFirmas;
    const fw = 25, gap = 2.5, fx = x + (ANCHO - (fw * 3 + gap * 2)) / 2;
    doc.setFontSize(D.letraFirmas);
    ['Presidente', 'Jugador', 'Comité Técnico'].forEach((t, k) => {
      const lx = fx + k * (fw + gap);
      doc.line(lx, fy, lx + fw, fy);
      doc.text(t, lx + fw / 2, fy + D.sepFirma, { align: 'center' });
    });
  });

  guardarReporte(doc, `Carnets ${d.categoria} - ${d.club}`, d.archivo, false);
}
