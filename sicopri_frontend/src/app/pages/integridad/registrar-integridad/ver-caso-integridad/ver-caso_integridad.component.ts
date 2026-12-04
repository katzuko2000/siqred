import { prepararAvisoEnvioIntegridad } from '../../confirmacion-envio_integridad';
import { RevisionInicialIntegridadComponent } from '../../revision-inicial-integridad/revision-inicial_integridad.component';
import { PdfPreviewComponent } from '../../../../shared/pdf-preview.component';
import {
  Component,
  HostListener,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
  SimpleChanges
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TrazabilidadIntegridadComponent } from '../../trazabilidad-integridad/trazabilidad_integridad.component';
import { diasCalendarioInclusivos } from '../../trazabilidad-integridad/seguimiento_integridad.model';
import { RespuestasIntegridadComponent } from '../../respuestas-integridad/respuesta_integridad.component';
import { Subject, takeUntil } from 'rxjs';
import { JwtHelperService } from '@auth0/angular-jwt';
import { environment } from '../../../../../environments/environment.development';
import { UsersService, Nucleo } from '../../../../services/users.service';
import { InspectoriasService, Inspectoria, InspectoriaDetalle } from '../../../../services/inspectorias.service';

import {
  DomSanitizer,
  SafeResourceUrl
} from '@angular/platform-browser';

import Swal from 'sweetalert2';

import {
  IntegridadService
} from '../../../../services/expediente_integridad.service';

import {
  ExpedienteService
} from '../../../../services/expediente.service';


