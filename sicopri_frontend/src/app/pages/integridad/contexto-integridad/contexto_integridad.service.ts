import { Injectable } from '@angular/core';
import { map } from 'rxjs';
import { IntegridadService } from '../../../services/expediente_integridad.service';
@Injectable({ providedIn: 'root' })
export class ContextoIntegridadService {
  constructor(private api: IntegridadService) {}
  obtener() { return this.api.contexto(); }
  seleccionar(id: number, _rol: number) { return this.api.seleccionarContexto(id); }
  preferida(_rol: number) { return this.api.contexto().pipe(map(c => c.idInspectoria || null)); }
}
