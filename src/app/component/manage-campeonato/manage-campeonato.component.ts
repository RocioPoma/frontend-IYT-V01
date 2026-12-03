import { exportarPDF } from 'src/app/shared/reporte-pdf';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { CampeonatoService } from 'src/app/servicios/campeonato.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';
import { CampeonatoComponent } from '../dialog/campeonato/campeonato.component';
import { ConfirmationComponent } from '../dialog/confirmation/confirmation.component';

import { DateAdapter } from '@angular/material/core';
import { environment } from 'src/environments/environment';
import { jwtDecode } from 'jwt-decode';
import { puedeGestion, rolPantalla } from '../../shared/permisos';
import { ESTADOS_CAMPEONATO } from 'src/app/servicios/campeonato.service';
import { MatSelect } from '@angular/material/select';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-campeonato',
  templateUrl: './manage-campeonato.component.html',
  styleUrls: ['./manage-campeonato.component.scss']
})
export class ManageCampeonatoComponent implements OnInit {
  /** El comité técnico solo modifica los campeonatos de su gestión */
  puedeGestion = (g: any) => puedeGestion(g);

  displayedColumns: string[] = ['nombre_campeonato', 'anfitrion', 'gestion', 'estado', 'fecha_inicio', 'fecha_fin', 'convocatoria', 'acciones', 'ver'];
  estadosCampeonato = ESTADOS_CAMPEONATO;
  dataSource: any; //almacena los tatos extraidos del backend
  responseMessage: any;
  role: any;

  //----url del servidor backend
  url = environment.apiUrl;
  //----creamos la url para las imagenes
  imgURL = this.url + '/uploads/img/';

  constructor(private campeonatoService: CampeonatoService,
    private ngxService: NgxUiLoaderService,
    private dialog: MatDialog,
    private snackbarService: SnackbarService,
    private dateAdapter: DateAdapter<Date>,
    private router: Router) {
    this.dateAdapter.setLocale('en-GB'); //dd/MM/yyyy
  }

  ngOnInit(): void {

    this.ngxService.start();
    console.log("url: " + this.imgURL);
    this.tableData();

    const token = localStorage.getItem('token');
    if (token) {
      // Decodificar el token y extraer el nombre
      const decodedToken: any = jwtDecode(token);
      this.role = rolPantalla('GESTION'); // 'admin' = puede modificar en este módulo
    } else {
      console.log('No hay token en localStorage');
    }

    this.displayedColumns = this.role === 'user' 
      ? ['nombre_campeonato', 'anfitrion', 'gestion', 'estado', 'fecha_inicio', 'fecha_fin', 'convocatoria', 'ver']  // Agrega las columnas que sí pueden ver los usuarios "user"
      : ['nombre_campeonato', 'anfitrion', 'gestion', 'estado', 'fecha_inicio', 'fecha_fin', 'convocatoria', 'acciones', 'ver'];
  
  }

  tableData() {
    this.campeonatoService.getCampeonato().subscribe((response: any) => {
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
    const dialogRef = this.dialog.open(CampeonatoComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onAddCampeonato.subscribe((response) => {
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
    const dialogRef = this.dialog.open(CampeonatoComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onEditCampeonato.subscribe((response) => {
      this.tableData();
    })
  }

  handleDeleteAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      message: ' eliminar ' + values.nombre_campeonato + ' de la Gestion ' + values.gestion
    };
    const dialogRef = this.dialog.open(ConfirmationComponent, dialogConfig);
    const sub = dialogRef.componentInstance.onEmitStatusChange.subscribe((response) => {
      this.ngxService.start();
      this.deleteCampeonato(values.id);
      dialogRef.close();
    });
  }

  deleteCampeonato(id: any) {
    this.campeonatoService.delete(id).subscribe((response: any) => {
      this.ngxService.stop();
      this.tableData();
      this.responseMessage = response?.message;
      this.snackbarService.openSnackBar(this.responseMessage, "success");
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

  onChange(status: any, id: any) {
    var data = {
      status: status.toString(),
      id: id
    }
    this.campeonatoService.updateStatus(data).subscribe((response: any) => {
      this.ngxService.stop();
      this.tableData();
      this.responseMessage = response?.message;
      this.snackbarService.openSnackBar(this.responseMessage, "success");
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

  textoEstado(valor: string): string {
    return ESTADOS_CAMPEONATO.find((e) => e.valor === valor)?.texto || valor;
  }

  /**
   * Cambia el estado del campeonato. Al pasar a FINALIZADO se avisa que los jugadores
   * con pase por gestiones que se cumple en esta gestión regresan a su club de origen.
   */
  cambiarEstado(c: any, estado: string, select: MatSelect) {
    const aplicar = () => {
      this.campeonatoService.updateEstado({ id: c.id, estado }).subscribe({
        next: (r) => { c.estado = estado; this.snackbarService.openSnackBar(r.message, 'success'); },
        error: (e) => {
          select.value = c.estado;
          this.snackbarService.openSnackBar(e.error?.message || GlobalCostants.genericError, GlobalCostants.error);
        },
      });
    };
    if (estado !== 'finalizado') return aplicar();
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      message: `finalizar el campeonato "${c.nombre_campeonato}" (gestión ${c.gestion}). Los jugadores con pase por gestiones que se cumple en esta gestión regresarán a su club de origen`,
      confirmation: true,
    };
    const ref = this.dialog.open(ConfirmationComponent, dialogConfig);
    let confirmado = false;
    ref.componentInstance.onEmitStatusChange.subscribe(() => { confirmado = true; ref.close(); aplicar(); });
    ref.afterClosed().subscribe(() => { if (!confirmado) select.value = c.estado; });
  }

  //------------------------- ADMINISTRAR CAMPEONATO ------------------------
  handleAction(values: any) {
    this.campeonatoService.campeonatoEmiter.emit({ data: values.id});
    this.router.navigate(['/integracion/dcampeonato',values.id]);
    /*
    //Mostrar y ocultar parte de la vista

    document.getElementById('contenido_camp')!.style.display = 'none';
    document.getElementById('id-detalle-camp')!.style.display='block';

    //emitimos datos
    this.campeonatoService.campeonatoEmiter.emit({ data: 1, datosCampeonato: values });
    */

    /*
     console.log('VALORES:'+values)
     this.campeonatoService.disparador.emit({data:1,idCampeonato:values.id});
     this.router.navigate(['/integracion/dcampeonato']);
     */
    // console.log('VALORES:'+values)
    //this.router.navigate(['/integracion/dcampeonato']);

    // this.campeonatoService.obtenerCampeonato(values);
    //this.router.navigate(['/integracion/dcampeonato']);
  }

  /** Reporte PDF de la lista (respeta el filtro de búsqueda) */
  reportePDF() {
    const datos: any[] = this.dataSource?.filteredData || this.dataSource?.data || [];
    exportarPDF({
      titulo: 'Reporte de campeonatos',
      columnas: ['N°', 'Campeonato', 'Gestión', 'Inicio', 'Fin', 'Estado'],
      filas: datos.map((f: any, i: number) => [i + 1, f.nombre_campeonato, f.gestion, f.fecha_i, f.fecha_f,
        f.estado ? this.textoEstado(f.estado) : (f.status === 'true' ? 'Activo' : 'Concluido')]),
      archivo: 'campeonatos',
    });
  }
}
