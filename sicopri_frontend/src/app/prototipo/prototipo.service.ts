import { Injectable } from '@angular/core';
import { HttpBackend, HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { catchError, defer, map, Observable, throwError } from 'rxjs';
import { MotorLocal } from './motor-local';
@Injectable({ providedIn: 'root' })
export class PrototipoService {
  readonly motor = new MotorLocal();
  contexto: any;
  async iniciar(): Promise<void> {
    try { this.contexto = await this.motor.ejecutar('GET', '/prototipo/iniciar'); }
    catch (e) { document.body.textContent = 'No se pudo abrir el almacenamiento del prototipo. Use una ventana normal con IndexedDB habilitado. No se borró información.'; throw e; }
  }
  async actualizarContexto(): Promise<any> { return this.contexto = await this.motor.ejecutar('GET', '/prototipo/contexto'); }
}
/** Sustituye el transporte completo: jamás invoca fetch, XHR ni una API. */
@Injectable()
export class AdaptadorLocal extends HttpBackend {
  constructor(private prototipo: PrototipoService) { super(); }
  override handle(req: HttpRequest<any>): Observable<HttpEvent<any>> {
    return defer(() => this.prototipo.motor.ejecutar(req.method, req.urlWithParams, req.body)).pipe(
      map(body => new HttpResponse({ status: 200, body, url: req.url })),
      catchError(e => throwError(() => new HttpErrorResponse({ status: 422, error: { message: e.message || 'No se pudo completar la operación local.' }, url: req.url })))
    );
  }
}
