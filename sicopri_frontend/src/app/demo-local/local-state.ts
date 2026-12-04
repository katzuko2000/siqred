export const localState = { enabled: true, write: true, version: 'PROTOTIPO INTERACTIVO' };
export function localCanWrite(expediente?: any): boolean {
  return !expediente || (/^(SIQRED|FICTICIO)-/.test(String(expediente.cinv || '')) && Number(expediente.idEstado) === 1);
}
