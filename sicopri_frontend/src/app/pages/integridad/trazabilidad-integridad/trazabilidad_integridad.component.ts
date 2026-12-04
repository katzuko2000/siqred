import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { catchError, forkJoin, of, Subject, switchMap, takeUntil } from 'rxjs';
import { IntegridadService } from '../../../services/expediente_integridad.service';
import { InspectoriasService } from '../../../services/inspectorias.service';
import { eventosIntegridad } from './seguimiento_integridad.model';

@Component({
  selector: 'app-trazabilidad-integridad', standalone: true, imports: [CommonModule],
  templateUrl: './trazabilidad_integridad.component.html',
  styleUrl: './trazabilidad_integridad.component.css'
})
export class TrazabilidadIntegridadComponent implements OnInit, OnDestroy {
  @Input() idExpediente = 0;
  @Output() cerrar = new EventEmitter<void>();
  cinv = '';
  cargando = true;
  error = '';
  avisos: string[] = [];
  movimientos: any[] = [];
  registro: any = null;
  ultimoEnvio: any = null;
  nivelActual: number | null = null;
  faseActual = '';
  plazoActual: any = null;

  private presentar(m: any): any {
    const equivalencias: Record<string, string> = {
      ENVIO_N3: 'INTEGRIDAD ENVIADA A NIVEL 3', ENVIO_N4: 'INTEGRIDAD ENVIADA A NIVEL 4',
      RESPUESTA_N3_N2: 'INTEGRIDAD RESPUESTA ENVIADA A NIVEL 2',
      RESPUESTA_N4_N3: 'INTEGRIDAD RESPUESTA ENVIADA A NIVEL 3',
      REMISION_N3_N2: 'INTEGRIDAD RESPUESTA REMITIDA A NIVEL 2',
      DEVOLUCION_N2_N3: 'INTEGRIDAD DEVUELTA A NIVEL 3'
    };
    const accion = equivalencias[m.accion] || m.accion || '';
    const titulos: Record<string, [string, string, string]> = {
      'INTEGRIDAD ORIGINAL OBSERVADO A NIVEL 2': ['observacion', 'OBSERVADO / DEVUELTO', 'Documento observado por Nivel 3 y devuelto a Nivel 2'],
      'INTEGRIDAD ORIGINAL OBSERVADO A NIVEL 3': ['observacion', 'OBSERVADO / DEVUELTO', 'Documento observado por Nivel 4 y devuelto a Nivel 3'],
      'INTEGRIDAD ORIGINAL REENVIADO A NIVEL 3': ['envio', 'SUBSANACIÓN / REENVÍO', 'Documento subsanado reenviado a Nivel 3'],
      'INTEGRIDAD ORIGINAL REENVIADO A NIVEL 4': ['envio', 'SUBSANACIÓN / REENVÍO', 'Documento subsanado reenviado a Nivel 4'],
      'INTEGRIDAD RESPUESTA OBSERVADA A NIVEL 3': ['observacion', 'OBSERVADO / DEVUELTO', 'Respuesta observada por IGE y devuelta a Nivel 3'],
      'INTEGRIDAD RESPUESTA OBSERVADA A NIVEL 4': ['observacion', 'OBSERVADO / DEVUELTO', 'Observación trasladada a Nivel 4'],
      'INTEGRIDAD INVESTIGACION INICIADA': ['investigacion', 'INVESTIGACIÓN', 'Investigación iniciada'],
      'INTEGRIDAD EXPEDIENTE CONCLUIDO': ['conclusion', 'CIERRE FINAL', 'Expediente concluido por IGE'],
      'INTEGRIDAD EXPEDIENTE ARCHIVADO': ['archivo', 'CIERRE FINAL', 'Expediente archivado por IGE'],
      'INTEGRIDAD REGISTRADA': ['registro', 'REGISTRO', 'Expediente registrado'],
      'INTEGRIDAD ENVIADA A NIVEL 3': ['envio', 'ENVÍO', 'Expediente enviado a Nivel 3'],
      'INTEGRIDAD ENVIADA A NIVEL 4': ['envio', 'ENVÍO', 'Expediente enviado a Nivel 4'],
      'INTEGRIDAD RESPUESTA ENVIADA A NIVEL 2': ['recepcion', 'REGRESO A IGE', 'Respuesta recibida en Nivel 2'],
      'INTEGRIDAD RESPUESTA REMITIDA A NIVEL 2': ['recepcion', 'REGRESO A IGE', 'Informe remitido a Nivel 2'],
      'INTEGRIDAD RESPUESTA ENVIADA A NIVEL 3': ['recepcion', 'REGRESO', 'Respuesta recibida en Nivel 3'],
      'INTEGRIDAD RESPUESTA GUARDADA': ['documento', 'INFORME', 'Informe registrado'],
      'INTEGRIDAD DOCUMENTO DE RESPUESTA GUARDADO': ['documento', 'DOCUMENTO', 'Documento añadido al informe'],
      'INTEGRIDAD DOCUMENTO CORREGIDO': ['documento', 'CORRECCIÓN', 'Documento corregido'],
      'INTEGRIDAD DEVUELTA A NIVEL 3': ['observacion', 'OBSERVADO / DEVUELTO', 'Observado por IGE y devuelto a Nivel 3'],
    };
    const [clase, etiqueta, titulo] = (m.plazo ? ['plazo', 'PLAZO', accion === 'REGISTRO DE PLAZO' ? 'Plazo registrado' : 'Plazo actualizado'] : titulos[accion]) || ['preparacion', 'ACTUACIÓN', accion || 'Actuación registrada'];
    let observacion = m.observacion;
    if(accion.startsWith('INTEGRIDAD ORIGINAL OBSERVADO')) { try { const o = JSON.parse(observacion); observacion = `${o.nombre}: ${o.motivo}`; } catch { /* Conserva el texto original legado. */ } }
    return {...m, observacion, clase, etiqueta, titulo,
      recorrido: m.nivelOrigen && m.nivelDestino ? (m.nivelOrigen === m.nivelDestino
        ? `Nivel ${m.nivelOrigen}` : `Nivel ${m.nivelOrigen} → Nivel ${m.nivelDestino}`) : '',
      pendienteRevision: clase === 'recepcion'};
  }
  private readonly destruir$ = new Subject<void>();
  constructor(private integridad: IntegridadService, private inspectorias: InspectoriasService) {}

