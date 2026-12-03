import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ClubService } from 'src/app/servicios/club.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';
import { environment } from 'src/environments/environment';

/**
 * Clubs y delegados (para el delegado): lista de clubs con su comunidad y los delegados de su gestión.
 * El celular abre WhatsApp directamente. El delegado puede cambiar solo el logo de su club.
 */
@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-clubs-delegados',
  templateUrl: './clubs-delegados.component.html',
  styleUrls: ['./clubs-delegados.component.scss'],
})
export class ClubsDelegadosComponent implements OnInit {
  clubs: any[] = [];
  gestion: number | null = null;
  miClub: number | null = null;
  filtro = '';
  cargando = false;
  subiendo = false;
  imgURL = environment.apiUrl + '/uploads/img/';

  constructor(private clubService: ClubService, private snackbar: SnackbarService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.clubService.directorio().subscribe({
      next: (r) => {
        this.gestion = r.gestion;
        this.miClub = r.mi_club;
        // Mi club primero, luego por nombre
        this.clubs = [...r.clubs].sort((a, b) => Number(b.id === r.mi_club) - Number(a.id === r.mi_club));
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; this.error(e); },
    });
  }

  get filtrados(): any[] {
    const t = this.filtro.trim().toLowerCase();
    if (!t) return this.clubs;
    return this.clubs.filter((c) =>
      [c.nombre, c.comunidad, ...c.delegados.map((d: any) => `${d.nombre} ${d.celular || ''}`)]
        .some((x) => String(x || '').toLowerCase().includes(t)));
  }

  /** Enlace de WhatsApp: los celulares bolivianos de 8 dígitos llevan el código 591 */
  whatsapp(celular: string): string | null {
    let n = String(celular || '').replace(/\D/g, '');
    if (!n) return null;
    if (n.length === 8) n = '591' + n;
    return `https://wa.me/${n}`;
  }

  elegirLogo(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      this.snackbar.openSnackBar('El logo debe ser una imagen (JPG, PNG o WEBP)', GlobalCostants.error);
      return;
    }
    this.subiendo = true;
    this.clubService.miLogo(archivo).subscribe({
      next: (r) => {
        this.subiendo = false;
        const c = this.clubs.find((x) => x.id === this.miClub);
        if (c) c.logo = r.logo;
        this.snackbar.openSnackBar(r.message, 'success');
      },
      error: (e) => { this.subiendo = false; this.error(e); },
    });
  }

  private error(e: any): void {
    this.snackbar.openSnackBar(e?.error?.message || GlobalCostants.genericError, GlobalCostants.error);
  }
}
