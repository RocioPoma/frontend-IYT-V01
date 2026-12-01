import { gestionAbiertaActual, leerToken, soloConsultaGestion } from 'src/app/shared/permisos';
import { MediaMatcher } from '@angular/cdk/layout';
import { ChangeDetectorRef, Component, OnDestroy, AfterViewInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CampeonatoService } from 'src/app/servicios/campeonato.service';
import { UserService } from 'src/app/servicios/user.service';
import { jwtDecode } from 'jwt-decode';
import { MatDialog } from '@angular/material/dialog';
import { CompletarPerfilComponent } from 'src/app/component/manage-user/completar-perfil/completar-perfil.component';


/** @title Responsive sidenav */
@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-full-layout',
  templateUrl: 'full.component.html',
  styleUrls: []
})
export class FullComponent implements OnDestroy, AfterViewInit {
  /** Campeonato de otra gestión abierto: el comité técnico / delegado solo consulta */
  get soloConsulta(): boolean { return soloConsultaGestion(); }
  get gestionAbierta(): number | null { return gestionAbiertaActual(); }
  get miGestion(): number | null { return leerToken()?.gestion ?? null; }

  mobileQuery: MediaQueryList;
  usuario: any;
  private _mobileQueryListener: () => void;

  constructor(private campeonatoService: CampeonatoService,
    changeDetectorRef: ChangeDetectorRef,
    private router: Router,
    private activeR: ActivatedRoute,
    private userService: UserService,
    private dialog: MatDialog,
    media: MediaMatcher
  ) {
    this.mobileQuery = media.matchMedia('(min-width: 768px)');
    this._mobileQueryListener = () => changeDetectorRef.detectChanges();
    this.mobileQuery.addListener(this._mobileQueryListener);
  }

  ngOnInit() {
    

    const token = localStorage.getItem('token');
    
    if (token) {
      // Decodificar el token y extraer el nombre
      const decodedToken: any = jwtDecode(token);
      this.usuario = decodedToken?.nombre || 'Usuario desconocido';
      
      // Usuario antiguo sin primer apellido: se le pide completarlo antes de continuar
      if (leerToken()?.perfil_incompleto) {
        this.dialog.open(CompletarPerfilComponent, { width: '480px', disableClose: true })
          .afterClosed().subscribe(() => { this.usuario = leerToken()?.nombre || this.usuario; });
      }
    } else {
      console.log('No hay token en localStorage');
    }
   // this.usuario='Usuario'
    
    /*
    this.usuario='Rocio Poma Silve'
    this.userService.disparadorDeUser.subscribe(data=>{
      console.log('Usuario: ' + data);
      this.usuario=data;
    })*/

  }
  ngOnDestroy(): void {
    this.mobileQuery.removeListener(this._mobileQueryListener);
  }
  ngAfterViewInit() { }

  //------------------------- ADMINISTRAR CAMPEONATO ------------------------
  handleAction() {

    this.campeonatoService.campeonatoEmiter.emit({ data: 0 });
    this.router.navigate(['/integracion/campeonato']);
  }
}
