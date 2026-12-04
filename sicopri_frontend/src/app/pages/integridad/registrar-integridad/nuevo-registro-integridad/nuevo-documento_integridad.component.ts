import { CommonModule } from '@angular/common';

import {
  Component,
  EventEmitter,
  Output,
  OnInit,
  OnDestroy
} from '@angular/core';

import { forkJoin, Subject, takeUntil } from 'rxjs';
import { InspectoriasService, Inspectoria } from '../../../../services/inspectorias.service';
import { UsersService, Nucleo } from '../../../../services/users.service';
import { FormsModule } from '@angular/forms';
import { UbicacionIntegridad, UbicacionIntegridadComponent } from '../../ubicacion-integridad/ubicacion_integridad.component';

import {
  IntegridadService
} from '../../../../services/expediente_integridad.service';


@Component({
  selector: 'app-nuevo-registro-integridad',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    UbicacionIntegridadComponent
  ],

  templateUrl:
    './nuevo-documento_integridad.component.html',

  styleUrl:
    './nuevo-documento_integridad.component.css'
})
export class NuevoRegistroIntegridadComponent implements OnInit, OnDestroy {
  idInspectoria: number | null = null;
  inspectorias: Inspectoria[] = [];
  nucleos: Nucleo[] = [];
  cargandoInspectorias = true;
  errorInspectorias = '';
  guarnicion: string | null = null;
  cargandoGuarnicion = false;
  mensajeGuarnicion = '';
  private unidadVerificada = false;
  private solicitudGuarnicion = 0;
  private destruir$ = new Subject<void>();

  ngOnInit(): void {
    // El endpoint existente valida actividad y jerarquía de INSPECTORIA.
    forkJoin({ inspectorias: this.inspectoriasService.listar(), nucleos: this.usersService.getNucleos() })
      .pipe(takeUntil(this.destruir$)).subscribe({
        next: ({ inspectorias, nucleos }) => {
          this.inspectorias = inspectorias.filter(i => i.activo === 'S' && (i.nivel === 3 || i.nivel === 4));
          this.nucleos = nucleos;
          this.cargandoInspectorias = false;
          this.seleccionarIg();
        },
        error: () => {
          this.cargandoInspectorias = false;
          this.errorInspectorias = 'No se pudo cargar el catálogo de inspectorías. Cierre y vuelva a abrir el formulario para reintentar.';
        }
      });
  }

  get nucleoIg(): string {
    const nucleo = this.nucleos.find(n => n.idNucleo === this.ubicacion.idNucleo);
    if (!nucleo) return '';
    if (!this.ubicacion.idUnidad) return nucleo.nombre;
    const guarnicion = this.cargandoGuarnicion ? 'Consultando guarnición…'
      : this.guarnicion || 'Guarnición no disponible';
    return `${nucleo.nombre} — ${guarnicion}`;
  }

  get inspectoriasFiltradas(): Inspectoria[] {
    if (!this.nucleos.some(n => n.idNucleo === this.ubicacion.idNucleo)) return [];
    // GUARNICION no tiene relación de competencia con INSPECTORIA en el catálogo.
    // Solo se filtra por IDNUCLEO; IDBRIGADA no acredita competencia por guarnición.
    return this.inspectorias.filter(i => i.idNucleo === this.ubicacion.idNucleo);
  }

  private get inspectoriaSeleccionada(): Inspectoria | undefined {
    return this.inspectoriasFiltradas.find(i => i.idInspectoria === this.idInspectoria);
  }

  get nivelInspectoria(): number | null {
    return this.inspectoriaSeleccionada?.nivel ?? null;
  }

  get asignacionInvalida(): boolean {
    return this.cargandoInspectorias || this.cargandoGuarnicion || !!this.errorInspectorias
      || (!!this.ubicacion.idUnidad && !this.unidadVerificada)
      || (!!(this.ubicacion.idNucleo || this.idInspectoria) && !this.inspectoriaSeleccionada);
  }

  seleccionarIg(): void {
    if (!this.inspectoriaSeleccionada) this.idInspectoria = null;
  }

