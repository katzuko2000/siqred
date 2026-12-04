// Adaptación de datos autorizados; no realiza solicitudes ni modifica registros.
export function diasCalendarioInclusivos(inicio: string, fin: string): number | null {
  const fecha = (valor: string): number => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return NaN;
    const [y, m, d] = valor.split('-').map(Number);
    const utc = new Date(0);
    utc.setUTCFullYear(y, m - 1, d);
    utc.setUTCHours(0, 0, 0, 0);
    return utc.getUTCFullYear() === y && utc.getUTCMonth() === m - 1 && utc.getUTCDate() === d
      ? utc.getTime() : NaN;
  };
  const dias = (fecha(fin) - fecha(inicio)) / 86400000 + 1;
  return Number.isInteger(dias) && dias > 0 ? dias : null;
}

export function nombreInspectoria(id: any, catalogo: any[]): string {
  if (id == null) return 'No registrado';
  const encontrada = catalogo.find(i => Number(i.idInspectoria) === Number(id));
  return encontrada?.nombre ? `${encontrada.nombre} · Nivel ${encontrada.nivel}`
    : `No registrado (inspectoría ID ${id})`;
}

export function eventosIntegridad(gestion: any, catalogo: any[], documentos: any[] = []): any[] {
  const id = Number(gestion.expediente.idExpediente);
  const delCaso = (fila: any) => Number(fila.idExpediente) === id;
  const asignaciones = (gestion.asignaciones || []).filter(delCaso);
  const movimientos = (gestion.movimientos || []).filter(delCaso);
  const plazos = (gestion.plazos || []).filter(delCaso).slice().sort((a: any, b: any) => a.idSeguimiento - b.idSeguimiento);
  const nombre = (valor: any) => nombreInspectoria(valor, catalogo);
  const fecha = (valor: any) => valor && Number.isFinite(Date.parse(valor)) ? valor : null;
  const eventos: any[] = movimientos.map((m: any) => {
    const a = asignaciones.find((fila: any) => fila.idMovimiento === m.idMovimiento);
    const anterior = a && asignaciones.find((fila: any) => fila.idAsignacion === a.idAsignacionAnterior);
    const documento = documentos.find(d => delCaso(d) && d.idMovimientoRegistro === m.idMovimiento);
    const autora = documento && asignaciones.find((fila: any) => fila.idAsignacion === documento.idAsignacionAutora);
    const preparacion = a && ['ASIGNACION', 'REASIGNACION'].includes(a.tipoCambio);
    return {
      ...m, fechaMovimiento: fecha(m.fechaMovimiento), orden: Number(m.idMovimiento), fuente: 'Movimiento', registro: m.idMovimiento,
      origenVisual: m.origenVisual || nombre(a ? anterior?.idInspectoriaReceptora : autora?.idInspectoriaReceptora),
      destinoVisual: m.destinoVisual || nombre(a ? a.idInspectoriaReceptora : autora?.idInspectoriaReceptora),
      asignacion: a, inspectoriaAsignada: a ? nombre(a.idInspectoriaResponsable) : '',
      nota: preparacion ? 'Preparación de inspectoría; no constituye un envío.'
        : documento ? 'Versión de respuesta guardada; no constituye un envío.' : '',
      documento
    };
  });
  // Conserva incluso una asignación histórica cuyo movimiento no esté expuesto.
  for (const a of asignaciones) {
    if (movimientos.some((m: any) => m.idMovimiento === a.idMovimiento)) continue;
    const anterior = asignaciones.find((fila: any) => fila.idAsignacion === a.idAsignacionAnterior);
    eventos.push({ fechaMovimiento: fecha(a.fechaAsignacion), orden: Number(a.idMovimiento) || Number.MAX_SAFE_INTEGER,
      fuente: 'Historial de inspectorías', registro: a.idAsignacion, accion: a.tipoCambio,
      usuario: a.usuarioAsigna, observacion: a.motivoCambio,
      origenVisual: nombre(anterior?.idInspectoriaReceptora), destinoVisual: nombre(a.idInspectoriaReceptora),
      asignacion: a, inspectoriaAsignada: nombre(a.idInspectoriaResponsable),
      nota: ['ASIGNACION', 'REASIGNACION'].includes(a.tipoCambio) ? 'Preparación de inspectoría; no constituye un envío.' : '' });
  }
  plazos.forEach((p: any, index: number) => {
    // El plazo no genera movimiento. Su FK en la asignación acredita que precede a ese envío.
    // Versiones de plazo del mismo segundo conservan ID_SEGUIMIENTO, también si la anterior nunca se envió.
    const mismoInstante = plazos.filter((otro: any) => otro.fechaRegistro === p.fechaRegistro)
      .map((otro: any) => otro.idSeguimiento);
    const vinculados = asignaciones.filter((a: any) => mismoInstante.includes(a.idSeguimiento))
      .map((a: any) => Number(a.idMovimiento)).filter((n: number) => n > 0);
    eventos.push({ fechaMovimiento: fecha(p.fechaRegistro),
      orden: vinculados.length ? Math.min(...vinculados) - 0.5 : Number.MAX_SAFE_INTEGER,
      fuente: 'Historial de plazos', registro: p.idSeguimiento,
      accion: index === 0 ? 'REGISTRO DE PLAZO' : 'ACTUALIZACIÓN DE PLAZO',
      usuario: p.usuarioRegistro, observacion: `${p.fechaInicio} al ${p.fechaFin}: ${p.cantidadDias} días calendario inclusivos.`,
      origenVisual: nombre(p.idInspectoria), destinoVisual: nombre(p.idInspectoria), plazo: p,
      nota: 'Preparación del plazo; no constituye un envío.' });
  });
  // Los movimientos del mismo instante conservan ID_MOVIMIENTO. No se usan datos del personal.
  return eventos.sort((a, b) => {
    const tiempoA = a.fechaMovimiento ? Date.parse(a.fechaMovimiento) : Infinity;
    const tiempoB = b.fechaMovimiento ? Date.parse(b.fechaMovimiento) : Infinity;
    return (tiempoA === tiempoB ? 0 : tiempoA < tiempoB ? -1 : 1)
      || a.orden - b.orden || Number(a.registro) - Number(b.registro);
  });
}
