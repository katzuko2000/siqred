import { prepararAvisoEnvioIntegridad } from '../confirmacion-envio_integridad';
import { Component, Input, Output, EventEmitter, OnDestroy, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { IntegridadService } from '../../../services/expediente_integridad.service';

@Component({ selector: 'app-revision-inicial-integridad', standalone: true, imports: [CommonModule, FormsModule],
 template: `
 <p class="aviso" *ngIf="gestion.observacionOriginal"><strong>{{ gestion.observacionOriginal.nombre }}</strong><br>{{ gestion.observacionOriginal.motivo }}</p>
 <p role="alert" class="error" *ngIf="error">{{ error }}</p><p role="status" *ngIf="mensaje">{{ mensaje }}</p>
 <fieldset [disabled]="ocupado || !!pendiente">
   <label *ngIf="gestion.puedeObservarOriginal">DOCUMENTO A OBSERVAR
     <select [(ngModel)]="idArchivo"><option [ngValue]="null">Documento faltante</option><option *ngFor="let a of archivos" [ngValue]="a.idArchivo">{{ a.nombreArchivo }} · ID {{ a.idArchivo }}</option></select>
   </label>
   <label>MOTIVO / CORRECCIÓN REQUERIDA *<textarea [(ngModel)]="motivo" maxlength="500" rows="4"></textarea></label>
   <label *ngIf="gestion.puedeSubsanarOriginal">PDF CORREGIDO O FALTANTE *<input type="file" accept="application/pdf,.pdf" (change)="elegir($event)"></label>
   <label class="confirmar"><input type="checkbox" [(ngModel)]="confirmado"> Confirmo la operación sobre el documento indicado.</label>
 </fieldset>
 <p *ngIf="gestion.puedeSubsanarOriginal">El PDF anterior se conserva. Guarde la subsanación y luego reenvíe el expediente.</p>
 <div class="acciones">
   <button type="button" (click)="cerrar.emit()" [disabled]="ocupado">CERRAR</button>
   <button type="button" *ngIf="pendiente" (click)="ejecutar(pendiente.tipo)" [disabled]="ocupado">REINTENTAR MISMA OPERACIÓN</button>
   <button type="button" *ngIf="gestion.puedeObservarOriginal" (click)="ejecutar('observar')" [disabled]="!valido">OBSERVAR Y DEVOLVER A NIVEL {{ gestion.nivelDevolucionOriginal }}</button>
   <button type="button" *ngIf="gestion.puedeSubsanarOriginal" (click)="ejecutar('subsanar')" [disabled]="!valido || !archivo">GUARDAR SUBSANACIÓN</button>
   <button type="button" *ngIf="gestion.puedeReenviarOriginal" (click)="ejecutar('reenviar')" [disabled]="!valido">REENVIAR A NIVEL {{ gestion.nivelReenvioOriginal }}</button>
 </div>`,
 styles: [`:host{display:block;padding:24px;color:#34443d}fieldset{border:0;padding:0;margin:0}label{display:block;font-weight:700;font-size:13px;margin:16px 0}select,textarea,input[type=file]{display:block;width:100%;box-sizing:border-box;padding:12px;margin-top:8px;border:1px solid #c8d5cf;border-radius:7px;font:inherit;background:#fff}.confirmar{font-weight:400}.acciones{display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:20px}button{border:0;border-radius:6px;padding:13px 18px;background:#17694e;color:white;font-weight:700;cursor:pointer}button:disabled{opacity:.5;cursor:default}.error{color:#a22919}.aviso{background:#fff8e7;border:1px solid #ead59d;border-radius:8px;padding:16px;white-space:pre-wrap}`]
})
export class RevisionInicialIntegridadComponent implements OnDestroy, OnChanges {
 @Input() gestion: any; @Input() archivos: any[] = [];
 @Output() actualizado = new EventEmitter<void>(); @Output() cerrar = new EventEmitter<void>();
 idArchivo: number | null = null; motivo = ''; confirmado = false; archivo: File | null = null; ocupado = false; error = ''; mensaje = '';
 pendiente: { tipo: string; body: any; archivo: File | null } | null = null;
 private cancelar = new Subject<void>(); private ambito = '';
 constructor(private api: IntegridadService) {}
 get valido(): boolean { return !this.ocupado && !this.pendiente && this.confirmado && !!this.motivo.trim() && new TextEncoder().encode(this.motivo.trim()).length <= 500; }
 ngOnChanges(): void {
  const key = `${this.gestion?.expediente?.idExpediente}:${this.gestion?.asignacion?.idAsignacion}`;
  if(key !== this.ambito){this.cancelar.next();this.ambito=key;this.pendiente=null;this.ocupado=false;this.motivo='';this.archivo=null;this.confirmado=false;this.error='';this.idArchivo=null;}
 }
 ngOnDestroy(): void { this.cancelar.next(); this.cancelar.complete(); }
 elegir(event: Event): void { const input=event.target as HTMLInputElement;const f=input.files?.[0];this.archivo=null;this.error='';if(f&&/\.pdf$/i.test(f.name)&&f.size>0&&f.size<=10485760)this.archivo=f;else{input.value='';this.error='Seleccione un PDF de hasta 10 MiB.';} }
 ejecutar(tipo: string): void {
  if(this.ocupado || (!this.pendiente && !this.valido))return;
  const permission: Record<string,string>={observar:'puedeObservarOriginal',subsanar:'puedeSubsanarOriginal',reenviar:'puedeReenviarOriginal'};
  if(!this.gestion?.[permission[tipo]] || (tipo==='subsanar'&&!this.archivo&&!this.pendiente?.archivo))return;
  if(!this.pendiente)this.pendiente={tipo,archivo:this.archivo,body:{idAsignacionEsperada:this.gestion.asignacion.idAsignacion,idArchivo:tipo==='observar'?this.idArchivo:this.gestion.observacionOriginal?.idArchivo || null,motivo:this.motivo.trim(),idOperacion:crypto.randomUUID()}};
  const p=this.pendiente;this.ocupado=true;this.error='';
  const confirmarEnvio = prepararAvisoEnvioIntegridad(this.gestion.expediente.cinv, this.gestion.expediente.nivelActual, tipo === 'observar' ? this.gestion.nivelDevolucionOriginal : this.gestion.nivelReenvioOriginal, tipo === 'observar');
  this.api.revisionInicial(this.gestion.expediente.idExpediente,p.tipo,p.body,p.archivo).pipe(takeUntil(this.cancelar)).subscribe({
   next:()=>{if(tipo!=='subsanar')confirmarEnvio();this.ocupado=false;this.pendiente=null;this.confirmado=false;this.motivo='';this.archivo=null;this.actualizado.emit();if(tipo!=='subsanar')this.cerrar.emit();else this.mensaje='Subsanación guardada. Ya puede reenviar el expediente.';},
   error:e=>{this.ocupado=false;if(e.status>=400&&e.status<500)this.pendiente=null;this.error=e.error?.message || 'Resultado no confirmado. Puede reintentar la misma operación.';}
  });
 }
}
