import { puede } from 'src/app/shared/permisos';
import { imagenDeporte } from 'src/app/shared/deportes';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DisciplinaService } from 'src/app/servicios/disciplina.service';
import { SnackbarService } from 'src/app/servicios/snackbar.service';
import { GlobalCostants } from 'src/app/shared/global-constants';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-manage-disciplina',
  templateUrl: './manage-disciplina.component.html',
  styleUrls: ['./manage-disciplina.component.scss']
})
export class ManageDisciplinaComponent implements OnInit {
  /** Solo el administrador activa o desactiva disciplinas */
  readonly editable = puede('CATALOGOS');


  datosDisciplina: any = [];
  responseMessage: any;
  imgURL='../../../assets/img/deportes/';
  extension='.jpg';

  imagen = imagenDeporte;

  //imagen=['futbol', 'futsal','futbol_8','baloncesto','']
  
  constructor( private disciplinaService:DisciplinaService,
    private snackbarService: SnackbarService) { }

  ngOnInit(): void {
    this.datosDisciplinaTabla();
  }

  datosDisciplinaTabla(){
    this.disciplinaService.getAllDisciplina().subscribe(res => {
      this.datosDisciplina = res;
    },
      err => console.log(err))
  }

  onChange(status: any, id: any) {
    var data = {
      status: status.toString(),
      id: id
    }
    this.disciplinaService.updateStatus(data).subscribe((response: any) => {
      this.datosDisciplinaTabla();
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

}
