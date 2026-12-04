import { EstadoLocal } from './persistencia';
import { pdfPresentacion } from './pdf-presentacion';

/** Ajuste de rotulación; conserva los ID y relaciones que sostienen el flujo. */
export function textoPresentacion(texto: string): string {
  return texto
    .replace(/^FICTICIO-/i, 'SIQRED-').replace(/DEMO-RECON-/gi, 'DOC-')
    .replace(/DEMO-IG-/gi, 'IG-').replace(/\bDEMO-/gi, 'REF-')
    .replace(/\bFICTICIO:\s*/g, '').replace(/presentador\.ficticio/g, 'presentador')
    .replace(/Caso completamente ficticio: /g, 'Expediente: ')
    .replace(/\. Sin personas ni hechos reales\./g, '.')
    .replace(/Ejercicio académico sin hechos reales\./g, 'Documentación registrada para su atención.')
    .replace(/Solo para exposición académica\./g, 'Documentación de referencia del expediente.')
    .replace(/\bde demostración /gi, '').replace(/\bdemostración\b/gi, 'presentación')
    .replace(/— simulación N2/g, '— Nivel 2')
    .replace(/-fictici[oa](?=\.pdf)/gi, '')
    .replace(/\s+fictici[oa]s?\b/gi, '').replace(/\bfictici[oa]s?\s*/gi, '')
    .replace(/\bdemo\b/gi, 'presentación');
}

const recorrer = (valor: any): any => typeof valor === 'string' ? textoPresentacion(valor)
  : Array.isArray(valor) ? valor.map(recorrer)
  : valor && typeof valor === 'object' ? Object.fromEntries(Object.entries(valor).map(([k,v]) =>
      [k, ['idOperacion', 'escenario'].includes(k) ? v : recorrer(v)])) : valor;

// Huellas de los dos PDF de referencia entregados con la primera versión.
const ejemplosAnteriores = new Set([
  '7b98e384a73084af7e716c385fcba9d2234aba121ffc9194660681fa135c1741',
  '37a2d45d93495b8a22fddb3073a850ebce33efe04a729ca1ba4efd77f42ead0e'
]);

export async function actualizarPresentacion(estado: EstadoLocal, leerPdf: (id: number) => Promise<Blob>): Promise<Map<number, Blob>> {
  const nuevos = new Map<number, Blob>();
  if (estado.presentacion === 2) return nuevos;
  for (const c of estado.casos) {
    const documentos = [...c.archivos, ...c.respuestas.flatMap((r: any) => r.documentos.flatMap((f: any) => f.versiones))];
    for (const d of documentos) {
      const blob = await leerPdf(d.idArchivo);
      // No se reescriben PDF aportados por el usuario. Solo nuestros ejemplos reconocidos.
      if (blob.size > 100000) continue;
      const contenido = await blob.text();
      const generado = contenido.includes('(Caso completamente ficticio para exposicion academica.)')
        && contenido.includes('(SIQRED - PROTOTIPO INTERACTIVO)');
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())))
        .map(n => n.toString(16).padStart(2, '0')).join('');
      if (!generado && !ejemplosAnteriores.has(hash)) continue;
      const titulo = generado ? /\/F1 15 Tf \(([^)]*)\)/.exec(contenido)?.[1] : d.nombreDocumento;
      const actualizado = pdfPresentacion(textoPresentacion(titulo || (/informe/i.test(d.nombreArchivo) ? 'INFORME' : 'DENUNCIA')));
      nuevos.set(d.idArchivo, actualizado); d.tamano = actualizado.size; d.tamanio = actualizado.size;
    }
  }
  estado.casos = recorrer(estado.casos);
  estado.presentacion = 2;
  return nuevos;
}
