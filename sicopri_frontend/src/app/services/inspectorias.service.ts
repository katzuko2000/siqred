import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';

export interface Inspectoria {
  idInspectoria: number;
  codigo: string;
  codigoOficial: string | null;
  nombre: string;
  acronimo: string;
  nivel: number;
  idInspectoriaPadre: number | null;
  idNucleo: string | null;
  idBrigada: string | null;
  activo: string;
  origenDatos: string;
  referenciaBrigadaPendiente: boolean;
}
export interface InspectoriaDetalle {
  inspectoria: Inspectoria;
  rutaOrganizacional: Inspectoria[];
  subordinadas: Inspectoria[];
  superiorInmediata: Inspectoria | null;
  inspectoriaNivel3: Inspectoria | null;
}

@Injectable({ providedIn: 'root' })
export class InspectoriasService {
  private readonly url = `${environment.HOST}/inspectorias`;
  constructor(private http: HttpClient) {}
  listar(nivel: number | null = null, idNucleo: string | null = null, idPadre: number | null = null): Observable<Inspectoria[]> {
    let params = new HttpParams();
    if (nivel !== null) params = params.set('nivel', nivel);
    if (idNucleo) params = params.set('idNucleo', idNucleo);
    if (idPadre !== null) params = params.set('idPadre', idPadre);
    return this.http.get<Inspectoria[]>(this.url, { params });
  }
  detalle(id: number): Observable<InspectoriaDetalle> {
    return this.http.get<InspectoriaDetalle>(`${this.url}/${id}`);
  }
}
