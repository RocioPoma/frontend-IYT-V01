import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { PageEvent } from '@angular/material/paginator';
import { environment } from 'src/environments/environment';
import { nombreRol } from 'src/app/shared/permisos';
import { exportarPDF } from 'src/app/shared/reporte-pdf';

interface Registro {
  id: number; fecha: string; usuario: string | null; rol: string | null; modulo: string; accion: string;
  metodo: string; ruta: string; estado_http: number; resultado: 'ok' | 'error'; detalle: string | null; ip: string | null;
}

/** Bitácora: quién hizo qué y cuándo (solo administrador) */
@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-bitacora',
  templateUrl: './manage-bitacora.component.html',
  styleUrls: ['./manage-bitacora.component.scss'],
})
export class ManageBitacoraComponent implements OnInit {
  readonly columnas = ['fecha', 'usuario', 'modulo', 'accion', 'resultado', 'ip', 'detalle'];
  filas: Registro[] = [];
  modulos: string[] = [];
  total = 0;
  pagina = 1;
  tamano = 50;
  cargando = false;
  abierto: number | null = null;
  filtro = { desde: '', hasta: '', usuario: '', modulo: '', resultado: '', texto: '' };
  nombreRol = nombreRol;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<string[]>(`${environment.apiUrl}/bitacora/modulos`).subscribe((m) => (this.modulos = m || []));
    this.cargar();
  }

  private parametros(pagina: number, tamano: number): HttpParams {
    let p = new HttpParams().set('pagina', pagina).set('tamano', tamano);
    for (const [k, v] of Object.entries(this.filtro)) if (v) p = p.set(k, v);
    return p;
  }

  cargar(): void {
    this.cargando = true;
    this.http.get<any>(`${environment.apiUrl}/bitacora`, { params: this.parametros(this.pagina, this.tamano) }).subscribe({
      next: (r) => { this.filas = r.filas; this.total = r.total; this.cargando = false; },
      error: () => (this.cargando = false),
    });
  }

  buscar(): void { this.pagina = 1; this.cargar(); }

  limpiar(): void {
    this.filtro = { desde: '', hasta: '', usuario: '', modulo: '', resultado: '', texto: '' };
    this.buscar();
  }

  cambiarPagina(e: PageEvent): void { this.pagina = e.pageIndex + 1; this.tamano = e.pageSize; this.cargar(); }

  detalle(r: Registro): string {
    if (!r.detalle) return '';
    try { return JSON.stringify(JSON.parse(r.detalle), null, 2); } catch { return r.detalle; }
  }

  /** Reporte PDF con los filtros aplicados (hasta 500 registros) */
  reporte(): void {
    this.http.get<any>(`${environment.apiUrl}/bitacora`, { params: this.parametros(1, 500) }).subscribe((r) => {
      const f = this.filtro;
      exportarPDF({
        titulo: 'BITÁCORA DEL SISTEMA',
        subtitulo: [f.desde || f.hasta ? `Del ${f.desde || '…'} al ${f.hasta || '…'}` : '', f.usuario ? 'Usuario: ' + f.usuario : '', f.modulo ? 'Módulo: ' + f.modulo : '', `${r.total} registros`].filter(Boolean).join(' · '),
        orientacion: 'landscape',
        columnas: ['Fecha y hora', 'Usuario', 'Rol', 'Módulo', 'Acción', 'Resultado', 'IP'],
        filas: r.filas.map((x: Registro) => [x.fecha, x.usuario || '—', nombreRol(x.rol), x.modulo, x.accion, x.resultado === 'ok' ? 'Correcto' : 'Error ' + x.estado_http, x.ip || '']),
        archivo: 'bitacora',
      });
    });
  }
}
