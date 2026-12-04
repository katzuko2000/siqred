import { cerrarSesion } from '../../acceso/sesion';
import { PdfPreviewComponent } from '../../shared/pdf-preview.component';
import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MaterialModule } from '../../material/material.module';
import { FooterComponent } from '../footer/footer.component';
import { PrototipoService } from '../../prototipo/prototipo.service';
import { roles, rutaRol } from '../../prototipo/catalogos';
import { pdfPresentacion } from '../../prototipo/pdf-presentacion';
import Swal from 'sweetalert2';
@Component({ selector: 'app-layout', standalone: true,
  imports: [PdfPreviewComponent, CommonModule, FormsModule, MaterialModule, RouterLink, RouterLinkActive, RouterOutlet, FooterComponent],
  templateUrl: './layout.component.html', styleUrls: ['./layout.component.css'] })
export class LayoutComponent implements OnInit, OnDestroy {
  pdfConsultaUrl: string | null = null;
  @HostListener("window:siqred-preview-pdf", ["$event"]) abrirPdf(event: Event): void {
    const url = (event as CustomEvent).detail;
    if (typeof url !== "string" || !url.startsWith("blob:")) return;
    this.cerrarPdf(); this.pdfConsultaUrl = url;
  }
  cerrarPdf(): void { if (this.pdfConsultaUrl) URL.revokeObjectURL(this.pdfConsultaUrl); this.pdfConsultaUrl = null; }
  ngOnDestroy(): void { this.cerrarPdf(); }
  menus: any[] = []; rolActivoId = 2; roleNameActivo = ''; username = 'Presentador';
  esAdministrador = true; selectedMenu = ''; rolesVista = roles.map(r => ({ id: r.idRole, nombre: r.name }));
  contexto: any; ocupado = false;
  constructor(public p: PrototipoService, private router: Router) {}
  async ngOnInit(): Promise<void> { await this.cargar(); }
  async cargar(): Promise<void> {
    this.contexto = await this.p.actualizarContexto(); this.rolActivoId = this.contexto.rol;
    this.roleNameActivo = roles.find(r => r.idRole === this.rolActivoId)?.name || '';
    this.menus = await this.p.motor.ejecutar('POST', '/menus/user');
  }
  private async refrescar(): Promise<void> {
    await this.cargar();
    // Desmontar vistas evita mantener borradores y PDF del contexto anterior.
    await this.router.navigateByUrl('/prototipo-cambio', { skipLocationChange: true });
    await this.router.navigateByUrl(rutaRol(this.rolActivoId));
  }
  async cambiarVistaRol(id: number): Promise<void> {
    if (this.ocupado) return; this.ocupado = true;
    try { await this.p.motor.ejecutar('PUT', '/users/active-role/' + id); window.dispatchEvent(new Event('siqred-demo-context-changing')); await this.refrescar(); }
    finally { this.ocupado = false; }
  }
  async cambiarInspectoria(id: number): Promise<void> {
    if (this.ocupado) return; this.ocupado = true;
    try { await this.p.motor.ejecutar('PUT', '/prototipo/contexto', { idInspectoria: Number(id) }); window.dispatchEvent(new Event('siqred-demo-context-changing')); await this.refrescar(); }
    finally { this.ocupado = false; }
  }
  async salir(): Promise<void> { this.cerrarPdf(); cerrarSesion(); await this.router.navigateByUrl('/login'); }
  getMenuUrl(m: any): string { return m.url; }
  selectMenu(url: string): void { this.selectedMenu = url; }
  trackByMenuId(_i: number, m: any): number { return m.idMenu; }
  async preparar(): Promise<void> {
    if (this.ocupado) return; this.ocupado = true;
    try { const r = await this.p.motor.ejecutar('POST', '/prototipo/preparar'); await this.refrescar();
      await Swal.fire({ icon: 'success', title: 'Datos de presentación preparados', text: r.agregados + ' casos añadidos. ' + r.total + ' expedientes en total. Los escenarios existentes se conservan sin duplicados.', confirmButtonColor: '#176b49' });
    } catch (e: any) { await Swal.fire('No se pudo preparar', e.message, 'error'); }
    finally { this.ocupado = false; }
  }
  async restablecer(): Promise<void> {
    if (this.ocupado) return;
    const r = await Swal.fire({ icon: 'warning', title: '¿Restablecer datos del prototipo?',
      text: 'Se borrarán únicamente expedientes, PDF y preferencias guardados por este prototipo en este navegador. Los archivos de tu computadora se conservan.',
      showCancelButton: true, confirmButtonText: 'Sí, restablecer', cancelButtonText: 'Cancelar', confirmButtonColor: '#a52d33' });
    if (!r.isConfirmed) return;
    this.ocupado = true;
    try { await this.p.motor.ejecutar('POST', '/prototipo/restablecer', { confirmado: true }); window.dispatchEvent(new Event('siqred-demo-context-changing')); await this.refrescar();
      await Swal.fire('Datos restablecidos', 'Puede registrar casos nuevos o preparar los escenarios de presentación.', 'success'); }
    catch (e: any) { await Swal.fire('No se pudo restablecer', e.message, 'error'); }
    finally { this.ocupado = false; }
  }
  descargarEjemplo(tipo: string): void {
    const url = URL.createObjectURL(pdfPresentacion(tipo)); const a = document.createElement('a');
    a.href = url; a.download = tipo === 'INFORME' ? 'informe.pdf' : 'denuncia.pdf'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
