import { puede } from 'src/app/shared/permisos';
import { exportarPDF } from 'src/app/shared/reporte-pdf';
import { environment } from 'src/environments/environment';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { ClubService } from 'src/app/servicios/club.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';
import { ClubComponent } from '../dialog/club/club.component';
import { ConfirmationComponent } from '../dialog/confirmation/confirmation.component';


@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-club',
  templateUrl: './manage-club.component.html',
  styleUrls: ['./manage-club.component.scss']
})
export class ManageClubComponent implements OnInit {
  /** Modificar este módulo (el presidente solo consulta y genera reportes) */
  readonly editable = puede('GESTION');

  displayedColumns: string[] = ['numero', 'logo', 'nombre', 'comunidad', ...(puede('GESTION') ? ['edit'] : [])];
  imgURL = environment.apiUrl + '/uploads/img/';
  dataSource: any;
  responseMessage: any;

  constructor(private clubService: ClubService,
    private ngxService: NgxUiLoaderService,
    private dialog: MatDialog,
    private snackbarService: SnackbarService,
    private router: Router) { }

  ngOnInit(): void {
    this.ngxService.start();
    this.tableData();
  }

  tableData() {
    this.clubService.getClubs().subscribe((response: any) => {
      this.ngxService.stop();
      this.dataSource = new MatTableDataSource(response);
    }, (error: any) => {
      this.ngxService.stop();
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
    dialogConfig.width = "700px";
    const dialogRef = this.dialog.open(ClubComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onAddClub.subscribe((response) => {
      this.tableData();
    })
  }

  handleEditAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'Edit',
      data:values
    }
    dialogConfig.width = "700px";
    const dialogRef = this.dialog.open(ClubComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onEditClub.subscribe((response) => {
      this.tableData();
    })
  }

  //------------------ LIMINAR CLUB --------------------------------
  handleDeleteAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      message: ' eliminar  el Club ' + values.nombre
    };
    const dialogRef = this.dialog.open(ConfirmationComponent, dialogConfig);
    const sub = dialogRef.componentInstance.onEmitStatusChange.subscribe((response) => {
      this.deleteReglamento(values.id);
      dialogRef.close();
    });
  }

  deleteReglamento(id: any) {
    this.clubService.delete(id).subscribe((response: any) => {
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


  //----------------------------------------------------------------


  /** Reporte PDF de la lista (respeta el filtro de búsqueda) */
  reportePDF() {
    const datos: any[] = this.dataSource?.filteredData || this.dataSource?.data || [];
    exportarPDF({
      titulo: 'Reporte de clubs',
      columnas: ['N°', 'Nombre', 'Comunidad'],
      filas: datos.map((f: any, i: number) => [i + 1, f.nombre, f.comunidad]),
      archivo: 'clubs',
    });
  }
}
