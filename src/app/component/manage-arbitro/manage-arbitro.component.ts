import { puede } from 'src/app/shared/permisos';
import { exportarPDF } from 'src/app/shared/reporte-pdf';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { ArbitroService } from 'src/app/servicios/arbitro.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';
import { ArbitroComponent } from '../dialog/arbitro/arbitro.component';
import { ConfirmationComponent } from '../dialog/confirmation/confirmation.component';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-arbitro',
  templateUrl: './manage-arbitro.component.html',
  styleUrls: ['./manage-arbitro.component.scss']
})
export class ManageArbitroComponent implements OnInit {
  /** Modificar este módulo (el presidente solo consulta y genera reportes) */
  readonly editable = puede('GESTION');

  displayedColumns: string[] = ['numero', 'nombre', 'ap_paterno', 'ap_materno', 'telefono', 'funcion', ...(puede('GESTION') ? ['acciones'] : [])]; 
  dataSource: any;
  responseMessage: any;

  constructor(private arbitroService: ArbitroService,
    private dialog: MatDialog,
    private snackbarService: SnackbarService,
    private router: Router) { }
 
  ngOnInit(): void {
    this.tableData();
  }

  tableData() {
    this.arbitroService.getArbitro().subscribe((response: any) => {
      this.dataSource = new MatTableDataSource(response);
    }, (error: any) => {
      if (error.error?.message) {
        this.responseMessage = error.error?.message;
      }
      else {
        this.responseMessage = GlobalCostants.genericError;
      }
      this.snackbarService.openSnackBar(this.responseMessage, GlobalCostants.error);
    })
  }

  //---------------------------------Fitrador----------------------------------------------------
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  handleAddAction() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'Add'
    }
    dialogConfig.width = "700px";
    const dialogRef = this.dialog.open(ArbitroComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onAddArbitro.subscribe((response) => {
      this.tableData();
    })
  }

  handleEditAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'Edit',
      data: values
    }
    dialogConfig.width = "700px";
    const dialogRef = this.dialog.open(ArbitroComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onEditArbitro.subscribe((response) => {
      this.tableData();
    })
  }
 
  handleDeleteAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      message: ' eliminar al arbitro '+ values.nombre +' '+ values.ap_paterno
    };
    const dialogRef = this.dialog.open(ConfirmationComponent, dialogConfig);
    const sub = dialogRef.componentInstance.onEmitStatusChange.subscribe((response) => {
      this.deleteArbitro(values.ci);
      dialogRef.close();
    });
  }

  deleteArbitro(ci: any) {
    this.arbitroService.delete(ci).subscribe((response: any) => {
      this.tableData();
      this.responseMessage = response?.message;
      this.snackbarService.openSnackBar(this.responseMessage, "success");
    }, (error: any) => {
      if (error.error?.message) {
        this.responseMessage = error.error?.message;
      }
      else {
        this.responseMessage = GlobalCostants.genericError;
      }
      this.snackbarService.openSnackBar(this.responseMessage, GlobalCostants.error);
    })
  }

  onChange(status: any, ci: any) {
    var data = {
      status: status.toString(),
      ci: ci
    }
    this.arbitroService.updateStatus(data).subscribe((response: any) => {
      this.tableData();
      this.responseMessage = response?.message;
      this.snackbarService.openSnackBar(this.responseMessage, "success");
    }, (error: any) => {
      if (error.error?.message) {
        this.responseMessage = error.error?.message;
      }
      else {
        this.responseMessage = GlobalCostants.genericError;
      }
      this.snackbarService.openSnackBar(this.responseMessage, GlobalCostants.error);
    })
  }


  /** Reporte PDF de la lista (respeta el filtro de búsqueda) */
  reportePDF() {
    const datos: any[] = this.dataSource?.filteredData || this.dataSource?.data || [];
    exportarPDF({
      titulo: 'Reporte de árbitros',
      columnas: ['N°', 'CI', 'Nombre', 'Ap. paterno', 'Ap. materno', 'Teléfono', 'Función'],
      filas: datos.map((f: any, i: number) => [i + 1, f.ci, f.nombre, f.ap_paterno, f.ap_materno, f.telefono, f.funcion]),
      archivo: 'arbitros',
    });
  }
}