  actualizarUbicacion(ubicacion: UbicacionIntegridad): void {
    // Conserva sin transformar los tres IDs emitidos por la cascada existente.
    this.ubicacion = ubicacion;
    this.seleccionarIg();
    const solicitud = ++this.solicitudGuarnicion;
    this.guarnicion = null;
    this.mensajeGuarnicion = '';
    this.unidadVerificada = false;
    this.cargandoGuarnicion = false;
    const { idNucleo, idBrigada, idUnidad } = ubicacion;
    if (!idNucleo || !idBrigada || !idUnidad) return;

    this.cargandoGuarnicion = true;
    this.usersService.getUnidades(idNucleo, idBrigada)
      .pipe(takeUntil(this.destruir$)).subscribe({
        next: unidades => {
          if (solicitud !== this.solicitudGuarnicion) return;
          this.cargandoGuarnicion = false;
          const coincidencias = unidades.filter(u => u.idUnidad === idUnidad
            && u.idNucleo === idNucleo && u.idBrigada === idBrigada);
          if (coincidencias.length !== 1) {
            this.idInspectoria = null;
            this.mensajeGuarnicion = 'Guarnición no disponible: no se pudo verificar la unidad en el núcleo y gran unidad seleccionados. Vuelva a seleccionar una unidad válida.';
            return;
          }
          this.unidadVerificada = true;
          this.guarnicion = coincidencias[0].guarnicion?.trim() || null;
          if (!this.guarnicion) this.mensajeGuarnicion = 'Guarnición no disponible: la unidad seleccionada no tiene una guarnición registrada en el catálogo. Las IG se filtran únicamente por núcleo.';
        },
        error: () => {
          if (solicitud !== this.solicitudGuarnicion) return;
          this.cargandoGuarnicion = false;
          this.idInspectoria = null;
          this.mensajeGuarnicion = 'Guarnición no disponible: no se pudo consultar el catálogo de unidades. Vuelva a seleccionar la unidad para reintentar.';
        }
      });
  }

  ngOnDestroy(): void { this.destruir$.next(); this.destruir$.complete(); }


  ubicacion: UbicacionIntegridad = { idNucleo: null, idBrigada: null, idUnidad: null };


  // =========================================
  // AVISAR AL COMPONENTE PADRE
  // =========================================

  @Output()
  guardado =
    new EventEmitter<any>();


  // =========================================
  // DATOS PRINCIPALES
  // =========================================

  tipoDocumento: string | null = null;

  dni: string = '00000000';

  codigo: string = 'DOC-INT-' + Date.now();

  correo: string = 'persona@example.invalid';

  telefono: string = '000000000';

  fechaActoCorrupcion: string = '';


  // =========================================
  // DENUNCIA
  // =========================================

  motivoDenuncia: string | null = null;

  medidaProteccion: string | null = null;


  // =========================================
  // DENUNCIANTE
  // =========================================

  identificacion: string | null = null;

  sexo: string | null = null;

  detalle: string = '';

  detalleOtros: string = '';


  // =========================================
  // PDFs
  // =========================================

  archivos: File[] = [];

  maxArchivos: number = 5;

  maxTamanoPdf: number =
    10 * 1024 * 1024;


  // =========================================
  // CONTROL GUARDADO
  // =========================================

  guardando: boolean = false;


  // =========================================
  // CONSTRUCTOR
  // =========================================

  constructor(

    private integridadService:
      IntegridadService,
    private inspectoriasService: InspectoriasService,
    private usersService: UsersService

  ) { }


  // =========================================
  // SELECCIONAR PDFs
  // =========================================

  seleccionarArchivos(
    event: Event
  ): void {

    const input =
      event.target as HTMLInputElement;


    if (
      !input.files ||
      input.files.length === 0
    ) {

      return;

    }


    const seleccionados =
      Array.from(
        input.files
      );


    const pdfValidos =
      seleccionados.filter(
        (archivo: File) => {


          const esPdf =
            archivo.type ===
              'application/pdf'
            ||
            archivo.name
              .toLowerCase()
              .endsWith('.pdf');


          if (!esPdf) {

            alert(
              `El archivo "${archivo.name}" no es PDF.`
            );

            return false;

          }


          if (
            archivo.size >
            this.maxTamanoPdf
          ) {

            alert(
              `El archivo "${archivo.name}" supera los 10 MB.`
            );

            return false;

          }


          return true;

        }
      );


    const nuevos =
      pdfValidos.filter(
        (archivo: File) =>

          !this.archivos.some(
            (existente: File) =>

              existente.name ===
              archivo.name

              &&

              existente.size ===
              archivo.size
          )

      );


    if (
      this.archivos.length +
      nuevos.length >
      this.maxArchivos
    ) {

      alert(
        `Solo se permiten máximo ${this.maxArchivos} archivos PDF.`
      );

      input.value = '';

      return;

    }


    this.archivos = [
      ...this.archivos,
      ...nuevos
    ];


    input.value = '';

  }


  // =========================================
  // ELIMINAR PDF
  // =========================================

  eliminarArchivo(
    index: number
  ): void {

    this.archivos.splice(
      index,
      1
    );


    this.archivos = [
      ...this.archivos
    ];

  }


  // =========================================
  // TAMAÑO PDF
  // =========================================

