/** Documento ASCII autocontenido, sin nombres personales ni hechos reales. */
export function pdfPresentacion(titulo = 'DOCUMENTO DE REFERENCIA'): Blob {
  const limpio = titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 -]/g, '');
  const contenido = `BT /F1 20 Tf 50 770 Td (SIQRED - PROTOTIPO INTERACTIVO) Tj 0 -45 Td /F1 15 Tf (${limpio}) Tj 0 -40 Td /F1 12 Tf (Documento de referencia para presentacion.) Tj 0 -25 Td (Registro, seguimiento y consulta de expedientes.) Tj 0 -25 Td (SIQRED - Practicas Preprofesionales I.) Tj ET`;
  const objetos = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objetos.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([pdf], { type: 'application/pdf' });
}
