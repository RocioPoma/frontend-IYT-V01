import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { abrirGestion } from '../shared/permisos';

/**
 * Antes de abrir un campeonato (o una de sus categorías) se lee su gestión. Así, el comité técnico
 * y el delegado ven en modo consulta los campeonatos de otras gestiones (los botones de edición se ocultan).
 */
export const gestionCampeonatoGuard: CanActivateFn = (ruta: ActivatedRouteSnapshot) => {
  const id = ruta.paramMap.get('idc') || ruta.paramMap.get('id');
  abrirGestion(null);
  if (!id) return true;
  return inject(HttpClient)
    .get<any>(`${environment.apiUrl}/campeonato/getById/${id}`)
    .pipe(
      map((c) => {
        abrirGestion((Array.isArray(c) ? c[0] : c)?.gestion);
        return true;
      }),
      catchError(() => of(true)),
    );
};

/** Al salir de un campeonato se quita la restricción de gestión */
export const salirCampeonatoGuard: CanActivateFn = () => {
  abrirGestion(null);
  return true;
};
