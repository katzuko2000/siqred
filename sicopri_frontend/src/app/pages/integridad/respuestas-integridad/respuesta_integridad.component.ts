import { prepararAvisoEnvioIntegridad } from '../confirmacion-envio_integridad';
import { Component, Input, Output, EventEmitter, OnChanges, OnDestroy, HostListener, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { IntegridadService } from '../../../services/expediente_integridad.service';

@Component({
  selector: 'app-respuestas-integridad', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './respuesta_integridad.component.html',
  styleUrl: './respuesta_integridad.component.css'
})
export class RespuestasIntegridadComponent implements OnChanges, OnDestroy {
  @Input() gestion: any;
  @Output() actualizado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();
  pestanaActiva = 1;
  documentos: any[] = [];
  corrigiendo = false;
  documentoCorreccion: any = null;
  detalle: any = null;
  cargandoDocumentos = false;
  observacionSeleccionada: number | null = null;
  historialAbierto: number | null = null;
  reparos: any[] = [];
  private consultaActual = 0;
  get requiereCorreccion(): boolean { return this.corrigiendo; }
  get informes(): any[] {
    return (this.detalle?.documentos || []).map((f: any) => ({ ...f.actual, versiones: f.versiones,
      respuestaConsulta: this.detalle.idRespuesta, versionIndividual: true,
      nivelOrigen: this.vigente?.nivelOrigen, nivelDestino: this.vigente?.nivelDestino,
      estadoDocumento: this.vigente?.estadoDocumento }));
  }
  get observacionesDocumentales(): any[] { return this.detalle?.observaciones || []; }
  get faltantesPendientes(): any[] {
    return this.observacionesDocumentales.filter(o => o.cicloActual && o.observacion.numeroDocumento == null && !o.subsanacionPresentada);
  }
  get subsanacionesPendientes(): boolean {
    return this.observacionesDocumentales.some(o => o.cicloActual && !o.subsanacionPresentada);
  }
  get reparosValidos(): boolean {
    return this.reparos.length > 0 && this.reparos.every(r => r.motivo.trim() && r.correccion.trim() &&
      new TextEncoder().encode(r.motivo.trim()).length <= 1000 && new TextEncoder().encode(r.correccion.trim()).length <= 2000);
  }
  observacionesDe(numero: number): any[] {
    return this.observacionesDocumentales.filter(o => o.observacion.numeroDocumento === numero);
  }
  observacionPendienteDe(numero: number): any {
    return this.observacionesDe(numero).find(o => o.cicloActual && !o.subsanacionPresentada);
  }
  puedeCorregirDocumento(d: any): boolean {
    return this.editable && !!d && (!this.gestion?.subsanacionPendiente || !!this.observacionPendienteDe(d.numeroDocumento));
  }
  estadoDe(d: any): string {
    const actuales = this.observacionesDe(d.numeroDocumento).filter(o => o.cicloActual);
    return actuales.length ? (actuales.some(o => !o.subsanacionPresentada) ? 'OBSERVADO' : 'SUBSANACIÓN GUARDADA') : d.estadoDocumento;
  }
  nuevoInforme(observacion: any = null): void {
    if (!this.editable || this.ocupado || this.pendiente || this.cargandoDocumentos) return;
    this.limpiarBorradorGuardado(); this.observacionSeleccionada = observacion?.observacion.idObservacion || null;
    this.pestanaActiva = 1; this.mensaje = ''; this.error = '';
  }
  corregirInforme(d: any): void {
    if (!this.puedeCorregirDocumento(d) || this.ocupado || this.pendiente || this.cargandoDocumentos) return;
    this.nuevoInforme(); this.corrigiendo = true; this.documentoCorreccion = d;
    this.observacionSeleccionada = this.observacionPendienteDe(d.numeroDocumento)?.observacion.idObservacion || null;
    this.nombreDocumento = d.nombreDocumento || ''; this.tipoDocumento = d.tipoDocumento || 'INFORME';
    this.fechaDocumento = d.fechaDocumento || this.fechaLocal(); this.descripcion = d.descripcion || '';
  }
  prepararObservacion(d: any = null): void {
    if (!this.gestion?.puedeObservarRespuesta || this.ocupado || this.pendiente || this.cargandoDocumentos) return;
    if (d && this.reparos.some(r => r.numeroDocumento === d.numeroDocumento)) return;
    this.reparos.push({ numeroDocumento: d?.numeroDocumento || null, versionEsperada: d?.versionDocumento || null,
      nombre: d?.nombreDocumento || 'Documento faltante', motivo: '', correccion: '' });
    this.confirmarDevolucion = false;
  }
  quitarReparo(indice: number): void {
    if (this.ocupado || this.pendiente) return;
    this.reparos.splice(indice, 1); this.confirmarDevolucion = false;
  }
  tieneDetalleObservacion(asignacion: number): boolean {
    return this.observacionesDocumentales.some(o => o.observacion.idAsignacion === asignacion);
  }
  pdfVersionDocumento(d: any, v: any): void {
    this.pdf({ ...v, versionIndividual: true, respuestaConsulta: d.respuestaConsulta }, false);
  }
  observacionEnEdicion(): any {
    return this.observacionesDocumentales.find(o => o.observacion.idObservacion === this.observacionSeleccionada);
  }

  abrirFormulario(): void {
    // Al reabrir conserva el borrador y una operación pendiente de confirmación.
    this.pestanaActiva = this.gestion?.puedeObservarRespuesta || this.gestion?.puedeTrasladarObservacion || ['enviar', 'observar'].includes(this.pendiente?.tipo || '') ? 2 : 1;
  }

  nombreDocumento = ''; tipoDocumento = ''; fechaDocumento = this.fechaLocal();
  readonly tiposDocumento = ['INFORME', 'OFICIO', 'MEMORANDO', 'CARTA', 'OTROS'];
  private fechaLocal(): string {
    const fecha = new Date();
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
  }
  get metadatosValidos(): boolean {
    return !!this.nombreDocumento.trim() && new TextEncoder().encode(this.nombreDocumento.trim()).length <= 255 &&
      this.tiposDocumento.includes(this.tipoDocumento) && /^\d{4}-\d{2}-\d{2}$/.test(this.fechaDocumento);
  }
  descripcion = ''; motivoCorreccion = ''; motivoEnvio = '';
  motivoRemision = ''; confirmarRemision = false;
  motivoObservacion = ''; descripcionCorreccion = ''; confirmarDevolucion = false;
  @ViewChild('archivoRespuesta') archivoInput?: ElementRef<HTMLInputElement>;
  archivo: File | null = null;
  ocupado = false; error = ''; mensaje = '';
  private visoresPdf = new Set<{ ventana: Window; url?: string }>();
  private destruir = new Subject<void>();
  pendiente: { tipo: string; datos: any; archivo?: File; respuesta?: number; adicional?: boolean } | null = null;
  constructor(private api: IntegridadService) {}
  get id(): number { return this.gestion.expediente.idExpediente; }
  get vigente(): any { return this.documentos.at(-1); }
  get editable(): boolean { return !!this.gestion?.puedeGuardarRespuesta; }
  private ambito = '';
  private cancelar = new Subject<void>();
  get nivelAutor(): number { return this.gestion?.nivelAutorRespuesta || 3; }
  get nivelDestino(): number { return this.gestion?.nivelDestinoRespuesta || 2; }
  ngOnChanges(): void {
    const ambito = `${this.gestion?.expediente?.idExpediente}:${this.gestion?.responsable?.idInspectoria}:${this.gestion?.asignacion?.idAsignacion}:${this.gestion?.contextoRespuesta}:${this.gestion?.puedeConsultarRespuestas}`;
    if (ambito !== this.ambito) {
      this.cancelar.next(); this.ambito = ambito;
      this.pestanaActiva = 1; this.corrigiendo = false;
      this.documentoCorreccion = null; this.detalle = null; this.observacionSeleccionada = null;
      this.reparos = []; this.historialAbierto = null; this.cargandoDocumentos = false; this.consultaActual++;
      this.nombreDocumento = ''; this.tipoDocumento = ''; this.fechaDocumento = this.fechaLocal();
      this.documentos = []; this.pendiente = null; this.archivo = null;
      this.descripcion = ''; this.motivoCorreccion = ''; this.motivoEnvio = ''; this.error = ''; this.mensaje = ''; this.ocupado = false;
      this.motivoRemision = ''; this.confirmarRemision = false;
      this.motivoObservacion = ''; this.descripcionCorreccion = ''; this.confirmarDevolucion = false;
      if (this.archivoInput) this.archivoInput.nativeElement.value = '';
      this.cerrarVisoresPdf();
    }
    this.consultar();
  }
  @HostListener('window:siqred-demo-context-changing')
  cambiarContexto(): void { this.gestion = null; this.ngOnChanges(); }
  consultar(): void {
    if (!this.gestion?.puedeConsultarRespuestas) return;
    const consulta = ++this.consultaActual; this.cargandoDocumentos = true;
    this.api.respuestas(this.id).pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({ next: docs => {
      if (consulta !== this.consultaActual) return;
      this.documentos = docs;
      if (!docs.length) { this.detalle = null; this.cargandoDocumentos = false; }
      else this.api.detalleDocumental(this.id, docs.at(-1).idRespuesta).pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({
        next: detalle => {
          if (consulta !== this.consultaActual) return;
          this.detalle = detalle; this.cargandoDocumentos = false;
          if (this.pendiente?.tipo === 'guardar' && detalle.documentos.some((f: any) => f.versiones.some((v: any) => v.idOperacion === this.pendiente?.datos.idOperacion))) {
            this.pendiente = null; this.limpiarBorradorGuardado(); this.mensaje = 'La consulta confirmó el guardado.'; this.actualizado.emit();
          }
        }, error: err => { if (consulta === this.consultaActual) { this.detalle = null; this.cargandoDocumentos = false; this.error = err.error?.message || 'No se pudo consultar el detalle documental.'; } }
      });

      if (this.pendiente?.tipo === 'enviar' && this.gestion.asignacion?.idOperacion === this.pendiente.datos.idOperacion) { this.pendiente = null; this.mensaje = 'Envío confirmado.'; }
      if (this.pendiente?.tipo === 'remitir' && this.gestion.asignacion?.idOperacion === this.pendiente.datos.idOperacion) { this.pendiente = null; this.confirmarRemision = false; this.mensaje = 'Remisión a IGE confirmada. Se conserva el informe original de Nivel 4.'; }
      if (this.pendiente?.tipo === 'observar' && this.gestion.asignacion?.idOperacion === this.pendiente.datos.idOperacion) { this.pendiente = null; this.confirmarDevolucion = false; this.mensaje = 'Observación y devolución confirmadas.'; }
    }, error: err => { if (consulta === this.consultaActual) { this.cargandoDocumentos = false; this.detalle = null; this.error = err.error?.message || 'No se pudo consultar el historial documental.'; } } });
  }
  elegir(event: Event): void {
    if (this.ocupado || this.pendiente || !this.editable) return;
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.error = '';
    if (archivo && (!/\.pdf$/i.test(archivo.name) || archivo.size === 0 || archivo.size > 10485760)) {
      this.archivo = null; input.value = '';
      this.error = 'Seleccione un PDF no vacío de hasta 10 MiB.';
      return;
    }
    this.archivo = archivo;
  }
  private limpiarBorradorGuardado(): void {
    this.nombreDocumento = ''; this.tipoDocumento = ''; this.fechaDocumento = this.fechaLocal();
    this.descripcion = ''; this.motivoCorreccion = ''; this.archivo = null; this.corrigiendo = false; this.documentoCorreccion = null; this.observacionSeleccionada = null;
    if (this.archivoInput) this.archivoInput.nativeElement.value = '';
    this.pestanaActiva = 2;
  }
  guardar(): void {
    if (this.ocupado || this.cargandoDocumentos || !this.editable || (this.vigente && !this.detalle) || (this.pendiente && this.pendiente.tipo !== 'guardar')) return;
    if (!this.pendiente) {
      if (!this.metadatosValidos || !this.archivo || !this.descripcion.trim() || (this.requiereCorreccion && !this.motivoCorreccion.trim())) return;
      const adicional = !!this.vigente;
      const datos: any = { nombreDocumento: this.nombreDocumento.trim(), tipoDocumento: this.tipoDocumento,
        fechaDocumento: this.fechaDocumento, descripcion: this.descripcion,
        idAsignacionEsperada: this.gestion.asignacion.idAsignacion, idOperacion: crypto.randomUUID() };
      if (adicional) {
        datos.numeroDocumento = this.documentoCorreccion?.numeroDocumento || null;
        datos.versionEsperada = this.documentoCorreccion?.versionDocumento || null;
        datos.idObservacion = this.observacionSeleccionada;
        datos.motivoCorreccion = this.requiereCorreccion ? this.motivoCorreccion.trim() : null;
      } else { datos.idRespuestaAnterior = null; datos.motivoCorreccion = null; }
      this.pendiente = { tipo: 'guardar', adicional, respuesta: adicional ? this.vigente.idRespuesta : undefined, archivo: this.archivo, datos };
    }
    const p = this.pendiente; this.ocupado = true; this.error = ''; this.mensaje = '';
    const guardado = p.adicional ? this.api.guardarDocumentoRespuesta(this.id, p.respuesta!, p.datos, p.archivo!) : this.api.guardarRespuesta(this.id, p.datos, p.archivo!);
    guardado.pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({ next: () => {
      this.ocupado = false; this.pendiente = null;
      this.mensaje = p.datos.numeroDocumento ? `Documento N° ${p.datos.numeroDocumento} corregido. Se conserva la versión anterior.` : 'Documento añadido a la respuesta.';
      this.limpiarBorradorGuardado(); this.pestanaActiva = 2; this.consultar(); this.actualizado.emit();
    }, error: err => this.fallo(err) });
  }
  enviar(): void {
    if (this.ocupado || this.cargandoDocumentos || !this.detalle || this.subsanacionesPendientes || !this.editable || this.vigente?.estadoDocumento !== 'GUARDADA' || (this.pendiente && this.pendiente.tipo !== 'enviar') || !this.motivoEnvio.trim()) return;
    if (!this.pendiente) this.pendiente = { tipo: 'enviar', respuesta: this.vigente.idRespuesta, datos: { idAsignacionEsperada: this.gestion.asignacion.idAsignacion, motivo: this.motivoEnvio, idOperacion: crypto.randomUUID() } };
    const p = this.pendiente; this.ocupado = true; this.error = ''; this.mensaje = '';
    const confirmarEnvio = prepararAvisoEnvioIntegridad(this.gestion.expediente.cinv, this.nivelAutor, this.nivelDestino);
    const envio = this.nivelAutor === 4 ? this.api.enviarRespuestaNivel3(this.id, p.respuesta!, p.datos) : this.api.enviarRespuesta(this.id, p.respuesta!, p.datos);
    envio.pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({ next: () => { confirmarEnvio(); this.ocupado = false; this.pendiente = null; this.mensaje = `Respuesta enviada a Nivel ${this.nivelDestino}, pendiente de revisión.`; this.consultar(); this.actualizado.emit(); }, error: err => this.fallo(err) });
  }
  remitir(): void {
    if (this.ocupado || !this.gestion?.puedeRemitirRespuesta || !this.confirmarRemision || !this.motivoRemision.trim() || (this.pendiente && this.pendiente.tipo !== 'remitir')) return;
    if (!this.pendiente) this.pendiente = { tipo: 'remitir', respuesta: this.gestion.idRespuestaRecibida, datos: { idAsignacionEsperada: this.gestion.asignacion.idAsignacion, motivo: this.motivoRemision.trim(), idOperacion: crypto.randomUUID() } };
    const p = this.pendiente; this.ocupado = true; this.error = ''; this.mensaje = '';
    const confirmarEnvio = prepararAvisoEnvioIntegridad(this.gestion.expediente.cinv, 3, 2);
    this.api.remitirRespuestaNivel2(this.id, p.respuesta!, p.datos).pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({ next: () => {
      confirmarEnvio();
      this.ocupado = false; this.pendiente = null; this.confirmarRemision = false; this.motivoRemision = '';
      this.mensaje = 'Informe original de Nivel 4 remitido a IGE, pendiente de revisión.'; this.actualizado.emit();
    }, error: err => this.fallo(err) });
  }
  trasladar(): void {
    if(this.ocupado || !this.gestion?.puedeTrasladarObservacion || !this.confirmarRemision || !this.motivoRemision.trim() || (this.pendiente && this.pendiente.tipo !== 'trasladar'))return;
    if(!this.pendiente)this.pendiente={tipo:'trasladar',respuesta:this.gestion.idRespuestaObservada,datos:{idAsignacionEsperada:this.gestion.asignacion.idAsignacion,motivo:this.motivoRemision.trim(),idOperacion:crypto.randomUUID()}};
    const p=this.pendiente;this.ocupado=true;this.error='';
    const confirmarEnvio = prepararAvisoEnvioIntegridad(this.gestion.expediente.cinv, 3, 4, true);
    this.api.trasladarObservacion(this.id,p.respuesta!,p.datos).pipe(takeUntil(this.destruir),takeUntil(this.cancelar)).subscribe({next:()=>{confirmarEnvio();this.ocupado=false;this.pendiente=null;this.confirmarRemision=false;this.actualizado.emit();this.cerrar.emit();},error:e=>this.fallo(e)});
  }
  observar(): void {
    if (this.ocupado || this.cargandoDocumentos || !this.gestion?.puedeObservarRespuesta || !this.confirmarDevolucion ||
        !this.reparosValidos || (this.pendiente && this.pendiente.tipo !== 'observar')) return;
    if (!this.pendiente) this.pendiente = { tipo: 'observar', respuesta: this.gestion.idRespuestaRecibida,
      datos: { idAsignacionEsperada: this.gestion.asignacion.idAsignacion,
        motivo: `Observación documental: ${this.reparos.length} reparo(s)`,
        descripcionCorreccion: 'Subsanar las observaciones identificadas en Documentos adjuntos. Se conserva la evidencia recibida.',
        documentos: this.reparos.map(r => ({ numeroDocumento: r.numeroDocumento, versionEsperada: r.versionEsperada, motivo: r.motivo.trim(), correccion: r.correccion.trim() })), idOperacion: crypto.randomUUID() } };
    const p = this.pendiente; this.ocupado = true; this.error = ''; this.mensaje = '';
    const confirmarEnvio = prepararAvisoEnvioIntegridad(this.gestion.expediente.cinv, this.gestion.expediente.nivelActual, this.gestion.nivelDevolucionRespuesta || 3, true);
    this.api.observarRespuesta(this.id, p.respuesta!, this.gestion.nivelDevolucionRespuesta || 3, p.datos).pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({
      next: () => { confirmarEnvio(); this.ocupado = false; this.pendiente = null; this.confirmarDevolucion = false; this.reparos = [];
        this.mensaje = 'Observaciones guardadas y respuesta devuelta al nivel competente. Los PDF recibidos se conservan.'; this.consultar(); this.actualizado.emit(); },
      error: err => this.fallo(err)
    });
  }
  private fallo(err: any): void {
    this.ocupado = false;
    if (err.status >= 400 && err.status < 500) this.pendiente = null;
    this.error = err.error?.message || 'Resultado no confirmado. Consulte antes de reintentar; se conserva el UUID y los mismos datos.';
    this.consultar(); this.actualizado.emit();
  }
  private cerrarVisorPdf(visor: { ventana: Window; url?: string }): void {
    if (!visor.ventana.closed) visor.ventana.close();
    if (visor.url) URL.revokeObjectURL(visor.url);
    this.visoresPdf.delete(visor);
  }
  private cerrarVisoresPdf(): void {
    for (const visor of this.visoresPdf) this.cerrarVisorPdf(visor);
  }
  pdf(d: any, descargar: boolean): void {
    if (!this.gestion?.puedeConsultarRespuestas) return;
    this.error = '';
    const consulta = d.versionIndividual ? this.api.pdfVersionRespuesta(this.id, d.respuestaConsulta || this.vigente.idRespuesta, d.numeroDocumento, d.versionDocumento, descargar) : d.idDocumento
      ? this.api.pdfDocumentoRespuesta(this.id, d.respuestaConsulta || this.vigente.idRespuesta, d.idDocumento, descargar)
      : this.api.pdfRespuesta(this.id, d.idRespuesta, descargar);
    consulta.pipe(takeUntil(this.destruir), takeUntil(this.cancelar)).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        if (descargar) {
          const a = document.createElement('a'); a.href = url; a.download = d.idDocumento ? `integridad-${this.id}-documento-${d.numeroDocumento}.pdf` : `integridad-${this.id}-v${d.versionDocumento}.pdf`;
          a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
        } else window.dispatchEvent(new CustomEvent('siqred-preview-pdf', { detail: url }));
      },
      error: () => {
        this.error = 'No se pudo obtener el PDF autorizado o verificar su integridad.';
      }
    });
  }
  ngOnDestroy(): void {
    this.destruir.next(); this.destruir.complete(); this.cancelar.next(); this.cancelar.complete(); this.cerrarVisoresPdf();
  }
}
