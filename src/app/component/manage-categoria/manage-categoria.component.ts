import { puede } from 'src/app/shared/permisos';
import { exportarPDF } from 'src/app/shared/reporte-pdf';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CategoriaService } from 'src/app/servicios/categoria.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';
import { CategoriaComponent } from '../dialog/categoria/categoria.component';
import { ConfirmationComponent } from '../dialog/confirmation/confirmation.component';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-categoria',
  templateUrl: './manage-categoria.component.html',
  styleUrls: ['./manage-categoria.component.scss']
})
export class ManageCategoriaComponent implements OnInit {
  /** Solo el administrador modifica categorías; el comité técnico y el presidente las consultan */
  readonly editable = puede('CATALOGOS');

  displayedColumns: string[] = puede('CATALOGOS') ? ['numero', 'nombre', 'acciones'] : ['numero', 'nombre'];
  dataSource: any; //almacena los tatos extraidos del backend
  responseMessage: any;

  constructor(private categoriaService:CategoriaService,
    private dialog: MatDialog,
    private snackbarService: SnackbarService,
    private router: Router) { }

  ngOnInit(): void {
    this.tableData();
  } 
  tableData() {
    this.categoriaService.getAllCategoria().subscribe((response: any) => {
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

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  handleAddAction() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'Add'
    }
    dialogConfig.width = "600px";
    const dialogRef = this.dialog.open(CategoriaComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onAddCategoria.subscribe((response) => {
      this.tableData();
    })
  }

  handleEditAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'Edit',
      data: values
    }
    dialogConfig.width = "600px";
    const dialogRef = this.dialog.open(CategoriaComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onEditCategoria.subscribe((response) => {
      this.tableData();
    })
  }

  handleDeleteAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      message: ' eliminar ' + values.nombre 
    };
    const dialogRef = this.dialog.open(ConfirmationComponent, dialogConfig);
    const sub = dialogRef.componentInstance.onEmitStatusChange.subscribe((response) => {
      this.deleteReglamento(values.id);
      dialogRef.close();
    });
  }

  deleteReglamento(id: any) {
    this.categoriaService.delete(id).subscribe((response: any) => {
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

  onChange(status: any, id: any) {
    var data = {
      status: status.toString(),
      id: id
    }
    this.categoriaService.updateStatus(data).subscribe((response: any) => {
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
      titulo: 'Reporte de categorías',
      columnas: ['N°', 'Nombre', 'Estado'],
      filas: datos.map((f: any, i: number) => [i + 1, f.nombre, f.estado === 'true' ? 'Habilitada' : 'Deshabilitada']),
      archivo: 'categorias',
    });
  }
}
