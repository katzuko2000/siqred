/** Catálogos sintéticos. Las relaciones son explícitas y no expresan competencia real. */
export const nucleos = ['Alfa', 'Beta', 'Gamma'].map((nombre, i) => ({
  idNucleo: String(i + 1), nombre: `Núcleo ${nombre}`, acronimo: `NUC-${i + 1}`, estadoRegistro: 'S'
}));
export const brigadas = nucleos.flatMap(n => [1, 2].map(j => ({
  idBrigada: `${n.idNucleo}${j}`, idNucleo: n.idNucleo,
  nombre: `Gran Unidad ${n.idNucleo}-${j}`, acronimo: `GU-${n.idNucleo}${j}`, estadoRegistro: 'S'
})));
export const unidades = brigadas.flatMap(b => [1, 2].map(j => ({
  idUnidad: `${b.idBrigada}${j}`, idBrigada: b.idBrigada, idNucleo: b.idNucleo,
  nombre: `Unidad ${b.idBrigada}-${j}`, acronimo: `U-${b.idBrigada}${j}`,
  guarnicion: `Guarnición ${b.idNucleo}`, estadoRegistro: 'S'
})));
const ig = (id: number, nombre: string, nivel: number, padre: number | null, nucleo: string | null, brigada: string | null = null) => ({
  idInspectoria: id, codigo: `IG-${id}`, codigoOficial: null, nombre, acronimo: `IG-${id}`,
  nivel, idInspectoriaPadre: padre, idNucleo: nucleo, idBrigada: brigada, activo: 'S',
  origenDatos: 'CATÁLOGO ACADÉMICO', referenciaBrigadaPendiente: false
});
export const inspectorias = [ig(2, 'Inspectoría General del Ejército — Nivel 2', 2, null, null),
  ...nucleos.flatMap(n => [ig(30 + Number(n.idNucleo), `Inspectoría ${n.idNucleo} — Nivel 3`, 3, 2, n.idNucleo),
    ...brigadas.filter(b => b.idNucleo === n.idNucleo).map(b =>
      ig(400 + Number(b.idBrigada), `Inspectoría ${b.idBrigada} — Nivel 4`, 4, 30 + Number(n.idNucleo), n.idNucleo, b.idBrigada))])];
export const roles = [
  { idRole: 1, name: 'Administrador de presentación' },
  ...[2, 3, 4].flatMap((n, i) => [
    { idRole: i * 2 + 2, name: `Integridad — Nivel ${n}` },
    { idRole: i * 2 + 3, name: `QRD — Nivel ${n}` }
  ])
];
export const tiposDocumento = ['SOLICITUD', 'OFICIO', 'INFORME', 'MEMORANDO', 'CARTA', 'OTROS'].map((nombre, i) => ({ idTipoDocumento: i + 1, nombre }));
export const tiposExpediente = ['DENUNCIA', 'QUEJA', 'RECLAMO'].map((nombre, i) => ({ idTipoExpediente: i + 1, nombre }));
export const estados = [
  { idEstado: 1, nombre: 'REGISTRADO' }, { idEstado: 2, nombre: 'PENDIENTE' },
  { idEstado: 3, nombre: 'OBSERVADO' }, { idEstado: 11, nombre: 'RESPUESTA RECIBIDA EN N3' },
  { idEstado: 13, nombre: 'RESPUESTA RECIBIDA EN N2' }
];
export const nivelRol = (rol: number) => rol <= 3 ? 2 : rol <= 5 ? 3 : 4;
export const moduloRol = (rol: number) => [2, 4, 6].includes(rol) ? 'INTEGRIDAD' : 'QRD';
export const rutaRol = (rol: number) => rol === 1 ? '/pages/home' :
  `${moduloRol(rol) === 'INTEGRIDAD' ? '/pages/integridad' : '/pages/qrd' + nivelRol(rol)}/pendientes`;