  ngOnInit(): void {
    this.integridad.gestion(this.idExpediente).pipe(
      switchMap(gestion => forkJoin({
        gestion: of(gestion),
        catalogo: this.inspectorias.listar().pipe(catchError(error => {
          this.avisos.push(error.error?.message || 'No se pudieron consultar los nombres de inspectorías. Se conservan sus ID.');
          return of([]);
        })),
        documentos: gestion.puedeConsultarRespuestas ? this.integridad.respuestas(this.idExpediente).pipe(catchError(error => {
          this.avisos.push(error.error?.message || 'No se pudo consultar la autoría de las versiones de respuesta.');
          return of([]);
        })) : of([])
      })), takeUntil(this.destruir$)
    ).subscribe({
      next: ({ gestion, catalogo, documentos }) => {
        this.cinv = gestion.expediente.cinv;
        this.movimientos = eventosIntegridad(gestion,
          [...catalogo, gestion.responsable, gestion.receptora].filter(Boolean), documentos).map(m => {
          const a = (gestion.actuaciones || []).find((x: any) => x.idMovimiento === m.idMovimiento);
          const ig = a && catalogo.find(i => i.idInspectoria === a.idInspectoria);
          return this.presentar(a ? { ...m, origenVisual: ig ? `${ig.nombre} · Nivel ${a.nivel}` : `Inspectoría ID ${a.idInspectoria} · Nivel ${a.nivel}`, destinoVisual: 'Permanece en la misma inspectoría' } : m);
        });
        this.plazoActual = (gestion.plazos || []).find((p: any) => Number(p.idExpediente) === Number(this.idExpediente) && p.activo === 'S') || null;
        this.registro = this.movimientos.find(m => m.clase === 'registro');
        this.ultimoEnvio = this.movimientos.filter(m => ['envio', 'recepcion'].includes(m.clase)).at(-1);
        this.nivelActual = gestion.expediente.nivelActual;
        this.faseActual = (gestion.investigacionIniciada ? 'Investigación en curso' : gestion.faseRespuesta) || (gestion.expediente.idEstado === 3
          ? 'Pendiente de corrección' : 'Sin decisión de cierre confirmada en Integridad');
        this.cargando = false;
      },
      error: error => { this.error = error.error?.message || 'No se pudo consultar la trazabilidad.'; this.cargando = false; }
    });
  }
  ngOnDestroy(): void { this.destruir$.next(); this.destruir$.complete(); }
}
