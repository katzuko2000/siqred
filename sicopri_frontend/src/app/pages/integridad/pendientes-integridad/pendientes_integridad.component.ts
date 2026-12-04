import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Subject, forkJoin, map, of, switchMap, takeUntil } from 'rxjs';
import { RouterLink } from '@angular/router';
import { InspectoriasService } from '../../../services/inspectorias.service';
import { FormsModule } from '@angular/forms';
import { MenuService } from '../../../services/menu.service';
import { ExpedienteService } from '../../../services/expediente.service';
import { IntegridadService } from '../../../services/expediente_integridad.service';
import { ContextoIntegridadService } from '../contexto-integridad/contexto_integridad.service';
import { bandejasPendientes, unirPendientes } from './bandejas-pendientes_integridad.model';
import { VerCasoIntegridadComponent } from '../registrar-integridad/ver-caso-integridad/ver-caso_integridad.component';

@Component({
  selector: 'app-pendientes-integridad', standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VerCasoIntegridadComponent],
  templateUrl: './pendientes_integridad.component.html',
  styleUrl: './pendientes_integridad.component.css'
})
export class PendientesIntegridadComponent implements OnInit, OnDestroy {
  search = '';
  documentos: any[] = [];
  documentosOriginales: any[] = [];
  contexto: any = null;
  idInspectoria: number | null = null;
  filtroInspectoria: number | null = null;
  inspectoriasAutorizadas: { idInspectoria: number; nombre: string }[] = [];
  abriendoCaso = false;
  private cambioPropio = false;
  nombreInspectoria = '';
  consultandoNombreInspectoria = false;
  caso: any = null;
  error = '';
  cargando = false;
  vista = 'pendientes';
  private cancelarLecturas = new Subject<void>();
  private destruir = new Subject<void>();
  private solicitudBandeja = 0;
  esListado = false;
  menuAccionesAbierto: number | null = null;
  tiposDocumento: any[] = [];
  @HostListener('window:siqred-demo-context-changing')
  limpiarContexto(): void {
    if (this.cambioPropio) return;
    this.cerrarMenuAcciones();
    ++this.solicitudBandeja;
    this.cancelarLecturas.next(); this.caso = null; this.documentos = []; this.documentosOriginales = [];
    this.search = ''; this.error = ''; this.cargando = false; this.contexto = null; this.idInspectoria = null;
    this.nombreInspectoria = ''; this.consultandoNombreInspectoria = false;
    this.filtroInspectoria = null; this.inspectoriasAutorizadas = []; this.abriendoCaso = false;
  }
  ngOnDestroy(): void { this.cancelarLecturas.next(); this.cancelarLecturas.complete(); this.destruir.next(); this.destruir.complete(); }
  constructor(private integridad: IntegridadService, private sesion: ContextoIntegridadService, private menus: MenuService, private catalogos: ExpedienteService, private inspectorias: InspectoriasService) {}
  ngOnInit(): void {
    // Etiquetas del catálogo, igual que QRD; no cambia los datos del expediente.
    this.catalogos.getTiposDocumento().pipe(takeUntil(this.destruir)).subscribe({
      next: tipos => this.tiposDocumento = tipos || [],
      error: () => this.tiposDocumento = []
    });
    // N2/N3/N4 reutilizan esta ruta. El menú se publica después de confirmar el nuevo rol.
    this.menus.getMenuChange().pipe(takeUntil(this.destruir)).subscribe(() => this.cargarContexto());
    this.cargarContexto();
  }
  get consultaTodas(): boolean { return false; }
  get requiereInspectoria(): boolean {
    return !this.consultaTodas && [4, 6].includes(this.contexto?.rol) && !this.idInspectoria;
  }
  get puedeConsultarBandeja(): boolean {
    return this.consultaTodas || this.contexto?.rol === 2 || ([4, 6].includes(this.contexto?.rol)
      && !!this.idInspectoria && this.idInspectoria === this.contexto.idInspectoria);
  }
  cargarContexto(): void {
    this.limpiarContexto();
    this.cargando = true;
    this.esListado = location.hash.includes('/integridad/listado');
    this.vista = this.esListado ? 'listado' : 'pendientes';
    this.sesion.obtener().pipe(takeUntil(this.destruir), takeUntil(this.cancelarLecturas)).subscribe({
      next: context => {
        this.contexto = context;
        this.inspectoriasAutorizadas = context.inspectoriasAutorizadas || [];
        this.idInspectoria = context.idInspectoria || null;
        if (this.requiereInspectoria) {
          // El listado permite establecer la competencia aunque no queden pendientes.
          this.cargando = false;
          this.sesion.preferida(context.rol).pipe(takeUntil(this.destruir), takeUntil(this.cancelarLecturas)).subscribe(id => {
            if (id && this.inspectoriasAutorizadas.some(i => i.idInspectoria === id)) this.seleccionarInspectoriaListado(id);
          });
        } else if (this.puedeConsultarBandeja) { this.cargarNombreInspectoria(); this.cargarDocumentos(); }
        else { this.cargando = false; this.error = 'La vista activa no tiene competencia de Integridad.'; }
      },
      error: err => { this.cargando = false; this.error = err.error?.message || err.message || 'No se pudo confirmar la competencia de la sesión.'; }
    });
  }
  // El nombre solo identifica la bandeja. Su competencia procede del contexto validado por el servidor.
  private cargarNombreInspectoria(): void {
    const id = this.idInspectoria;
    const rol = this.contexto?.rol;
    if (!id || ![4, 6].includes(rol)) return;
    this.consultandoNombreInspectoria = true;
    this.inspectorias.detalle(id).pipe(takeUntil(this.destruir), takeUntil(this.cancelarLecturas)).subscribe({
      next: detalle => {
        if (id !== this.idInspectoria || rol !== this.contexto?.rol) return;
        const i = detalle?.inspectoria;
        this.nombreInspectoria = i?.idInspectoria === id && i.nivel === (rol === 6 ? 4 : 3) ? i.nombre : '';
        this.consultandoNombreInspectoria = false;
      },
      error: () => {
        if (id !== this.idInspectoria || rol !== this.contexto?.rol) return;
        this.nombreInspectoria = ''; this.consultandoNombreInspectoria = false;
      }
    });
  }
  cargarDocumentos(): void {
    this.cerrarMenuAcciones();
    if (!this.puedeConsultarBandeja) {
      this.limpiarContexto();
      return;
    }
    this.cargando = true;
    this.error = '';
    const solicitud = ++this.solicitudBandeja;
    const bandejas = bandejasPendientes(this.contexto.rol);
    const consulta = this.esListado ? this.integridad.bandeja(this.vista)
      : forkJoin(bandejas.map(b => this.integridad.bandeja(b.vista, this.consultaTodas))).pipe(map(grupos => unirPendientes(bandejas, grupos)));
    // La situación de investigación procede del contrato autorizado de gestión.
    // Solo se consulta para expedientes recibidos que todavía pueden investigarse.
    const conInvestigacion = consulta.pipe(switchMap(rows => this.esListado && rows.length
      ? forkJoin(rows.map(g => g.expediente?.idEstado === 2 && ['ENVIO_N3', 'ENVIO_N4'].includes(g.asignacion?.tipoCambio)
        ? this.integridad.gestion(g.expediente.idExpediente).pipe(map(info => ({ ...g, investigacionIniciada: info.investigacionIniciada === true })))
        : of(g))) : of(rows)));
    conInvestigacion.pipe(takeUntil(this.destruir), takeUntil(this.cancelarLecturas)).subscribe({
      next: rows => {
        if (solicitud !== this.solicitudBandeja) return;
        this.documentosOriginales = (rows || []).map(g => ({ ...g.expediente, investigacionIniciada: g.investigacionIniciada === true, tramitePendiente: g.tramitePendiente,
          respuestaRecibida: g.expediente?.idEstado === 2 && (
            (g.expediente.nivelActual === 2 && ['RESPUESTA_N3_N2', 'REMISION_N3_N2'].includes(g.asignacion?.tipoCambio)) ||
            (g.expediente.nivelActual === 3 && g.asignacion?.tipoCambio === 'RESPUESTA_N4_N3')),
          idInspectoriaConsulta: g.idInspectoriaConsulta, inspectoriaConsulta: g.inspectoriaConsulta,
          documento: g.denuncia?.tipoDocumento || g.expediente?.otroTipoDocumento || '—',
          origenVisual: ({ ENVIO_N3: 'NIVEL 2', ENVIO_N4: 'NIVEL 3', RESPUESTA_N4_N3: 'NIVEL 4', DEVOLUCION_N2_N3: 'NIVEL 2' } as Record<string, string>)[g.asignacion?.tipoCambio] || '—',
          fechaActoCorrupcion: g.denuncia?.fechaActoCorrupcion, motivoDenuncia: g.denuncia?.motivoDenuncia,
          detalle: g.denuncia?.detalle, detalleOtros: g.denuncia?.detalleOtros,
          responsable: g.responsable?.nombre, receptora: g.receptora?.nombre, plazo: g.plazo, faseRespuesta: g.investigacionIniciada ? 'Investigación iniciada en Nivel ' + g.expediente.nivelActual : g.faseRespuesta,
          autoraRespuesta: g.autoraRespuesta?.nombre, remitenteRespuesta: g.respuestaRemitida ? g.remitenteRespuesta?.nombre : null }));
        this.buscarDocumentos();
        this.cargando = false;
      },
      error: err => {
        if (solicitud !== this.solicitudBandeja) return;
        this.cargando = false; this.documentos = []; this.documentosOriginales = []; this.error = err.error?.message || 'No se pudo consultar la bandeja.';
      }
    });
  }
  buscarDocumentos(): void {
    this.cerrarMenuAcciones();
    const value = this.search.trim().toLowerCase();
    this.documentos = this.documentosOriginales.filter(d => (!this.consultaTodas || !this.filtroInspectoria || d.idInspectoriaConsulta === this.filtroInspectoria) && (!value || [d.cinv, d.nroDocumento, d.detalle, d.tramitePendiente, this.obtenerTipoDocumento(d), d.asunto, d.motivoDenuncia, d.receptora, d.inspectoriaConsulta, d.faseRespuesta].some(x => String(x || '').toLowerCase().includes(value))));
  }
  obtenerTipoDocumento(documento: any): string {
    const tipo = this.tiposDocumento.find(t => Number(t.idTipoDocumento) === Number(documento.idTipoDocumento));
    const nombre = String(tipo?.nombre || '').trim();
    if (nombre.toUpperCase() === 'OTROS' && documento.otroTipoDocumento) return documento.otroTipoDocumento;
    const declarado = String(documento.documento || '').trim();
    return declarado && declarado !== '—' ? declarado : nombre || '—';
  }
  alternarMenuAcciones(id: number, event: MouseEvent): void {
    event.stopPropagation();
    this.menuAccionesAbierto = this.menuAccionesAbierto === id ? null : id;
  }
  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  cerrarMenuAcciones(): void { this.menuAccionesAbierto = null; }
  seleccionarInspectoriaListado(id: number): void {
    if (!this.esListado || this.abriendoCaso || !this.inspectoriasAutorizadas.some(i => i.idInspectoria === id)) return;
    const rol = this.contexto.rol;
    ++this.solicitudBandeja; this.cancelarLecturas.next(); this.cerrarMenuAcciones();
    this.caso = null; this.documentos = []; this.documentosOriginales = [];
    this.error = ''; this.search = ''; this.cargando = true; this.abriendoCaso = true;
    this.cambioPropio = true;
    try {
      this.sesion.seleccionar(id, rol).pipe(takeUntil(this.destruir), takeUntil(this.cancelarLecturas)).subscribe({
        next: ctx => {
          this.contexto = { ...this.contexto, ...ctx }; this.idInspectoria = ctx.idInspectoria;
          this.nombreInspectoria = this.inspectoriasAutorizadas.find(i => i.idInspectoria === ctx.idInspectoria)?.nombre || '';
          this.abriendoCaso = false; this.cargarDocumentos();
        },
        error: err => { this.idInspectoria = null; this.nombreInspectoria = ''; this.abriendoCaso = false; this.cargando = false; this.error = err.error?.message || err.message || 'No se pudo confirmar la inspectoría.'; }
      });
    } finally { this.cambioPropio = false; }
  }
  filtrarInspectoria(): void { this.caso = null; this.buscarDocumentos(); }
  abrirCaso(documento: any): void {
    this.cerrarMenuAcciones();
    if (this.abriendoCaso || this.cargando) return;
    if (!this.consultaTodas) { this.caso = documento; return; }
    const id = documento.idInspectoriaConsulta;
    if (!this.inspectoriasAutorizadas.some(i => i.idInspectoria === id)) {
      this.error = 'No se pudo determinar la inspectoría competente. Recargue Pendientes.'; return;
    }
    this.caso = null; this.abriendoCaso = true; this.error = '';
    // El interceptor avisa de forma síncrona de este PUT. Cualquier cambio posterior
    // de identidad/rol sí cancela la apertura y vacía los datos de la pantalla.
    this.cambioPropio = true;
    try {
      this.sesion.seleccionar(id, this.contexto.rol).pipe(takeUntil(this.destruir), takeUntil(this.cancelarLecturas)).subscribe({
        next: ctx => {
          this.contexto = { ...this.contexto, ...ctx }; this.idInspectoria = ctx.idInspectoria;
          this.nombreInspectoria = documento.inspectoriaConsulta;
          this.abriendoCaso = false; this.caso = documento;
        },
        error: err => { this.abriendoCaso = false; this.caso = null; this.error = err.error?.message || err.message || 'No se pudo confirmar la competencia del expediente.'; }
      });
    } finally { this.cambioPropio = false; }
  }
  limpiarBusqueda(): void { this.search = ''; this.buscarDocumentos(); }
}
