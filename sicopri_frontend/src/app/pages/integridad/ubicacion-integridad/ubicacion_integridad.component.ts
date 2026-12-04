import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, Subject, takeUntil } from 'rxjs';
import { UsersService, Nucleo, Brigada, Unidad } from '../../../services/users.service';

export interface UbicacionIntegridad {
  idNucleo: string | null;
  idBrigada: string | null;
  idUnidad: string | null;
}

/** Catálogos compartidos de lectura; estado del formulario exclusivo de Integridad. */
@Component({
  selector: 'app-ubicacion-integridad', standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ubicacion_integridad.component.html',
  styles: [`
    :host { display: block; margin: 18px 0; }
    fieldset { border: 1px solid #d5dfd7; border-radius: 8px; padding: 16px; }
    legend { color: #285334; font-weight: 600; font-size: 14px; padding: 0 6px; }
    .ubicacion-fila { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 16px; }
    label { display: flex; flex-direction: column; gap: 8px; font-size: 13px; font-weight: 600; }
    select { width: 100%; min-height: 40px; padding: 8px; border: 1px solid #ced4da; border-radius: 5px; background: white; }
    p { margin: 10px 0 0; font-size: 12px; color: #526358; }
    .error { color: #a51d22; }
    @media(max-width: 800px) { .ubicacion-fila { grid-template-columns: 1fr; } }
  `]
})
export class UbicacionIntegridadComponent implements OnChanges, OnDestroy {
  @Input() valor: UbicacionIntegridad = { idNucleo: null, idBrigada: null, idUnidad: null };
  @Input() disabled = false;
  @Output() valorChange = new EventEmitter<UbicacionIntegridad>();
  seleccion: UbicacionIntegridad = { ...this.valor };
  nucleos: Nucleo[] = [];
  brigadas: Brigada[] = [];
  unidades: Unidad[] = [];
  cargando = false;
  error = '';
  private clave = '';
  private solicitud = 0;
  private destruir$ = new Subject<void>();

  constructor(private users: UsersService) {}

  ngOnChanges(): void {
    const clave = JSON.stringify(this.valor);
    if (clave === this.clave) return;
    this.clave = clave;
    this.seleccion = { ...this.valor };
    this.cargar();
  }

  cambiarNucleo(idNucleo: string | null): void {
    this.seleccion = { idNucleo, idBrigada: null, idUnidad: null };
    this.brigadas = []; this.unidades = [];
    this.emitir(); this.cargar();
  }

  cambiarBrigada(idBrigada: string | null): void {
    this.seleccion = { ...this.seleccion, idBrigada, idUnidad: null };
    this.unidades = [];
    this.emitir(); this.cargar();
  }

  cambiarUnidad(idUnidad: string | null): void {
    this.seleccion = { ...this.seleccion, idUnidad };
    this.emitir();
  }

  private emitir(): void {
    this.clave = JSON.stringify(this.seleccion);
    this.valorChange.emit({ ...this.seleccion });
  }

  private cargar(): void {
    const solicitud = ++this.solicitud;
    const { idNucleo, idBrigada } = this.seleccion;
    this.cargando = true; this.error = '';
    forkJoin({
      nucleos: this.users.getNucleos(),
      brigadas: idNucleo ? this.users.getBrigadas(idNucleo) : of([] as Brigada[]),
      unidades: idNucleo && idBrigada ? this.users.getUnidades(idNucleo, idBrigada) : of([] as Unidad[])
    }).pipe(takeUntil(this.destruir$)).subscribe({
      next: data => {
        if (solicitud !== this.solicitud) return;
        this.nucleos = data.nucleos || [];
        this.brigadas = (data.brigadas || []).filter(b => b.idNucleo === idNucleo);
        this.unidades = (data.unidades || []).filter(u => u.idNucleo === idNucleo && u.idBrigada === idBrigada);
        this.cargando = false;
        if ((this.seleccion.idNucleo && !this.nucleos.some(n => n.idNucleo === this.seleccion.idNucleo)) ||
            (this.seleccion.idBrigada && !this.brigadas.some(b => b.idBrigada === this.seleccion.idBrigada)) ||
            (this.seleccion.idUnidad && !this.unidades.some(u => u.idUnidad === this.seleccion.idUnidad)))
          this.error = 'La ubicación guardada no coincide con el catálogo actual. No se ha modificado; seleccione una ubicación válida para corregirla.';
      },
      error: () => {
        if (solicitud !== this.solicitud) return;
        this.cargando = false;
        this.error = 'No se pudo cargar el catálogo organizacional. Cierre y vuelva a abrir el formulario para reintentar.';
      }
    });
  }

  ngOnDestroy(): void { this.destruir$.next(); this.destruir$.complete(); }
}
