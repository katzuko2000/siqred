export const NOMBRE_DB = 'siqred-prototipo-interactivo-v1';
export interface EstadoLocal {
  version: number; secuencia: number; preparado: boolean;
  presentacion?: number;
  contexto: { rol: number; inspectorias: Record<number, number> };
  casos: any[];
}
export const estadoVacio = (): EstadoLocal => ({ version: 1, secuencia: 0, preparado: false,
  contexto: { rol: 2, inspectorias: { 2: 2, 3: 31, 4: 411 } }, casos: [] });

/** Solo esta base, con dos almacenes: metadatos y Blob. No utiliza localStorage. */
export class PersistenciaPrototipo {
  private db?: Promise<IDBDatabase>;
  abrir(): Promise<IDBDatabase> {
    return this.db ||= new Promise((resolve, reject) => {
      const req = indexedDB.open(NOMBRE_DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore('estado'); req.result.createObjectStore('pdf'); };
      req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
      req.onerror = () => reject(new Error('No se pudo abrir el almacenamiento local. Habilite IndexedDB en este navegador.'));
      req.onblocked = () => reject(new Error('Cierre las otras pestañas del prototipo y vuelva a abrirlo.'));
    });
  }
  async leer(): Promise<EstadoLocal> {
    const db = await this.abrir();
    return new Promise((resolve, reject) => {
      const r = db.transaction('estado').objectStore('estado').get('principal');
      r.onsuccess = () => resolve(r.result || estadoVacio()); r.onerror = () => reject(r.error);
    });
  }
  async pdf(id: number): Promise<Blob> {
    const db = await this.abrir();
    return new Promise((resolve, reject) => {
      const r = db.transaction('pdf').objectStore('pdf').get(id);
      r.onsuccess = () => r.result ? resolve(r.result) : reject(new Error('Este PDF no está disponible en el navegador.'));
      r.onerror = () => reject(r.error);
    });
  }
  async guardar(estado: EstadoLocal, archivos: Map<number, Blob>, reiniciar = false): Promise<void> {
    const db = await this.abrir();
    return new Promise((resolve, reject) => {
      const t = db.transaction(['estado', 'pdf'], 'readwrite');
      if (reiniciar) { t.objectStore('pdf').clear(); t.objectStore('estado').clear(); }
      else if (estado.presentacion === 2) {
        const anterior = t.objectStore('estado').get('principal');
        anterior.onsuccess = () => {
          if (!anterior.result || anterior.result.presentacion === 2) return;
          t.objectStore('estado').put(anterior.result, 'antes-presentacion-v2');
        };
        // Copia recuperable de los ejemplos que cambia esta actualización visual.
        archivos.forEach((_blob, id) => {
          const previo = t.objectStore('pdf').get(id);
          previo.onsuccess = () => { if (previo.result) t.objectStore('pdf').put(previo.result, 'antes-presentacion-v2:' + id); };
        });
      }
      t.objectStore('estado').put(estado, 'principal');
      archivos.forEach((blob, id) => t.objectStore('pdf').put(blob, id));
      t.oncomplete = () => resolve();
      t.onabort = () => reject(new Error(t.error?.name === 'QuotaExceededError'
        ? 'El navegador no tiene espacio suficiente. No se guardó ningún cambio.' : 'No se pudo guardar. Los datos anteriores se conservan.'));
      t.onerror = () => { /* onabort comunica el resultado de toda la transacción. */ };
    });
  }
}