@Component({
  selector: 'app-ver-caso-integridad',

  standalone: true,

  imports: [RevisionInicialIntegridadComponent, PdfPreviewComponent,
    CommonModule,
    FormsModule,
    RespuestasIntegridadComponent,
    TrazabilidadIntegridadComponent
  ],

  templateUrl:
    './ver-caso_integridad.component.html',

  styleUrl:
    './ver-caso_integridad.component.css'
})
export class VerCasoIntegridadComponent
  implements OnInit, OnChanges, OnDestroy {

  // La preparación se guarda explícitamente; el envío utiliza solo la versión persistida.
  esIntegridadNivel2 = false;
  gestion: any = null;
  trazabilidadAbierta = false;
  revisionInicialAbierta = false;
  respuestasAbiertas = false;
  @ViewChild(RespuestasIntegridadComponent) respuestas?: RespuestasIntegridadComponent;

  abrirRespuestas(): void {
    if (!this.gestion?.puedeConsultarRespuestas || this.guardandoGestion) return;
    this.respuestas?.abrirFormulario();
    this.respuestasAbiertas = true;
  }

  actuacion: 'investigacion' | 'conclusion' | 'archivo' | null = null;
  motivoActuacion = '';
  documentosRevisados = false;
  operacionActuacion = '';
  get tituloActuacion(): string { return this.actuacion === 'investigacion' ? 'DERIVADO A INVESTIGACIÓN' : this.actuacion === 'conclusion' ? 'CONCLUIR EXPEDIENTE' : 'ARCHIVAR EXPEDIENTE'; }
  abrirActuacion(tipo: 'investigacion' | 'conclusion' | 'archivo'): void {
    const permiso = { investigacion: 'puedeInvestigar', conclusion: 'puedeConcluir', archivo: 'puedeArchivar' }[tipo];
    if (!this.gestion?.[permiso] || this.guardandoGestion) return;
    this.actuacion = tipo; this.motivoActuacion = ''; this.documentosRevisados = false; this.operacionActuacion = crypto.randomUUID();
  }
  confirmarActuacion(): void {
    if (!this.actuacion || this.guardandoGestion || !this.motivoActuacion.trim() || (this.actuacion !== 'investigacion' && !this.documentosRevisados)) return;
    const id = this.gestion.expediente.idExpediente, tipo = this.actuacion;
    const body = { idAsignacionEsperada: this.gestion.asignacion.idAsignacion,
      idRespuestaEsperada: tipo === 'investigacion' ? null : this.gestion.asignacion.idRespuesta,
      idOperacion: this.operacionActuacion, motivo: this.motivoActuacion.trim(), confirmado: true, documentosRevisados: this.documentosRevisados };
    this.guardandoGestion = true; this.errorGestion = '';
    this.integridadService.registrarActuacion(id, tipo, body).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
      next: () => { this.guardandoGestion = false; this.actuacion = null; this.mensajeGestion = tipo === 'investigacion' ? 'Investigación iniciada. Puede continuar preparando el informe.' : 'Decisión final registrada. El expediente queda disponible para consulta.'; this.cargarGestion(); this.cargarMovimientos(); this.enviado.emit(); },
      error: e => { this.guardandoGestion = false; this.errorGestion = e.error?.message || 'No se pudo confirmar la operación. Consulte el expediente antes de reintentar.'; }
    });
  }
  editandoPlazo = false;
  errorGestion = '';
  mensajeGestion = '';
  guardandoGestion = false;
  motivoAsignacion = '';
  motivoEnvio = '';
  motivoEnvioN4 = '';
  fechaInicioPlazo = '';
  fechaFinPlazo = '';
  private pendiente: { tipo: string; body: any } | null = null;

  cargarGestion(): void {
    const id = Number(this.denuncia?.idExpediente);
    if (!id) return;
    this.integridadService.gestion(id).pipe(takeUntil(this.destruir$)).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
      next: data => {
        this.gestion = data;
        this.editandoPlazo = !data.plazo;
        this.fechaInicioPlazo = data.plazo?.fechaInicio || '';
        this.fechaFinPlazo = data.plazo?.fechaFin || '';
        if (this.pendiente?.body.idOperacion && data.asignaciones?.some((a: any) => a.idOperacion === this.pendiente?.body.idOperacion)) {
          const tipo = this.pendiente.tipo;
          if (tipo === 'enviar' || tipo === 'enviar4') prepararAvisoEnvioIntegridad(data.expediente.cinv, tipo === 'enviar4' ? 3 : 2, tipo === 'enviar4' ? 4 : 3)();
          this.pendiente = null;
          this.mensajeGestion = 'La consulta confirmó que la operación quedó guardada.';
        }
      },
      error: error => this.errorGestion = this.errorGestion || error.error?.message || 'No se pudo consultar la preparación del expediente.'
    });
  }

  get nombreNucleoIg(): string {
    const id = this.gestion?.responsable?.idNucleo;
    return this.nucleosInspectorias.find(n => n.idNucleo === id)?.nombre || id || 'Sin asignar';
  }

  get puedeEnviar(): boolean {
    return !!this.gestion?.puedePreparar && !!this.gestion?.asignacion && !!this.gestion?.plazo && !this.guardandoGestion;
  }

  guardarInspectoria(): void {
    if (!this.gestion?.puedePreparar || this.guardandoGestion) return;
    if (this.pendiente && this.pendiente.tipo !== 'asignar') return;
    const body = this.pendiente?.body || {
      idInspectoriaResponsable: this.idInspectoriaSeleccionada,
      idAsignacionAnterior: this.gestion.asignacion?.idAsignacion || null,
      motivo: this.motivoAsignacion,
      idOperacion: crypto.randomUUID()
    };
    this.pendiente = { tipo: 'asignar', body };
    this.ejecutarGestion('asignar', body);
  }

  get puedeEditarPlazo(): boolean {
    return this.esIntegridadNivel2 && !!this.gestion?.puedePreparar && !this.guardandoGestion && !this.pendiente;
  }

  get diasPlazo(): number | null {
    return diasCalendarioInclusivos(this.fechaInicioPlazo, this.fechaFinPlazo);
  }

  editarPlazo(): void {
    if (this.puedeEditarPlazo) this.editandoPlazo = true;
  }

  cancelarPlazo(): void {
    if (this.guardandoGestion) return;
    this.fechaInicioPlazo = this.gestion?.plazo?.fechaInicio || '';
    this.fechaFinPlazo = this.gestion?.plazo?.fechaFin || '';
    this.editandoPlazo = !this.gestion?.plazo;
  }

  guardarPlazo(): void {
    if (!this.puedeEditarPlazo || !this.editandoPlazo || this.diasPlazo === null) return;
    this.ejecutarGestion('plazo', {
      fechaInicio: this.fechaInicioPlazo,
      fechaFin: this.fechaFinPlazo,
      idSeguimientoAnterior: this.gestion.plazo?.idSeguimiento || null
    });
  }

  enviarANivel4(): void {
    if (!this.gestion?.puedeEnviarNivel4 || this.guardandoGestion || !this.motivoEnvioN4.trim()) return;
    if (this.pendiente && this.pendiente.tipo !== 'enviar4') return;
    const body = this.pendiente?.body || {
      idAsignacion: this.gestion.asignacion.idAsignacion,
      motivo: this.motivoEnvioN4,
      idOperacion: crypto.randomUUID()
    };
    this.pendiente = { tipo: 'enviar4', body };
    this.ejecutarGestion('enviar4', body);
  }

  private ejecutarGestion(tipo: string, body: any): void {
    this.guardandoGestion = true;
    this.errorGestion = '';
    this.mensajeGestion = '';
    const id = Number(this.denuncia.idExpediente);
    const confirmarEnvio = prepararAvisoEnvioIntegridad(this.gestion?.expediente?.cinv || this.denuncia.cinv, tipo === 'enviar4' ? 3 : 2, tipo === 'enviar4' ? 4 : 3);
    const llamada = tipo === 'asignar' ? this.integridadService.asignar(id, body)
      : tipo === 'plazo' ? this.integridadService.plazo(id, body)
      : tipo === 'enviar4' ? this.integridadService.enviarNivel4(id, body) : this.integridadService.enviarNivel3(id, body);
    llamada.pipe(takeUntil(this.destruir$)).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
      next: () => {
        this.guardandoGestion = false;
        if (tipo === 'enviar' || tipo === 'enviar4') confirmarEnvio();
        this.pendiente = null;
        this.mensajeGestion = tipo === 'enviar4' ? 'Expediente enviado a la inspectoría responsable de Nivel 4. Se conserva el plazo inicial.'
          : tipo === 'enviar' ? 'Expediente enviado a la inspectoría receptora de Nivel 3.' : 'Preparación guardada correctamente. El expediente permanece en Nivel 2.';
        this.cargarGestion();
        this.cargarMovimientos();
        if (tipo === 'enviar' || tipo === 'enviar4') this.enviado.emit();
      },
      error: error => {
        this.guardandoGestion = false;
        if (error.status >= 400 && error.status < 500) this.pendiente = null;
        this.errorGestion = error.error?.message || 'Respuesta no confirmada. Consulte el estado antes de reintentar; se conservará el identificador de la operación.';
        this.cargarGestion();
      }
    });
  }

  inspectorias: Inspectoria[] = [];
  nucleosInspectorias: Nucleo[] = [];
  filtroNivelInspectoria: number | null = null;
  filtroNucleoInspectoria: string | null = null;
  idInspectoriaSeleccionada: number | null = null;
  jerarquiaInspectoria: InspectoriaDetalle | null = null;
  cargandoInspectorias = false;
  cargandoJerarquia = false;
  errorInspectorias = '';
  private solicitudInspectorias = 0;
  private solicitudJerarquia = 0;
  private readonly destruir$ = new Subject<void>();
  private readonly cancelarCaso$ = new Subject<void>();
  @HostListener('window:siqred-demo-context-changing')
  limpiarContextoDocumental(): void {
    this.cancelarCaso$.next();
    this.actuacion = null; this.guardandoGestion = false; this.liberarPdf(); this.archivoSeleccionado = null;
    this.gestion = null; this.pendiente = null; this.cerrar.emit();
  }


  // =========================================
  // INPUT
  // =========================================

  @Input()
  denuncia: any = null;


  // =========================================
  // OUTPUT
  // =========================================

  @Output()
  cerrar =
    new EventEmitter<void>();


  @Output()
  enviado =
    new EventEmitter<void>();


  // =========================================
  // DATOS DEL CASO
  // =========================================

  detalle: any = null;

  movimientos: any[] = [];
  cargandoMovimientos = false;
  errorMovimientos = '';

  cargandoDetalle: boolean =
    false;

  errorDetalle: string =
    '';


  // =========================================
  // TAB ACTIVO
  // =========================================

  tabActivo: string =
    'registrado';


  // =========================================
  // PDFs
  // =========================================

  archivos: any[] =
    [];

  archivoSeleccionado: any =
    null;

  pdfUrl: SafeResourceUrl | null =
    null;

  objectUrlActual: string | null =
    null;

  cargandoArchivos: boolean =
    false;

  errorArchivos: string =
    '';


  // =========================================
  // CONSTRUCTOR
  // =========================================

  constructor(

    private integridadService:
      IntegridadService,

    private expedienteService:
      ExpedienteService,

    private sanitizer:
      DomSanitizer,
    private inspectoriasService: InspectoriasService,
    private usersService: UsersService

  ) { }


  // =========================================
  // ON INIT
  // =========================================

  ngOnInit(): void {

    this.inicializarCaso();
    this.cargarRolInspectorias();

  }


  // =========================================
  // ON CHANGES
  // =========================================

  ngOnChanges(
    changes: SimpleChanges
  ): void {

    if (
      changes['denuncia'] &&
      !changes['denuncia'].firstChange
    ) {

      this.inicializarCaso();

    }

  }


  // =========================================
  // ON DESTROY
  // =========================================

  ngOnDestroy(): void {

    this.liberarPdf();
    this.cancelarCaso$.next();
    this.actuacion = null; this.guardandoGestion = false;
    this.cancelarCaso$.complete();
    this.destruir$.next();
    this.destruir$.complete();

  }


  // =========================================
  // INICIALIZAR CASO
  // =========================================

  inicializarCaso(): void {
    this.cancelarCaso$.next();
    this.actuacion = null; this.guardandoGestion = false;

    if (
      !this.denuncia ||
      !this.denuncia.idExpediente
    ) {

      return;

    }


    this.tabActivo =
      'registrado';


    this.detalle =
      null;


    this.archivos =
      [];


    this.archivoSeleccionado =
      null;


    this.liberarPdf();


    this.errorDetalle =
      '';


    this.errorArchivos =
      '';


    this.cargarDetalle();

    this.cargarArchivos();

    this.cargarMovimientos();
    this.gestion = null;
    this.trazabilidadAbierta = false;
    this.revisionInicialAbierta = false;
    this.respuestasAbiertas = false;
    this.editandoPlazo = false;
    this.pendiente = null;
    this.errorGestion = '';
    this.mensajeGestion = '';
    this.cargarGestion();

    this.idInspectoriaSeleccionada = null;
    this.jerarquiaInspectoria = null;
    this.solicitudJerarquia++;

  }


  // =========================================
  // CARGAR DETALLE DE INTEGRIDAD
  // =========================================

  cargarMovimientos(): void {
    const idExpediente = Number(this.denuncia?.idExpediente);
    this.movimientos = [];
    this.errorMovimientos = '';
    if (!idExpediente || idExpediente <= 0) return;
    this.cargandoMovimientos = true;
    this.expedienteService.listarMovimientos(idExpediente).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
      next: data => {
        this.movimientos = [...(data || [])].sort((a, b) => Number(a.idMovimiento) - Number(b.idMovimiento));
        this.cargandoMovimientos = false;
      },
      error: () => {
        this.errorMovimientos = 'No se pudieron consultar los movimientos.';
        this.cargandoMovimientos = false;
      }
    });
  }

  cargarDetalle(): void {

    const idExpediente =
      Number(
        this.denuncia?.idExpediente
      );


    if (
      !idExpediente ||
      idExpediente <= 0
    ) {

      this.errorDetalle =
        'No se pudo identificar el expediente.';

      return;

    }


    this.cargandoDetalle =
      true;


    this.errorDetalle =
      '';


    this.integridadService
      .obtenerDetalle(
        idExpediente
      )
      .pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({

        next: (
          response: any
        ) => {

          this.detalle =
            response;


          this.cargandoDetalle =
            false;

        },


        error: (
          error: any
        ) => {

          console.error(
            'Error al cargar detalle Integridad:',
            error
          );


          this.cargandoDetalle =
            false;


          this.errorDetalle =
            error?.error?.message ||
            error?.error ||
            'No se pudo cargar la información del caso.';

        }

      });

  }


  // =========================================
  // CAMBIAR TAB
  // =========================================

  cambiarTab(
    tab: string
  ): void {

    this.tabActivo =
      tab;

  }


  // =========================================
  // CARGAR PDFs
  // =========================================

  cargarArchivos(): void {

    const idExpediente =
      Number(
        this.denuncia?.idExpediente
      );


    if (
      !idExpediente ||
      idExpediente <= 0
    ) {

      return;

    }


    this.cargandoArchivos =
      true;


    this.errorArchivos =
      '';


    this.expedienteService
      .listarArchivosExpediente(
        idExpediente
      )
      .pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({

        next: (
          response: any
        ) => {

          this.cargandoArchivos =
            false;


          this.archivos =
            Array.isArray(response)
              ? response
              : [];


          if (
            this.archivos.length > 0
          ) {

            this.seleccionarArchivo(
              this.archivos[0]
            );

          }

        },


        error: (
          error: any
        ) => {

          console.error(
            'Error al cargar archivos:',
            error
          );


          this.cargandoArchivos =
            false;


          this.errorArchivos =
            'No se pudieron cargar los documentos adjuntos.';

        }

      });

  }


  // =========================================
  // SELECCIONAR PDF
  // =========================================

  seleccionarArchivo(
    archivo: any
  ): void {

    if (
      !archivo ||
      !archivo.idArchivo
    ) {

      return;

    }


    this.archivoSeleccionado =
      archivo;


    this.liberarPdf();


    this.expedienteService
      .verArchivo(
        archivo.idArchivo
      )
      .pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({

        next: (
          blob: Blob
        ) => {

          const objectUrl =
            URL.createObjectURL(
              blob
            );


          this.objectUrlActual =
            objectUrl;


          this.pdfUrl =
            this.sanitizer
              .bypassSecurityTrustResourceUrl(
                objectUrl
              );

        },


        error: (
          error: any
        ) => {

          console.error(
            'Error al visualizar PDF:',
            error
          );


          Swal.fire({

            icon:
              'error',

            title:
              'Error',

            text:
              'No se pudo visualizar el documento PDF.'

          });

        }

      });

  }


  // =========================================
  // LIBERAR URL DEL PDF
  // =========================================

  liberarPdf(): void {

    if (
      this.objectUrlActual
    ) {

      URL.revokeObjectURL(
        this.objectUrlActual
      );


      this.objectUrlActual =
        null;

    }


    this.pdfUrl =
      null;

  }


  // =========================================
  // MOTIVO COMPLETO
  // =========================================

  obtenerMotivoCompleto(
    motivo: string
  ): string {

    const motivos: any = {

      APROPIACION:
        'Apropiación o uso indebido de recursos, bienes o información del Estado.',

      FAVORECIMIENTO:
        'Favorecimiento indebido.',

      VENTAJAS:
        'Acceso a ventajas indebidas.',

      INFLUENCIAS:
        'Invocación de influencias en el Estado.',

      CONFLICTO:
        'Mantener intereses en conflicto.',

      OBSTRUCCION:
        'Obstrucción al acceso a la información pública.',

      AUTORIDAD:
        'Abuso de autoridad.',

      OTROS:
        'Otros.'

    };


    return (
      motivos[motivo] ||
      motivo ||
      '-'
    );

  }


  // =========================================
  // MOSTRAR VALOR
  // =========================================

  mostrarValor(
    valor: any
  ): string {

    if (
      valor === null ||
      valor === undefined ||
      String(valor).trim() === ''
    ) {

      return '-';

    }


    return String(
      valor
    );

  }


  // =========================================
  // ENVIAR A INSPECTORÍA NIVEL 3
  //
  // TODAVÍA NO TOCAMOS ESTA PARTE
  // =========================================

  enviarANivel3(): void {
    if (!this.puedeEnviar || (this.pendiente && this.pendiente.tipo !== 'enviar')) return;
    const body = this.pendiente?.body || {
      idAsignacion: this.gestion.asignacion.idAsignacion,
      motivo: this.motivoEnvio,
      idOperacion: crypto.randomUUID()
    };
    this.pendiente = { tipo: 'enviar', body };
    this.ejecutarGestion('enviar', body);
  }


  // =========================================
  // SALIR
  // =========================================

  salir(): void {

    this.liberarPdf();

    this.cerrar.emit();

  }

  private cargarRolInspectorias(): void {
    // Solo controla la presentación. El catálogo exige autenticación en el backend.
    const username = 'presentador.ficticio';
    this.usersService.getByUsername(username).pipe(takeUntil(this.destruir$)).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
      next: usuario => {
        this.esIntegridadNivel2 = Number((usuario as any)?.roleActiveIdRole) === 2;
        this.usersService.getNucleos().pipe(takeUntil(this.destruir$)).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
          next: data => this.nucleosInspectorias = data || [],
          error: () => this.errorInspectorias = 'No se pudo consultar el catálogo de núcleos.'
        });
        if (this.esIntegridadNivel2) this.cargarInspectorias();
      },
      error: () => { this.esIntegridadNivel2 = false; }
    });
  }

  cargarInspectorias(): void {
    this.idInspectoriaSeleccionada = null;
    this.jerarquiaInspectoria = null;
    this.solicitudJerarquia++;
    this.cargandoJerarquia = false;
    this.cargandoInspectorias = true;
    this.errorInspectorias = '';
    this.inspectorias = [];
    const solicitud = ++this.solicitudInspectorias;
    this.inspectoriasService.listar(this.filtroNivelInspectoria, this.filtroNucleoInspectoria)
      .pipe(takeUntil(this.destruir$)).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
        next: data => {
          if (solicitud !== this.solicitudInspectorias) return;
          this.inspectorias = (data || []).filter(i => i.nivel === 3 || i.nivel === 4);
          this.cargandoInspectorias = false;
        },
        error: () => {
          if (solicitud !== this.solicitudInspectorias) return;
          this.cargandoInspectorias = false;
          this.errorInspectorias = 'No se pudo consultar el catálogo de inspectorías.';
        }
      });
  }

  seleccionarInspectoria(): void {
    this.jerarquiaInspectoria = null;
    this.errorInspectorias = '';
    this.cargandoJerarquia = false;
    const solicitud = ++this.solicitudJerarquia;
    const id = this.idInspectoriaSeleccionada;
    if (!id) return;
    this.cargandoJerarquia = true;
    this.inspectoriasService.detalle(id).pipe(takeUntil(this.destruir$)).pipe(takeUntil(this.cancelarCaso$), takeUntil(this.destruir$)).subscribe({
      next: data => {
        if (solicitud !== this.solicitudJerarquia) return;
        this.jerarquiaInspectoria = data;
        this.cargandoJerarquia = false;
      },
      error: () => {
        if (solicitud !== this.solicitudJerarquia) return;
        this.cargandoJerarquia = false;
        this.errorInspectorias = 'No se pudo comprobar la jerarquía seleccionada.';
      }
    });
  }



}
