import { exportarPDF } from 'src/app/shared/reporte-pdf';
import { urlDocumentoPrivado } from 'src/app/shared/permisos';
import { Component, OnInit, ChangeDetectionStrategy, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { JugadorService } from 'src/app/servicios/jugador.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';
import { environment } from 'src/environments/environment';
import { ConfirmationComponent } from '../dialog/confirmation/confirmation.component';
import { JugadorComponent } from '../dialog/jugador/jugador.component';
import { ClubService } from 'src/app/servicios/club.service';
import { jwtDecode } from 'jwt-decode';
import { leerToken } from 'src/app/shared/permisos';
import { SolicitudJugadorDialogComponent } from 'src/app/solicitudes/solicitud-jugador-dialog.component';
import { SolicitudesJugadorComponent } from 'src/app/solicitudes/solicitudes-jugador.component';
import { rolPantalla } from '../../shared/permisos';



//reporte
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-jugador',
  templateUrl: './manage-jugador.component.html',
  styleUrls: ['./manage-jugador.component.scss']
})
export class ManageJugadorComponent implements OnInit {
  displayedColumns: string[] = ['numero', 'foto', 'ci', 'nombre', 'ap_paterno', 'ap_materno', 'fecha_nacimiento', 'NombreClub', 'edad', 'documento', 'edit'];
  dataSource: any;
  dataClub: any = [];
  responseMessage: any;
  role: any;
  /** El delegado no modifica la lista oficial: envía solicitudes al comité técnico */
  esDelegado = leerToken()?.role === 'delegado';
  pestana = 0;
  @ViewChild('misSolicitudes') misSolicitudes?: SolicitudesJugadorComponent;

  //----url del servidor backend
  url = environment.apiUrl;

  //----creamos la url para las imagenes
  imgURL = this.url + '/uploads/img/';

  apiResponse: any = []; //para filtrar con el select
  clubFiltro: any = 'Todos';
  private jugadorFoto: any = null;
 
  //-----PARA REPORTES
  userName: string = '';

  constructor(private jugadorService: JugadorService,
    private clubService: ClubService,
    private ngxService: NgxUiLoaderService,
    private dialog: MatDialog,
    private snackbarService: SnackbarService,
    private router: Router) {

  }




  ngOnInit(): void {
    this.tableData();
    this.getClub();

    const token = localStorage.getItem('token');
    if (token) {
      // Decodificar el token y extraer el nombre
      const decodedToken: any = jwtDecode(token);
      this.role = rolPantalla('GESTION'); // 'admin' = puede modificar en este módulo
      this.userName = decodedToken?.nombre || 'Usuario desconocido';
    } else {
      console.log('No hay token en localStorage');
    }

    this.displayedColumns = this.esDelegado
      ? ['numero', 'foto', 'ci', 'nombre', 'ap_paterno', 'ap_materno', 'fecha_nacimiento', 'NombreClub', 'edad', 'documento', 'solicitar']
      : this.role === 'user'
      ? ['numero', 'foto', 'ci', 'nombre', 'ap_paterno', 'ap_materno', 'fecha_nacimiento', 'NombreClub', 'edad', 'documento']  // Agrega las columnas que sí pueden ver los usuarios "user"
      : ['numero', 'foto', 'ci', 'nombre', 'ap_paterno', 'ap_materno', 'fecha_nacimiento', 'NombreClub', 'edad', 'documento', 'edit'];
  
  }