  obtenerTamanoArchivo(
    bytes: number
  ): string {


    if (
      bytes < 1024
    ) {

      return `${bytes} B`;

    }


    if (
      bytes <
      1024 * 1024
    ) {

      return (
        bytes / 1024
      ).toFixed(1) + ' KB';

    }


    return (
      bytes /
      (1024 * 1024)
    ).toFixed(1) + ' MB';

  }


  // =========================================
  // GUARDAR
  // =========================================

  guardar(): void {
    if (this.guardando) return;
    if (this.asignacionInvalida) {
      alert('Seleccione una IG válida para el núcleo actual y espere a que termine la consulta de la unidad.');
      return;
    }
    if(this.identificacion === 'ANONIMA'){this.dni='';this.sexo=null;}
    if(this.correo && !this.correo.toLowerCase().endsWith('@example.invalid')){alert('Use una dirección de presentación con dominio @example.invalid.');return;}


    if (!this.fechaActoCorrupcion) {

      alert(
        'Debe ingresar la fecha del acto de corrupción.'
      );

      return;

    }


    if (!this.motivoDenuncia) {

      alert(
        'Debe seleccionar el motivo de la denuncia.'
      );

      return;

    }


    if (this.guardando) {

      return;

    }


    // =======================================
    // EXPEDIENTE GENERAL
    //
    // Ubicación del personal independiente de la inspectoría tramitadora.
    // =======================================

    const expediente = {

      ...this.ubicacion,

      categoria:
        'INTEGRIDAD',

      nroDocumento:
        this.codigo.trim() || null,

      descripcion:
        this.detalle || null

    };


    // =======================================
    // DATOS PROPIOS DE INTEGRIDAD
    // =======================================

    const datosIntegridad = {

      tipoDocumento:
        this.tipoDocumento,

      dni:
        this.dni,

      correo:
        this.correo,

      telefono:
        this.telefono,

      fechaActoCorrupcion:
        this.fechaActoCorrupcion,

      motivoDenuncia:
        this.motivoDenuncia,

      medidaProteccion:
        this.medidaProteccion,

      identificacion:
        this.identificacion,

      sexo:
        this.sexo,

      detalle:
        this.detalle,

      detalleOtros:
        this.detalleOtros

    };


    const idInspectoria = this.idInspectoria;
    this.guardando = true;


    this.integridadService
      .guardarDenuncia(

        expediente,

        datosIntegridad,

        this.archivos

      )
      .subscribe({


        next: (
          respuesta
        ) => {


          if (!idInspectoria) {
            this.finalizarRegistro(respuesta);
            return;
          }
          // Reutiliza la asignación existente: registrar y asignar nunca deriva el expediente.
          this.integridadService.asignar(respuesta.idExpediente, {
            idInspectoriaResponsable: idInspectoria,
            idAsignacionAnterior: null,
            motivo: 'Asignación inicial seleccionada en el registro de Integridad.',
            idOperacion: crypto.randomUUID()
          }).subscribe({
            next: () => this.finalizarRegistro(respuesta),
            // El expediente ya existe: no se ofrece registrar otra vez ni se oculta un fallo parcial.
            error: () => this.finalizarRegistro({
              ...respuesta,
              advertenciaAsignacion: 'El documento quedó registrado, pero no se pudo confirmar la asignación de IG. Consulte Seguimiento antes de volver a asignarla.'
            })
          });

        },


        error: (
          error
        ) => {


          this.guardando =
            false;


          console.error(
            'ERROR AL GUARDAR DENUNCIA DE INTEGRIDAD:',
            error
          );


          let mensaje =
            'No se pudo registrar la denuncia.';


          if (
            error?.error?.message
          ) {

            mensaje =
              error.error.message;

          }

          else if (
            typeof error?.error ===
            'string'
          ) {

            mensaje =
              error.error;

          }


          alert(
            mensaje
          );

        }

      });

  }


  // =========================================
  // LIMPIAR FORMULARIO
  // =========================================

  private finalizarRegistro(respuesta: any): void {
    this.guardando = false;
    this.limpiarFormulario();
    this.guardado.emit(respuesta);
  }

  limpiarFormulario(): void {
    if (this.guardando) return;
    this.idInspectoria = null;
    this.actualizarUbicacion({ idNucleo: null, idBrigada: null, idUnidad: null });

    this.tipoDocumento =
      null;

    this.dni =
      '';

    this.codigo =
      '';

    this.correo =
      '';

    this.telefono =
      '';

    this.fechaActoCorrupcion =
      '';

    this.motivoDenuncia =
      null;

    this.medidaProteccion =
      null;

    this.identificacion =
      null;

    this.sexo =
      null;

    this.detalle =
      '';

    this.detalleOtros =
      '';

    this.archivos =
      [];

  }

}
