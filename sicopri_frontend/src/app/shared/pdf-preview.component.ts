import { Component, Input, SecurityContext } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PdfViewerModule } from 'ng2-pdf-viewer';

/** Visor común local: dibuja páginas y confirma carga sin depender del plugin PDF del navegador. */
@Component({
  selector: 'app-pdf-preview', standalone: true, imports: [CommonModule, PdfViewerModule],
  template: `<section class="pdf-preview" aria-label="Visor PDF">
    <p role="status">{{ error || (paginas ? paginas + ' página(s) del PDF cargadas' : 'Cargando PDF…') }}</p>
    <p *ngIf="url"><a [href]="url" download="documento.pdf">Descargar PDF</a></p>
    <pdf-viewer *ngIf="url" [src]="url" [render-text]="true" [original-size]="false"
      [show-all]="true" [c-maps-url]="'assets/pdfjs/cmaps/'"
      (after-load-complete)="paginas=$event.numPages" (error)="error='No se pudo representar el PDF.'"
      style="display:block;width:100%;height:560px"></pdf-viewer>
  </section>`,
  styles: [`.pdf-preview{background:#eef1f4;border:1px solid #d9dfe4;min-height:580px}.pdf-preview p{padding:8px 14px;margin:0;font-size:12px}`]
})
export class PdfPreviewComponent {
  url=''; paginas=0; error='';
  constructor(private sanitizer: DomSanitizer) {(window as any).pdfWorkerSrc=new URL('assets/pdfjs/pdf.worker.min.js',document.baseURI).href;}
  @Input() set src(value: string | SafeResourceUrl | null) {
    const local = typeof value === 'string' ? value : this.sanitizer.sanitize(SecurityContext.RESOURCE_URL,value)||'';
    this.url = local.startsWith('blob:') ? local : '';
    this.paginas=0;this.error=local && !this.url ? 'El visor admite únicamente documentos locales.' : '';
  }
}
