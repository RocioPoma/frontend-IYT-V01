import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { UserService } from '../../../servicios/user.service';
import { SnackbarService } from '../../../servicios/snackbar.service';
import { GlobalCostants } from '../../../shared/global-constants';
import { leerToken } from '../../../shared/permisos';

/**
 * Se abre al ingresar cuando el usuario todavía no registró su primer apellido
 * (usuarios creados antes de que existieran los campos de apellidos).
 */
@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-completar-perfil',
  template: `
    <h2 mat-dialog-title>Complete sus datos</h2>
    <mat-dialog-content>
      <p class="aviso"><b>Para continuar, complete los datos de sus apellidos.</b>
        Si en "Nombre(s)" escribió también sus apellidos, déjelo solo con su nombre y ponga los apellidos donde corresponde.</p>
      <form [formGroup]="form" (ngSubmit)="guardar()">
        <mat-form-field appearance="fill" class="campo">
          <mat-label>Nombre(s)</mat-label>
          <input matInput class="mayus" formControlName="name" required>
          <mat-error>Ingrese su nombre.</mat-error>
        </mat-form-field>
        <mat-form-field appearance="fill" class="campo">
          <mat-label>Primer apellido</mat-label>
          <input matInput class="mayus" formControlName="primer_apellido" required cdkFocusInitial>
          <mat-error>El primer apellido es obligatorio y solo admite letras.</mat-error>
        </mat-form-field>
        <mat-form-field appearance="fill" class="campo">
          <mat-label>Segundo apellido</mat-label>
          <input matInput class="mayus" formControlName="segundo_apellido">
          <mat-error>Solo se admiten letras.</mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="center">
      <button mat-raised-button color="primary" (click)="guardar()" [disabled]="form.invalid || guardando">Guardar y continuar</button>
    </mat-dialog-actions>
  `,
  styles: [`.campo { width: 100%; } .aviso { font-size: 13px; color: #555; margin: 0 0 12px; }`],
})
export class CompletarPerfilComponent implements OnInit {
  form!: FormGroup;
  guardando = false;

  constructor(private fb: FormBuilder,
    private userService: UserService,
    private snackbar: SnackbarService,
    private dialogRef: MatDialogRef<CompletarPerfilComponent>) { }

  ngOnInit(): void {
    const ap = [Validators.minLength(2), Validators.pattern(GlobalCostants.apellidoRegex)];
    this.form = this.fb.group({
      name: [leerToken()?.nombre || '', [Validators.required, Validators.minLength(2), Validators.pattern(GlobalCostants.nameRegex)]],
      primer_apellido: ['', [Validators.required, ...ap]],
      segundo_apellido: ['', ap],
    });
    this.userService.perfil().subscribe({
      next: (p) => this.form.patchValue({
        name: p.name || '',
        primer_apellido: p.primer_apellido || '',
        segundo_apellido: p.segundo_apellido || '',
      }),
      error: () => { },
    });
  }

  guardar() {
    if (this.form.invalid || this.guardando) return;
    this.guardando = true;
    const v = this.form.value;
    this.userService.completarPerfil({
      name: String(v.name).trim(),
      primer_apellido: String(v.primer_apellido).trim(),
      segundo_apellido: String(v.segundo_apellido || '').trim() || null,
    }).subscribe({
      next: (r) => {
        localStorage.setItem('token', r.token);
        this.snackbar.openSnackBar(r.message, 'success');
        this.dialogRef.close(true);
      },
      error: (e) => {
        this.guardando = false;
        this.snackbar.openSnackBar(e.error?.message || GlobalCostants.genericError, GlobalCostants.error);
      },
    });
  }
}
