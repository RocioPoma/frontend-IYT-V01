import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

/** Pregunta el tamaño de hoja antes de descargar los carnets: devuelve 'oficio' o 'carta' (o nada si se cancela). */
@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-tamano-hoja',
  template: `
    <h2 mat-dialog-title>Descargar carnets</h2>
    <mat-dialog-content>
      <p class="texto">¿En qué tamaño de hoja va a imprimir? Salen 8 carnets por hoja.</p>
      <div class="opciones">
        <button mat-stroked-button color="primary" class="opcion" (click)="ref.close('oficio')">
          <mat-icon>description</mat-icon>
          <span class="nombre">Oficio</span>
          <small>21,6 × 35,6 cm · carnets de 10 × 8,2 cm</small>
        </button>
        <button mat-stroked-button color="primary" class="opcion" (click)="ref.close('carta')">
          <mat-icon>description</mat-icon>
          <span class="nombre">Carta</span>
          <small>21,6 × 27,9 cm · carnets de 10 × 6,4 cm</small>
        </button>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Cancelar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .texto { margin: 0 0 12px; color: #555; }
    .opciones { display: flex; gap: 12px; flex-wrap: wrap; }
    .opcion { flex: 1 1 180px; height: auto; padding: 14px 10px; display: flex; flex-direction: column; align-items: center; gap: 4px; line-height: 1.3; }
    .opcion .nombre { display: block; font-size: 16px; font-weight: 500; }
    .opcion small { display: block; color: #666; font-size: 12px; }
  `],
})
export class TamanoHojaComponent {
  constructor(public ref: MatDialogRef<TamanoHojaComponent, 'oficio' | 'carta'>) {}
}
