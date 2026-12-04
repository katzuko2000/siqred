import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';

import { ExpedienteService } from '../../services/expediente.service';

@Component({
  selector: 'app-trazabilidad-qrd',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trazabilidad-qrd.component.html',
  styleUrl: './trazabilidad-qrd.component.css'
})
export class TrazabilidadQrdComponent {

  @Input() expediente: any = null;

  @Output() cerrar =
    new EventEmitter<void>();

  inicioActivo = false;
  cargando = false;
  error = '';

  movimientos: any[] = [];

  constructor(
    private expedienteService: ExpedienteService
  ) {}

  iniciarTrazabilidad(): void {
    const idExpediente = Number(
      this.expediente?.idExpediente
    );

    if (!idExpediente) {
      this.error =
        'No se encontró el expediente.';
      return;
    }

    this.inicioActivo = true;
    this.cargando = true;
    this.error = '';

    this.expedienteService
      .listarMovimientos(idExpediente)
      .subscribe({
        next: (data: any[]) => {
          this.movimientos =
            (data || []).map(
              (movimiento: any) => ({
                ...movimiento,
                origenVisual:
                  movimiento.origenVisual || this.nivelVisual(
                    movimiento.nivelOrigen
                  ),
                destinoVisual:
                  movimiento.destinoVisual || this.nivelVisual(
                    movimiento.nivelDestino
                  ),
                estadoVisual:
                  this.estadoVisual(
                    movimiento.accion
                  )
              })
            );

          this.cargando = false;
        },

        error: (err) => {
          console.error(
            'ERROR AL CARGAR TRAZABILIDAD:',
            err
          );

          this.movimientos = [];
          this.cargando = false;

          this.error =
            err?.error?.message ||
            'No se pudo cargar la trazabilidad.';
        }
      });
  }

  nivelVisual(nivel: any): string {
    const numero = Number(nivel);

    return [2, 3, 4].includes(numero)
      ? `QRD NIVEL ${numero}`
      : '-';
  }

  estadoVisual(accion: any): string {
    const texto = String(
      accion || ''
    ).toUpperCase();

    if (texto.includes('RESPUESTA') || texto.includes('REMISION')) return texto.includes('GUARDADA') ? 'INFORME PREPARADO' : 'RESPUESTA REMITIDA';
    if (texto.includes('RECIBIDO')) return 'RECIBIDO';
    if (texto.includes('ENVIO') || texto.includes('ENVIA')) return 'ENVIADO';
    if (texto.includes('PLAZO')) return 'PLAZO REGISTRADO';
    return 'REGISTRADO';
  }

  cerrarModal(): void {
    this.cerrar.emit();
  }
}