  //----------------------- LISTA  JUGADORES--------------------------------
  tableData() {
    this.jugadorService.getJugadors().subscribe((response: any) => {
      this.ngxService.stop();
      this.apiResponse = response;
      this.aplicarFiltroClub();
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

  //----------------------- LISTA  CLUBS--------------------------------
  getClub() {
    this.clubService.getClubs().subscribe((response: any) => {
      this.dataClub = response;
    })
  }

  //---------------------------------Fitrador----------------------------------------------------
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
  filterSelection($event: any) {
    this.clubFiltro = $event.value;
    this.aplicarFiltroClub();
  }

  /** Muestra solo los jugadores del club elegido (por id: hay clubs con el mismo nombre en distintas comunidades) */
  private aplicarFiltroClub() {
    const texto = this.dataSource?.filter || '';
    const datos = this.clubFiltro === 'Todos'
      ? (this.apiResponse || [])
      : (this.apiResponse || []).filter((j: any) => String(j.clubId) === String(this.clubFiltro));
    this.dataSource = new MatTableDataSource(datos);
    this.dataSource.filter = texto;
  }

  //------------------- FOTO DESDE LA LISTA -------------------
  /** Comité / administrador: cambia la foto directo. Delegado: abre la solicitud de actualización. */
  get puedeCambiarFoto(): boolean {
    return this.esDelegado || this.role === 'admin';
  }

  cambiarFoto(jugador: any, input: HTMLInputElement) {
    if (!this.puedeCambiarFoto) return;
    if (this.esDelegado) {
      this.solicitarActualizacion(jugador);
      return;
    }
    this.jugadorFoto = jugador;
    input.click();
  }

  subirFoto(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    const jugador = this.jugadorFoto;
    this.jugadorFoto = null;
    if (!archivo || !jugador) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(archivo.type)) {
      this.snackbarService.openSnackBar('La foto debe ser una imagen JPG, PNG o WEBP', GlobalCostants.error);
      return;
    }
    this.ngxService.start();
    this.jugadorService.actualizarFoto(jugador.ci, archivo).subscribe({
      next: (r: any) => {
        this.ngxService.stop();
        jugador.foto = r.foto;
        this.snackbarService.openSnackBar(r.message, 'success');
      },
      error: (e: any) => {
        this.ngxService.stop();
        this.snackbarService.openSnackBar(e.error?.message || GlobalCostants.genericError, GlobalCostants.error);
      },
    });
  }


  //-----------------REPORTE

  //-------------FIN REPORTE

  generatePDF() {
    const filas = (this.dataSource?.filteredData || []).map((j: any, i: number) => [
      i + 1, j.ci, j.nombre, j.ap_paterno, j.ap_materno, j.edad, j.NombreClub,
    ]);
    const club = this.clubFiltro !== 'Todos' ? (this.dataClub || []).find((c: any) => String(c.id) === String(this.clubFiltro)) : null;
    exportarPDF({
      titulo: 'REPORTE DE JUGADORES',
      subtitulo: club ? `Club ${club.nombre} - ${club.comunidad}` : 'Todos los clubs',
      columnas: ['Nº', 'CI', 'Nombre', 'Apellido paterno', 'Apellido materno', 'Edad', 'Club'],
      filas,
      archivo: 'reporte_jugadores',
    });
  }




  handleAddAction() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'Add'
    }
    dialogConfig.width = "700px";
    const dialogRef = this.dialog.open(JugadorComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onAddJugador.subscribe((response) => {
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
    const dialogRef = this.dialog.open(JugadorComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onEditJugador.subscribe((response) => {
      this.tableData();
    })
  }
  handleUploadFile(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      action: 'file',
      data: values
    }
    dialogConfig.width = "600px";
    const dialogRef = this.dialog.open(JugadorComponent, dialogConfig);
    this.router.events.subscribe(() => {
      dialogRef.close();
    });
    const sub = dialogRef.componentInstance.onEditJugador.subscribe((response) => {
      this.tableData();
    })
  }

  handleDeleteAction(values: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      message: ' eliminar a el/la ' + ' deportista ' + values.nombre + ' ' + values.ap_paterno
    };
    const dialogRef = this.dialog.open(ConfirmationComponent, dialogConfig);
    const sub = dialogRef.componentInstance.onEmitStatusChange.subscribe((response) => {
      this.ngxService.start();
      this.deleteJugador(values.ci);
      dialogRef.close();
    });
  }

  deleteJugador(ci: any) {
    this.jugadorService.delete(ci).subscribe((response: any) => {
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

  onChange(status: any, ci: any) {
    var data = {
      status: status.toString(),
      ci: ci
    }
    this.jugadorService.updateStatus(data).subscribe((response: any) => {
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



  /** Los documentos personales solo se abren con sesión iniciada */
  docPrivado(nombre: string): string {
    return urlDocumentoPrivado(this.imgURL, nombre);
  }

  // ---------- Delegado: solicitudes al comité técnico ----------
  nuevaSolicitud() {
    this.dialog.open(SolicitudJugadorDialogComponent, { width: '760px', maxWidth: '96vw', data: { modo: 'alta' } })
      .afterClosed().subscribe((ok) => {
        if (!ok) return;
        this.pestana = 1;
        setTimeout(() => this.misSolicitudes?.cargar());
      });
  }

  solicitarActualizacion(jugador: any) {
    this.dialog.open(SolicitudJugadorDialogComponent, { width: '760px', maxWidth: '96vw', data: { modo: 'actualizacion', jugador } })
      .afterClosed().subscribe((ok) => {
        if (!ok) return;
        this.pestana = 1;
        setTimeout(() => this.misSolicitudes?.cargar());
      });
  }
}
