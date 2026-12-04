import { brigadas, estados, inspectorias, moduloRol, nivelRol, nucleos, roles, tiposDocumento, tiposExpediente, unidades } from './catalogos';
import { EstadoLocal, estadoVacio, PersistenciaPrototipo } from './persistencia';
import { pdfPresentacion } from './pdf-presentacion';
import { actualizarPresentacion } from './presentacion';
import { diasCalendarioInclusivos } from '../pages/integridad/trazabilidad-integridad/seguimiento_integridad.model';

const exigir = (ok: any, mensaje: string): void => { if (!ok) throw new Error(mensaje); };
const ahora = () => new Date().toISOString();
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

/** Motor de simulación. No tiene transporte de red, credenciales ni autenticación. */
export class MotorLocal {
  constructor(private persistencia: Pick<PersistenciaPrototipo, "leer" | "guardar" | "pdf"> = new PersistenciaPrototipo()) {}
  private cola: Promise<any> = Promise.resolve();
  private estado!: EstadoLocal;
  private archivos = new Map<number, Blob>();
  private cambio = false;
  private borrar = false;
  private demostracion = false;

  ejecutar(method: string, url: string, body: any = null): Promise<any> {
    const trabajo = async () => {
      this.estado = await this.persistencia.leer(); this.archivos = new Map(); this.cambio = false; this.borrar = false;
      const resultado = await this.resolver(method, new URL(url, 'http://prototipo.local'), body);
      if (this.cambio) await this.persistencia.guardar(this.estado, this.archivos, this.borrar);
      return structuredClone(resultado);
    };
    // Web Locks evita sobrescrituras al usar dos pestañas del mismo origen.
    const protegido = () => typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request('siqred-prototipo-transaccion', trabajo) : trabajo();
    const salida = this.cola.then(protegido, protegido);
    this.cola = salida.catch(() => undefined);
    return salida;
  }
  private id(): number { this.cambio = true; return ++this.estado.secuencia; }
  private get nivel(): number { return nivelRol(this.estado.contexto.rol); }
  private get inspectoria(): number { return this.estado.contexto.inspectorias[this.nivel]; }
  private get modulo(): string { return moduloRol(this.estado.contexto.rol); }
  private ig(id: number): any { return inspectorias.find(i => i.idInspectoria === Number(id)); }
  private actor(): string { return this.demostracion ? `Preparación de escenario · N${this.nivel}` : `Presentador · ${this.modulo} N${this.nivel}`; }
  private contexto(): any {
    return { rol: this.estado.contexto.rol, nivel: this.nivel, local: true, idInspectoria: this.inspectoria,
      inspectoria: this.ig(this.inspectoria), inspectoriasAutorizadas: inspectorias.filter(i => i.nivel === this.nivel) };
  }
  private usuario(): any { return { idUser: 1, username: 'presentador', enabled: true,
    localContextSwitcher: true, roles, roleActiveIdRole: this.estado.contexto.rol }; }
  private menus(): any[] {
    const base = this.estado.contexto.rol === 1 ? '/pages' : this.modulo === 'INTEGRIDAD' ? '/pages/integridad' : '/pages/qrd' + this.nivel;
    if (this.estado.contexto.rol === 1) return [{ idMenu: 1, name: 'INICIO', icon: '⌂', url: '/pages/home' }, { idMenu: 2, name: 'USUARIOS', icon: '♙', url: '/pages/admin/usuarios' }, { idMenu: 3, name: 'ESTADÍSTICA INTEGRIDAD', icon: '▥', url: '/pages/admin/estadistica-integridad' }, { idMenu: 4, name: 'ESTADÍSTICA QRD', icon: '▥', url: '/pages/admin/estadistica-qrd' }, { idMenu: 5, name: 'MANTENIMIENTO', icon: '⚙', url: '/pages/admin/mantenimiento' }, { idMenu: 6, name: 'MANUAL', icon: '▤', url: '/pages/manual' }];
    return ['INICIO', 'REGISTRAR', 'PENDIENTES', 'LISTADO TOTAL', 'ESTADÍSTICA', 'MANUAL']
      .map((name, i) => ({ idMenu: i + 1, name, icon: ['⌂', '＋', '▣', '☷', '▥', '▤'][i],
        url: base + '/' + ['inicio', 'registrar', 'pendientes', 'listado', 'estadistica', 'manual'][i] }))
      .filter(m => !(this.modulo === 'INTEGRIDAD' && this.nivel !== 2 && m.name === 'REGISTRAR'));
  }
  private visible(c: any): boolean {
    return c.expediente.activo === 'S' && c.expediente.categoria === this.modulo &&
      (this.nivel === 2 || c.visitadas.includes(this.inspectoria));
  }
  private caso(id: number): any {
    const c = this.estado.casos.find(c => c.expediente.idExpediente === id);
    exigir(c && this.visible(c), 'Cambie al módulo e inspectoría del expediente para consultarlo.'); return c;
  }
  private actual(c: any): boolean { return c.receptora === this.inspectoria && c.expediente.nivelActual === this.nivel; }
  private evento(c: any, accion: string, observacion: string, origen = this.inspectoria, destino = origen): any {
    const m = { idMovimiento: this.id(), idExpediente: c.expediente.idExpediente, accion,
      tipoMovimiento: accion, fechaMovimiento: ahora(), usuario: this.actor(), responsable: this.actor(), observacion,
      nivelOrigen: this.ig(origen)?.nivel, nivelDestino: this.ig(destino)?.nivel,
      origenVisual: this.ig(origen)?.nombre, destinoVisual: this.ig(destino)?.nombre,
      idInspectoriaOrigen: origen, idInspectoriaDestino: destino };
    c.movimientos.push(m); return m;
  }
  private asignacion(c: any, tipo: string, motivo: string, destino: number, operacion?: string): any {
    const anterior = c.asignaciones.at(-1);
    const m = this.evento(c, tipo, motivo, c.receptora, destino);
    const a = { idAsignacion: this.id(), idExpediente: c.expediente.idExpediente,
      idAsignacionAnterior: anterior?.idAsignacion || null, idInspectoriaResponsable: c.responsable,
      idInspectoriaReceptora: destino, idMovimiento: m.idMovimiento, idSeguimiento: c.plazos.at(-1)?.idSeguimiento,
      idRespuesta: c.respuestas.at(-1)?.idRespuesta || null, versionAsignacion: c.asignaciones.length + 1,
      tipoCambio: tipo, motivoCambio: motivo, usuarioAsigna: this.actor(), fechaAsignacion: m.fechaMovimiento,
      idOperacion: operacion || crypto.randomUUID() };
    c.asignaciones.push(a); c.receptora = destino;
    if (!c.visitadas.includes(destino)) c.visitadas.push(destino);
    return a;
  }
  private recibir(c: any): void {
    const a = c.asignaciones.at(-1);
    if (a && this.actual(c) && !['ASIGNACION', 'REASIGNACION'].includes(a.tipoCambio) && !c.recibidas.includes(a.idAsignacion)) {
      c.recibidas.push(a.idAsignacion);
      this.evento(c, `RECIBIDO EN N${this.nivel}`, 'El presentador abrió el expediente recibido.');
    }
  }
  private detalle(c: any): any {
    const e = c.expediente;
    return { ...e, ...c.denuncia, estado: estados.find(s => s.idEstado === e.idEstado)?.nombre, nombreNucleo: nucleos.find(n => n.idNucleo === e.idNucleo)?.nombre,
      nombreBrigada: brigadas.find(b => b.idBrigada === e.idBrigada)?.nombre,
      nombreUnidad: unidades.find(u => u.idUnidad === e.idUnidad)?.nombre,
      guarnicion: unidades.find(u => u.idUnidad === e.idUnidad)?.guarnicion,
      nombreNucleoIg: nucleos.find(n => n.idNucleo === String(e.idNucleoIg))?.nombre,
      nombreIg: this.ig(c.responsable)?.nombre };
  }
  private gestion(c: any): any {
    const propia = this.actual(c), responsable = this.ig(c.responsable), respuesta = c.respuestas.at(-1);
    const retorno = !!respuesta && respuesta.estadoDocumento === 'ENVIADA';
    const preparar = propia && c.expediente.idEstado === 1;
    const fase = retorno ? `Respuesta recibida en Nivel ${c.expediente.nivelActual} — pendiente de revisión`
      : respuesta ? 'Informe preparado — pendiente de envío' : c.expediente.idEstado === 1 ? 'Preparación' : 'Pendiente de atención';
    return { expediente: this.detalle(c), denuncia: c.denuncia, responsable, receptora: this.ig(c.receptora),
      asignacion: c.asignaciones.at(-1) || null, asignaciones: c.asignaciones, plazo: c.plazos.at(-1) || null,
      plazos: c.plazos, movimientos: c.movimientos, observaciones: [], actuaciones: [],
      puedePreparar: preparar && this.nivel === 2, puedeEnviarNivel4: propia && this.nivel === 3 && responsable?.nivel === 4 && !retorno,
      puedeGuardarRespuesta: propia && this.nivel === responsable?.nivel && this.inspectoria === c.responsable && !!c.plazos.length && !retorno,
      puedeConsultarRespuestas: true, puedeRemitirRespuesta: propia && this.nivel === 3 && retorno && respuesta.nivelOrigen === 4,
      puedeConcluir: false, puedeArchivar: false, puedeInvestigar: false, puedeObservarRespuesta: false,
      nivelAutorRespuesta: responsable?.nivel || this.nivel, nivelDestinoRespuesta: responsable?.nivel === 4 ? 3 : 2,
      contextoRespuesta: this.inspectoria, idRespuestaRecibida: respuesta?.idRespuesta,
      respuestaPendienteRevision: retorno, faseRespuesta: fase, respuestaRemitida: retorno && c.expediente.nivelActual === 2 && respuesta.nivelOrigen === 4,
      autoraRespuesta: respuesta?.nivelOrigen === 4 ? responsable : null,
      remitenteRespuesta: respuesta?.nivelOrigen === 4 ? this.ig(responsable.idInspectoriaPadre) : null,
      destinoRemision: this.ig(2), idInspectoriaConsulta: this.inspectoria, inspectoriaConsulta: this.ig(this.inspectoria)?.nombre,
      bloqueoEscritura: 'Conclusión, archivo y observaciones formales: pendientes de definición institucional.' };
  }
  private async datos(body: any): Promise<any> {
    if (!(body instanceof FormData)) return body || {};
    const out: any = {};
    for (const key of ['expediente', 'datos', 'respuesta', 'ubicacion']) {
      const valor = body.get(key); if (valor) out[key] = JSON.parse(typeof valor === 'string' ? valor : await valor.text());
    }
    body.forEach((v, k) => { if (typeof v === 'string' && !['expediente', 'datos', 'respuesta', 'ubicacion'].includes(k)) out[k] = v; });
    return out;
  }
  private async adjuntar(c: any, files: File[], existentes: number): Promise<any[]> {
    exigir(files.length + existentes <= 5, 'Se permiten hasta 5 PDF por expediente o respuesta.');
    const salida: any[] = [];
    for (const file of files) {
      exigir(file instanceof Blob && /\.pdf$/i.test(file.name || '') && file.size > 0 && file.size <= 10 * 1024 * 1024,
        'Seleccione solamente PDF no vacíos, de hasta 10 MiB cada uno.');
      exigir((await file.slice(0, 5).text()) === '%PDF-', 'El contenido del archivo no corresponde a un PDF.');
      const idArchivo = this.id(); this.archivos.set(idArchivo, file.slice(0, file.size, 'application/pdf'));
      salida.push({ idArchivo, idExpediente: c.expediente.idExpediente, nombreArchivo: file.name,
        nombreOriginal: file.name, nombreGuardado: file.name, tamano: file.size, tamanio: file.size,
        tipoContenido: 'application/pdf', fechaRegistro: ahora(), activo: 'S' });
    }
    return salida;
  }
  private validarUbicacion(e: any): void {
    exigir(nucleos.some(n => n.idNucleo === e.idNucleo), 'Seleccione un núcleo del catálogo.');
    exigir(brigadas.some(b => b.idNucleo === e.idNucleo && b.idBrigada === e.idBrigada), 'Seleccione una gran unidad del núcleo.');
    exigir(unidades.some(u => u.idNucleo === e.idNucleo && u.idBrigada === e.idBrigada && u.idUnidad === e.idUnidad), 'Seleccione una unidad de la gran unidad.');
  }
  private async crear(modulo: string, body: FormData): Promise<any> {
    const data = await this.datos(body), e = data.expediente || {};
    exigir(this.modulo === modulo && this.nivel === 2, 'Seleccione el contexto de registro del módulo.');
    this.validarUbicacion(e);
    exigir(String(e.nroDocumento || '').trim(), 'Ingrese el número del documento.');
    if (modulo === 'INTEGRIDAD') exigir(data.tipoDocumento && data.fechaActoCorrupcion && data.motivoDenuncia && data.identificacion && String(data.detalle || '').trim(), 'Complete tipo de documento, identificación, fecha del acto, motivo y detalle.');
    const idExpediente = this.id();
    const registro = { ...e, idExpediente, cinv: `SIQRED-${modulo === 'INTEGRIDAD' ? 'INT' : 'QRD'}-${new Date().getFullYear()}-${String(idExpediente).padStart(5, '0')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      categoria: modulo, nivelCreacion: this.nivel, nivelActual: this.nivel, idEstado: 1, idSituacion: 1,
      fechaRegistro: ahora(), activo: 'S', usuarioRegistro: this.actor() };
    const c = { expediente: registro, denuncia: modulo === 'INTEGRIDAD' ? Object.fromEntries(Object.entries(data).filter(([k]) => k !== 'expediente')) : {},
      responsable: null as number | null, receptora: this.inspectoria, visitadas: [this.inspectoria],
      archivos: [] as any[], respuestas: [] as any[], movimientos: [] as any[], asignaciones: [] as any[], plazos: [] as any[], recibidas: [] as number[] };
    c.archivos = await this.adjuntar(c, body.getAll('archivos') as File[], 0);
    this.estado.casos.push(c);
    this.evento(c, modulo === 'INTEGRIDAD' ? 'INTEGRIDAD REGISTRADA' : 'REGISTRADO', 'Registro guardado en este navegador.');
    if (modulo === 'QRD') {
      const responsable = inspectorias.find(i => i.nivel === Number(e.nivelDestino) && i.idNucleo === e.idNucleo && (i.nivel === 3 || i.idBrigada === e.idBrigada));
      exigir(responsable, 'Seleccione destino Nivel 3 o 4 del catálogo.');
      c.responsable = responsable!.idInspectoria;
      this.asignacion(c, 'ASIGNACION', 'Relación explícita del catálogo QRD.', c.receptora);
    }
    return c;
  }
  private guardarPlazo(c: any, d: any): any {
    exigir(this.actual(c) && c.expediente.idEstado === 1, 'El plazo se prepara antes de enviar el expediente.');
    const dias = diasCalendarioInclusivos(d.fechaInicio, d.fechaFin);
    exigir(dias, 'Seleccione fechas válidas; el término debe ser igual o posterior al inicio.');
    c.plazos.forEach((p: any) => p.activo = 'N');
    const p = { idSeguimiento: this.id(), idExpediente: c.expediente.idExpediente, fechaInicio: d.fechaInicio, fechaFin: d.fechaFin,
      cantidadDias: dias, dias, activo: 'S', fechaRegistro: ahora(), usuarioRegistro: this.actor(), idInspectoria: this.inspectoria };
    c.plazos.push(p);
    if (c.expediente.categoria === 'QRD') this.evento(c, 'REGISTRO DE PLAZO', `${d.fechaInicio} al ${d.fechaFin}: ${dias} días calendario inclusivos.`);
    return p;
  }
  private enviar(c: any, destino: number, d: any): any {
    exigir(this.actual(c) && !c.respuestas.some((r: any) => r.estadoDocumento === 'ENVIADA'), 'El expediente ya fue enviado o está en otro nivel.');
    exigir(c.responsable && c.plazos.length, 'Seleccione inspectoría responsable y guarde el plazo antes del envío.');
    const responsable = this.ig(c.responsable);
    exigir((this.nivel === 2 && destino === 3) || (this.nivel === 3 && destino === 4 && responsable.nivel === 4), 'Este recorrido no está habilitado en el prototipo.');
    const receptora = destino === 3 ? (responsable.nivel === 3 ? responsable.idInspectoria : responsable.idInspectoriaPadre) : c.responsable;
    this.asignacion(c, destino === 3 ? 'ENVIO_N3' : 'ENVIO_N4', d.motivo || 'Envío para atención.', receptora, d.idOperacion);
    c.expediente.nivelActual = destino; c.expediente.idEstado = 2;
    return this.gestion(c);
  }
  private async respuesta(c: any, body: FormData, idRespuesta?: number): Promise<any> {
    const info = await this.datos(body), d = info.datos || info.respuesta || {};
    exigir(this.gestion(c).puedeGuardarRespuesta, 'La inspectoría responsable debe tener el expediente y su plazo para preparar la respuesta.');
    exigir(d.nombreDocumento && d.tipoDocumento && d.fechaDocumento && String(d.descripcion || '').trim(), 'Complete los datos del informe.');
    const existente = c.respuestas.at(-1);
    let r = idRespuesta ? c.respuestas.find((r: any) => r.idRespuesta === idRespuesta) : existente;
    if (d.idOperacion && r?.documentos.some((f: any) => f.versiones.some((v: any) => v.idOperacion === d.idOperacion))) return r;
    if (!r) {
      r = { idRespuesta: this.id(), idExpediente: c.expediente.idExpediente, estadoDocumento: 'GUARDADA',
        nivelOrigen: this.nivel, nivelDestino: this.nivel - 1, fechaRegistro: ahora(), versionDocumento: 1,
        idAsignacionAutora: c.asignaciones.at(-1)?.idAsignacion, documentos: [], descripcion: d.descripcion };
      c.respuestas.push(r);
    }
    const familia = d.numeroDocumento ? r.documentos.find((f: any) => f.numeroDocumento === Number(d.numeroDocumento)) : null;
    if (d.numeroDocumento) exigir(familia && familia.actual.versionDocumento === d.versionEsperada && d.motivoCorreccion, 'La versión cambió o falta el motivo de corrección. Actualice el historial.');
    exigir(!familia || familia.versiones.length < 10, 'Se permiten hasta 10 versiones por documento en el prototipo.');
    const [pdf] = await this.adjuntar(c, [body.get('archivo') as File], familia ? 0 : r.documentos.length);
    const doc = { ...pdf, ...d, idDocumento: pdf.idArchivo, idRespuesta: r.idRespuesta,
      numeroDocumento: familia?.numeroDocumento || r.documentos.length + 1,
      versionDocumento: familia ? familia.actual.versionDocumento + 1 : 1, usuarioRegistro: this.actor() };
    if (familia) { familia.versiones.push(doc); familia.actual = doc; }
    else r.documentos.push({ numeroDocumento: doc.numeroDocumento, actual: doc, versiones: [doc] });
    Object.assign(r, { nombreArchivo: r.documentos[0].actual.nombreArchivo, nombreDocumento: r.documentos[0].actual.nombreDocumento,
      tipoDocumento: r.documentos[0].actual.tipoDocumento, fechaDocumento: r.documentos[0].actual.fechaDocumento });
    const m = this.evento(c, familia ? 'INTEGRIDAD DOCUMENTO CORREGIDO' : c.expediente.categoria === 'INTEGRIDAD' ? 'INTEGRIDAD RESPUESTA GUARDADA' : 'RESPUESTA GUARDADA',
      `${doc.nombreDocumento} · documento ${doc.numeroDocumento} · versión ${doc.versionDocumento}`);
    r.idMovimientoRegistro ||= m.idMovimiento; return r;
  }
  private enviarRespuesta(c: any, destino: number, d: any, remitir = false): any {
    const r = c.respuestas.at(-1);
    exigir(this.actual(c) && r?.documentos.length, 'Guarde al menos un informe PDF en la inspectoría responsable.');
    exigir(destino === this.nivel - 1 && (remitir ? this.gestion(c).puedeRemitirRespuesta : this.gestion(c).puedeGuardarRespuesta), 'El contexto actual no corresponde al envío de esta respuesta.');
    const receptora = destino === 2 ? 2 : this.ig(c.responsable).idInspectoriaPadre;
    this.asignacion(c, remitir ? 'REMISION_N3_N2' : destino === 2 ? 'RESPUESTA_N3_N2' : 'RESPUESTA_N4_N3', d.motivo || 'Respuesta remitida.', receptora, d.idOperacion);
    c.expediente.nivelActual = destino;
    c.expediente.idEstado = c.expediente.categoria === 'INTEGRIDAD' ? 2 : destino === 2 ? 13 : 11;
    r.estadoDocumento = 'ENVIADA'; return this.gestion(c);
  }
  private bandeja(vista: string): any[] {
    return this.estado.casos.filter(c => this.visible(c)).filter(c => {
      if (vista === 'listado') return true;
      const ultimoTipo = c.asignaciones.at(-1)?.tipoCambio;
      if (vista === 'derivados-n4') return ultimoTipo === 'ENVIO_N4';
      if (vista === 'respuestas-enviadas') return ultimoTipo === 'RESPUESTA_N3_N2';
      if (vista === 'remisiones-enviadas') return ultimoTipo === 'REMISION_N3_N2';
      if (vista === 'respuestas-n4-enviadas') return ['RESPUESTA_N4_N3','REMISION_N3_N2'].includes(ultimoTipo);
      if (!this.actual(c)) return false;
      const tipo = c.asignaciones.at(-1)?.tipoCambio;
      if (vista === 'pendientes') return c.expediente.idEstado === 1 || ['ENVIO_N3', 'ENVIO_N4'].includes(tipo);
      return ({ 'respuestas-n4-recibidas': 'RESPUESTA_N4_N3', 'respuestas-recibidas': 'RESPUESTA_N3_N2', 'remisiones-recibidas': 'REMISION_N3_N2' } as any)[vista] === tipo;
    }).map(c => this.gestion(c));
  }

  private async preparar(completo: boolean): Promise<any> {
    const previo = structuredClone(this.estado.contexto); let cantidad = 0;
    this.demostracion = true;
    try {
      for (const modulo of ['INTEGRIDAD', 'QRD']) for (let paso = 0; paso < (completo ? 5 : 1); paso++) {
        const clave = `${modulo}-${paso}`;
        if (this.estado.casos.some(c => c.escenario === clave)) continue;
        this.estado.contexto = { rol: modulo === 'INTEGRIDAD' ? 2 : 3, inspectorias: { 2: 2, 3: 31, 4: 411 } };
        const form = new FormData(); const titulo = ['Registro nuevo', 'Pendiente en N3', 'Derivado a N4', 'Informe preparado', 'Respuesta recibida en N2'][paso];
        form.append('expediente', new Blob([JSON.stringify({ idNucleo: '1', idBrigada: '11', idUnidad: '111', idNucleoIg: 1, idIg: '11',
          nroDocumento: `DOC-${modulo === 'QRD' ? 'QRD' : 'INT'}-ESCENARIO-${paso + 1}`, asunto: `${titulo}`, descripcion: 'Documentación registrada para su atención.',
          idTipoExpediente: 1, idTipoDocumento: 2, idTipificacion: 1, nivelDestino: 4, fechaDocumento: hoy() })], { type: 'application/json' }));
        Object.entries({ tipoDocumento: 'OFICIO', fechaActoCorrupcion: hoy(), motivoDenuncia: 'OTROS', medidaProteccion: 'NINGUNA', identificacion: 'ANONIMA',
          detalle: `Expediente: ${titulo}.`, detalleOtros: 'Documentación de referencia del expediente.', correo: 'presentacion@example.invalid', dni: '', telefono: '' })
          .forEach(([k, v]) => form.append(k, v));
        form.append('archivos', new File([pdfPresentacion(titulo)], 'denuncia.pdf', { type: 'application/pdf' }));
        const c = await this.crear(modulo, form); c.escenario = clave; cantidad++;
        if (modulo === 'INTEGRIDAD') { c.responsable = 411; this.asignacion(c, 'ASIGNACION', 'Preparación del escenario.', 2); }
        if (paso === 0) continue;
        const fin = new Date(hoy() + 'T12:00:00Z'); fin.setUTCDate(fin.getUTCDate() + 6);
        this.guardarPlazo(c, { fechaInicio: hoy(), fechaFin: fin.toISOString().slice(0, 10) });
        this.enviar(c, 3, { motivo: 'Preparación de datos de presentación.' });
        if (paso === 1) continue;
        this.estado.contexto.rol = modulo === 'INTEGRIDAD' ? 4 : 5; this.recibir(c); this.enviar(c, 4, { motivo: 'Derivación del escenario.' });
        if (paso === 2) continue;
        this.estado.contexto.rol = modulo === 'INTEGRIDAD' ? 6 : 7; this.recibir(c);
        const informe = new FormData(); informe.append('datos', new Blob([JSON.stringify({ nombreDocumento: 'Informe de presentación', tipoDocumento: 'INFORME',
          fechaDocumento: hoy(), descripcion: 'Informe de ejemplo sin conclusiones sobre hechos reales.', idOperacion: crypto.randomUUID() })], { type: 'application/json' }));
        informe.append('archivo', new File([pdfPresentacion('INFORME')], 'informe.pdf', { type: 'application/pdf' }));
        await this.respuesta(c, informe);
        if (paso === 3) continue;
        this.enviarRespuesta(c, 3, {}); this.estado.contexto.rol = modulo === 'INTEGRIDAD' ? 4 : 5; this.recibir(c);
        this.enviarRespuesta(c, 2, {}, true);
      }
      if (completo) this.estado.preparado = true;
      this.cambio = true; return { agregados: cantidad, total: this.estado.casos.filter(c => c.expediente.activo === 'S').length };
    } finally { this.estado.contexto = previo; this.demostracion = false; }
  }

  private async resolver(method: string, url: URL, body: any): Promise<any> {
    const path = url.pathname.replace(/^\/backend-sistema/, ''), partes = path.split('/').filter(Boolean), d = await this.datos(body);
    if (path === '/prototipo/iniciar') {
      if (this.estado.presentacion !== 2) {
        this.archivos = await actualizarPresentacion(this.estado, id => this.persistencia.pdf(id)); this.cambio = true;
      }
      if (this.estado.secuencia === 0 && !this.estado.preparado) await this.preparar(false);
      return this.contexto();
    }
    if (path === '/prototipo/preparar' && method === 'POST') return this.preparar(true);
    if (path === '/prototipo/restablecer' && method === 'POST') {
      exigir(d.confirmado === true, 'Confirme el restablecimiento de los datos de este prototipo.');
      this.estado = estadoVacio(); this.estado.preparado = true; this.cambio = true; this.borrar = true;
      return { eliminado: true };
    }
    if (path === '/prototipo/resumen') return { total: this.estado.casos.filter(c => c.expediente.activo === 'S').length,
      integridad: this.estado.casos.filter(c => c.expediente.activo === 'S' && c.expediente.categoria === 'INTEGRIDAD').length,
      qrd: this.estado.casos.filter(c => c.expediente.activo === 'S' && c.expediente.categoria === 'QRD').length };
    if (path === '/prototipo/estadistica-admin') { exigir(this.estado.contexto.rol === 1 && method === 'GET', 'Seleccione la vista Administrador.'); return this.estado.casos.filter(c => c.expediente.activo === 'S').map(c => ({ ...this.detalle(c) })); }
    if (path === '/menus/user') return this.menus();
    if (path === '/users/roles') return roles;
    if (path === '/users/nucleos') return nucleos;
    if (partes[0] === 'users' && partes[1] === 'brigadas') return brigadas.filter(b => b.idNucleo === partes[2]);
    if (partes[0] === 'users' && partes[1] === 'unidades') return unidades.filter(u => u.idNucleo === partes[2] && u.idBrigada === partes[3]);
    if (partes[0] === 'users' && partes[1] === 'active-role' && method === 'PUT') {
      exigir(roles.some(r => r.idRole === Number(partes[2])), 'Seleccione una vista de presentación válida.');
      this.estado.contexto.rol = Number(partes[2]); this.cambio = true; return this.usuario();
    }
    if (partes[0] === 'users' && ['presentador', 'demo.local', 'presentador.ficticio'].includes(partes[1])) return this.usuario();
    if (path === '/integridad/contexto' || path === '/prototipo/contexto') {
      if (method === 'PUT') { exigir(this.ig(d.idInspectoria)?.nivel === this.nivel, 'Seleccione una inspectoría del nivel activo.');
        this.estado.contexto.inspectorias[this.nivel] = Number(d.idInspectoria); this.cambio = true; }
      return this.contexto();
    }
    if (partes[0] === 'inspectorias') {
      if (partes[1]) {
        const i = this.ig(Number(partes[1])); exigir(i, 'Inspectoría no encontrada.');
        const padre = this.ig(i.idInspectoriaPadre), ruta = [i]; if (padre) ruta.unshift(padre); if (padre?.idInspectoriaPadre) ruta.unshift(this.ig(padre.idInspectoriaPadre));
        return { inspectoria: i, rutaOrganizacional: ruta, subordinadas: inspectorias.filter(s => s.idInspectoriaPadre === i.idInspectoria), superiorInmediata: padre || null,
          inspectoriaNivel3: i.nivel === 3 ? i : i.nivel === 4 ? padre : null };
      }
      return inspectorias.filter(i => (!url.searchParams.has('nivel') || i.nivel === Number(url.searchParams.get('nivel'))) &&
        (!url.searchParams.has('idNucleo') || i.idNucleo === url.searchParams.get('idNucleo')) &&
        (!url.searchParams.has('idPadre') || i.idInspectoriaPadre === Number(url.searchParams.get('idPadre'))));
    }
    if (partes[0] === 'expediente' && partes[1] === 'catalogos') {
      switch (partes[2]) {
        case 'tipos-expediente': return tiposExpediente;
        case 'tipos-documento': return tiposDocumento;
        case 'estados': return estados;
        case 'situaciones': return [{ idSituacion: 1, nombre: 'EN TRÁMITE' }];
        case 'tipificaciones': return [{ idTipificacion: 1, idTipoExpediente: Number(partes[3]), nombre: 'Situación para presentación' }, { idTipificacion: 2, idTipoExpediente: Number(partes[3]), nombre: 'Otros supuestos de presentación' }];
      }
    }
    if (path === '/integridad/bandeja') { exigir(this.modulo === 'INTEGRIDAD', 'Seleccione Integridad.'); return this.bandeja(url.searchParams.get('vista') || 'pendientes'); }
    if (path === '/integridad/registrados') return this.estado.casos.filter(c => this.visible(c) && c.expediente.nivelCreacion === this.nivel && c.expediente.idEstado === 1).map(c => this.detalle(c));
    if (['/integridad', '/expedientes'].includes(path)) {
      if (method === 'POST') return this.detalle(await this.crear(path === '/integridad' ? 'INTEGRIDAD' : 'QRD', body));
      return this.estado.casos.filter(c => this.visible(c)).map(c => this.detalle(c));
    }
    if (partes[0] === 'expedientes' && ['archivos', 'respuestas'].includes(partes[1])) {
      const id = Number(partes[2]);
      const c = this.estado.casos.find(c => partes[1] === 'archivos' ? c.archivos.some((a: any) => a.idArchivo === id) : c.respuestas.some((r: any) => r.idRespuesta === id || r.documentos.some((f: any) => f.actual.idArchivo === id)));
      exigir(c && this.visible(c), 'El documento no pertenece al contexto activo.');
      exigir(method === 'GET', 'Los documentos guardados se conservan; use versiones para las correcciones.');
      const documento = c.respuestas.flatMap((r: any) => r.documentos).find((f: any) => f.actual.idArchivo === id);
      const archivo = partes[1] === 'archivos' || documento ? id : c.respuestas.find((r: any) => r.idRespuesta === id).documentos[0].actual.idArchivo;
      return this.persistencia.pdf(archivo);
    }
    if (['integridad', 'expedientes'].includes(partes[0]) && /^\d+$/.test(partes[1] || '')) {
      const c = this.caso(Number(partes[1])), action = partes.slice(2).join('/');
      if (d.idOperacion && c.asignaciones.some((a: any) => a.idOperacion === d.idOperacion)) return this.gestion(c);
      const esperado = d.idAsignacion || d.idAsignacionEsperada || d.idAsignacionAnterior;
      if (method !== 'GET' && esperado) exigir(esperado === c.asignaciones.at(-1)?.idAsignacion, 'El expediente cambió. Actualice la consulta antes de continuar.');
      if (!action && method === 'GET') { this.recibir(c); return this.detalle(c); }
      if (!action && method === 'PUT') {
        exigir(this.actual(c) && c.expediente.idEstado === 1, 'Solo puede editar un registro antes de enviarlo.');
        const cambios = partes[0] === 'integridad' ? { ...d.ubicacion, nroDocumento: d.nroDocumento } : d;
        const candidato = { ...c.expediente, ...cambios }; this.validarUbicacion(candidato);
        if (c.responsable) exigir(this.ig(c.responsable).idNucleo === candidato.idNucleo, 'La ubicación debe conservar el núcleo de la inspectoría asignada.');
        for (const key of ['nroDocumento', 'fechaDocumento', 'idNucleo', 'idBrigada', 'idUnidad', 'asunto', 'descripcion', 'idTipoDocumento', 'otroTipoDocumento', 'idTipoExpediente', 'idTipificacion']) if (key in cambios) c.expediente[key] = cambios[key];
        if (partes[0] === 'integridad') { delete d.ubicacion; Object.assign(c.denuncia, d); }
        this.evento(c, 'REGISTRO EDITADO', 'Datos actualizados.'); return this.detalle(c);
      }
      if (action === 'gestion') { this.recibir(c); return this.gestion(c); }
      if (action === 'movimientos') { this.recibir(c); return c.movimientos; }
      if (action === 'observaciones') return [];
      if (action === 'archivos') {
        if (method === 'POST') { exigir(this.actual(c) && c.expediente.idEstado === 1, 'Adjunte originales durante la preparación del registro.');
          c.archivos.push(...await this.adjuntar(c, body.getAll('archivos'), c.archivos.length)); this.evento(c, 'PDF ADJUNTOS', 'Se añadieron documentos originales.'); }
        return c.archivos;
      }
      if (action === 'asignaciones' && method === 'POST') {
        exigir(this.gestion(c).puedePreparar, 'La asignación se prepara en Nivel 2 antes del envío.');
        const ig = this.ig(d.idInspectoriaResponsable);
        exigir(ig && [3, 4].includes(ig.nivel) && ig.idNucleo === c.expediente.idNucleo, 'Seleccione una inspectoría válida del catálogo del núcleo.');
        c.responsable = ig.idInspectoria; this.asignacion(c, c.asignaciones.length ? 'REASIGNACION' : 'ASIGNACION', d.motivo || 'Asignación.', c.receptora, d.idOperacion); return this.gestion(c);
      }
      if (action === 'seguimiento' || action === 'plazo-inicial') return method === 'GET' ? c.plazos.at(-1) || null : this.guardarPlazo(c, d);
      if (action === 'destino') { exigir(this.actual(c) && c.expediente.idEstado === 1, 'El destino se prepara antes del envío.');
        const ig = inspectorias.find(i => i.nivel === Number(d.nivelDestino) && i.idNucleo === c.expediente.idNucleo && (i.nivel === 3 || i.idBrigada === c.expediente.idBrigada));
        exigir(ig, 'Destino inválido.'); c.responsable = ig!.idInspectoria; c.expediente.nivelDestino = Number(d.nivelDestino);
        this.asignacion(c, 'REASIGNACION', 'Destino actualizado.', c.receptora); return this.detalle(c); }
      if (/^(derivaciones\/nivel-|enviar-nivel-)[34]$/.test(action)) return this.enviar(c, Number(action.at(-1)), d);
      if (action === 'respuestas') return method === 'GET' ? (c.expediente.categoria === 'QRD'
        ? c.respuestas.flatMap((r: any) => r.documentos.map((f: any) => ({ ...f.actual, idRespuesta: f.actual.idArchivo, numeroInforme: f.numeroDocumento, nivelOrigen: r.nivelOrigen, nivelDestino: r.nivelDestino, estadoDocumento: r.estadoDocumento })))
        : c.respuestas) : this.respuesta(c, body);
      if (/^enviar-respuesta-nivel-[23]$/.test(action)) return this.enviarRespuesta(c, Number(action.at(-1)), d, this.nivel === 3 && c.respuestas.at(-1)?.nivelOrigen === 4);
      if (partes[2] === 'respuestas' && partes[3]) {
        const r = c.respuestas.find((r: any) => r.idRespuesta === Number(partes[3])); exigir(r, 'Respuesta no encontrada.');
        const sub = partes.slice(4).join('/');
        if (sub === 'detalle-documental') return { idRespuesta: r.idRespuesta, documentos: r.documentos, observaciones: [] };
        if (/^(documentos|documentos\/guardar)$/.test(sub) && method === 'POST') return this.respuesta(c, body, r.idRespuesta);
        if (/^(envio|remision)-nivel-[23]$/.test(sub)) return this.enviarRespuesta(c, Number(sub.at(-1)), d, sub.startsWith('remision'));
        if (sub === 'pdf') return this.persistencia.pdf(r.documentos[0].actual.idArchivo);
        if (sub.endsWith('/pdf')) {
          const a = sub.split('/'); const doc = a.includes('versiones')
            ? r.documentos.find((f: any) => f.numeroDocumento === Number(a[1]))?.versiones.find((v: any) => v.versionDocumento === Number(a[3]))
            : r.documentos.flatMap((f: any) => f.versiones).find((v: any) => v.idDocumento === Number(a[1]));
          exigir(doc, 'Versión de documento no encontrada.'); return this.persistencia.pdf(doc.idArchivo);
        }
      }
      if (action === 'observacion' && method === 'PUT') { exigir(this.actual(c), 'Seleccione el nivel que tiene el expediente.'); c.expediente.observacion = d.observacion; this.evento(c, 'NOTA GUARDADA', d.observacion); return this.detalle(c); }
    }
    throw new Error('Operación fuera del alcance del prototipo académico.');
  }
}
