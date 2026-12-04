export interface BandejaPendiente { vista: string; tramite: string; }
export function bandejasPendientes(rol: number): BandejaPendiente[] {
  if (rol === 4) return [
    { vista: 'correcciones', tramite: 'Documento observado por subsanar' },
    { vista: 'pendientes', tramite: 'Denuncia recibida de Nivel 2' },
    { vista: 'respuestas-n4-recibidas', tramite: 'Respuesta de Nivel 4 por revisar' },
    { vista: 'observaciones-recibidas', tramite: 'Observación de Nivel 2 por subsanar' }
  ];
  if (rol === 6) return [{ vista: 'correcciones', tramite: 'Respuesta observada por subsanar' },{ vista: 'pendientes', tramite: 'Derivación de Nivel 3 por atender' }];
  if (rol === 2) return [
    { vista: 'pendientes', tramite: 'Registro pendiente de envío' },
    { vista: 'correcciones', tramite: 'Documento inicial observado por Nivel 3' },
    // Los enviados a N3/N4 se consultan en Listado total; aquí solo requieren atención las respuestas recibidas.
    { vista: 'respuestas-recibidas', tramite: 'Respuesta de Nivel 3 por revisar' },
    { vista: 'remisiones-recibidas', tramite: 'Informe de Nivel 4 remitido por revisar' }
  ];
  return [];
}
// Une únicamente bandejas de pendientes autorizadas por el backend. Si un caso
// cambió entre consultas, conserva su asignación más reciente y una sola fila.
export function unirPendientes(bandejas: BandejaPendiente[], grupos: any[][]): any[] {
  const filas = new Map<number, any>();
  grupos.forEach((grupo, i) => (grupo || []).forEach(g => {
    const id = g.expediente?.idExpediente;
    if (!id) return;
    const anterior = filas.get(id);
    if (!anterior || Number(g.asignacion?.versionAsignacion || 0) >= Number(anterior.asignacion?.versionAsignacion || 0)) {
      filas.set(id, { ...g, tramitePendiente: bandejas[i].tramite });
    }
  }));
  return Array.from(filas.values());
}
