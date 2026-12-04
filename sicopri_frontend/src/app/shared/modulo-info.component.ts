import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { PrototipoService } from '../prototipo/prototipo.service';
import { moduloRol, nivelRol, roles, estados } from '../prototipo/catalogos';
import { IntegridadEstadisticaComponent } from './integridad-estadistica.component';
import { BienvenidaComponent } from './bienvenida.component';
@Component({
 selector:'app-modulo-info',standalone:true,imports:[CommonModule,RouterLink,IntegridadEstadisticaComponent,BienvenidaComponent],
 template:`<app-bienvenida *ngIf="listo && titulo === 'Inicio'" [admin]="admin" [integridad]="integridad" [nivel]="nivel" [base]="base"></app-bienvenida><app-integridad-estadistica *ngIf="listo && titulo === 'Estadística' && !admin" [integridad]="integridad" [nivel]="nivel" [base]="base"></app-integridad-estadistica><div class="registrar-page" *ngIf="titulo !== 'Inicio' && titulo !== 'Estadística'"><div class="registrar-card">
 <div class="titulo-container"><div class="titulo-icono">▤</div><div><h2>{{nombre}} — {{titulo}}</h2>
 <p>SIQRED — Sistema de Quejas, Reclamos, Denuncias e Integridad</p></div></div>
 <div class="contenido">
 <p *ngIf="error" role="alert">{{error}}</p>
 <ng-container *ngIf="titulo !== 'Manual'">
  <p>Prototipo interactivo para Prácticas Preprofesionales I de Ingeniería de Sistemas. Registra, deriva y consulta expedientes con sus PDF y trazabilidad.</p>
  <p>La ubicación del personal y la inspectoría responsable se seleccionan por separado. El cambio de vista es una herramienta de simulación; no constituye seguridad institucional.</p>
  <div class="indicadores"><article><strong>{{casos.length}}</strong>{{admin ? 'Expedientes totales' : 'Expedientes consultables en este contexto'}}</article>
   <article *ngFor="let e of indicadores"><strong>{{e.total}}</strong>{{e.nombre}}</article></div>
  <ng-container *ngIf="!admin"><p><a [routerLink]="base+'/pendientes'">Abrir pendientes y seguimiento</a></p><p><a [routerLink]="base+'/listado'">Consultar listado total</a></p>
  <p *ngIf="nivel===2"><a [routerLink]="base+'/registrar'">Registrar un documento</a></p></ng-container>
  <p *ngIf="admin">Seleccione una de las seis vistas en la cabecera para abrir QRD o Integridad. Los expedientes de ambos módulos se mantienen separados.</p>
 </ng-container>
 <ng-container *ngIf="titulo === 'Manual'">
  <h3>Recorrido en cinco minutos</h3>
  <ol><li>Abra “Herramientas de presentación” en el menú lateral y pulse “Preparar datos de presentación”. Puede repetirlo sin duplicar casos.</li>
   <li>Descargue los PDF desde las mismas herramientas. No use documentos ni datos reales.</li>
   <li>En Integridad Nivel 2, abra REGISTRAR → NUEVO DOCUMENTO. Complete datos, Núcleo → Gran Unidad → Unidad e IG responsable N3 o N4. Adjunte los PDF y guarde.</li>
   <li>Consulte el caso. En SEGUIMIENTO guarde EMPIEZA y TERMINA: el plazo cuenta ambos días. Escriba el motivo y envíe a Nivel 3.</li>
   <li>Cambie a Nivel 3. PENDIENTES se abre automáticamente. Si la responsable es N4, escriba el motivo de derivación y envíe a Nivel 4.</li>
   <li>En Nivel 4 abra el caso → DAR RESPUESTA. Complete el informe, seleccione el PDF y guarde. Puede añadir documentos o corregirlos conservando sus versiones.</li>
   <li>En DOCUMENTOS ADJUNTOS escriba las indicaciones y envíe la respuesta a N3. En N3 consulte el informe y remítalo a N2 con la confirmación de la ventana.</li>
   <li>En N2 consulte los PDF y la línea de tiempo desde SEGUIMIENTO → VER TRAZABILIDAD.</li></ol>
  <h3>QRD</h3><p>El registro nuevo se realiza en Nivel 2. Conserva edición previa al envío, consulta, plazo, derivación y respuestas N2 → N3 → N4 → N3 → N2. Seleccione un destino N3 para responder directamente allí. Los campos IG de QRD mantienen su presentación legada; el catálogo define expresamente su correspondencia.</p>
  <h3>Datos y límites</h3><p>PDF: máximo 5 originales y 5 documentos por respuesta, 10 MiB por PDF, hasta 10 versiones por documento. La consulta y la descarga son locales. F5 conserva los datos; cambiar de navegador, perfil o puerto abre otro almacenamiento.</p>
  <p>Conclusión, archivo y observaciones institucionales quedan pendientes de definición. El prototipo no resuelve expedientes reales.</p>
  <p>Restablecer pide confirmación y borra solo la base IndexedDB de esta aplicación. No borra documentos de tu computadora. Para mantener una copia, descarga los PDF antes de restablecer.</p>
  <h3>Inicio y parada</h3><p>Desde la carpeta del proyecto: scripts/iniciar-prototipo.ps1. Para detener: scripts/detener-prototipo.ps1. Solo se inicia el frontend local.</p>
 </ng-container>
 </div></div></div>`,
 styles:[`.registrar-page{padding:22px;background:#f4f7fb;min-height:80vh}.registrar-card{background:white;border:1px solid #e6eaf0;border-radius:14px;box-shadow:0 8px 28px #00000014;overflow:hidden}.titulo-container{display:flex;justify-content:center;align-items:center;gap:14px;padding:22px 30px;border-bottom:1px solid #e5e7eb}.titulo-icono{background:#0d5c3f;color:white;border-radius:50%;width:48px;height:48px;display:grid;place-items:center;font-size:23px}h2{font-size:21px;color:#16392f;margin:0}.titulo-container p{font-size:13px;color:#7a8491}.contenido{padding:26px;line-height:1.7}.indicadores{display:flex;gap:16px;flex-wrap:wrap}.indicadores article{padding:20px;border:1px solid #dce7e1;border-radius:8px;min-width:145px}.indicadores strong{display:block;font-size:30px;color:#0d5c3f}a{color:#0d5c3f;font-weight:600}li{margin-bottom:10px}`]
})
export class ModuloInfoComponent implements OnInit {
 listo=false; nombre='';titulo='';base='';nivel=2;integridad=true;admin=false;casos:any[]=[];indicadores:any[]=[];error='';
 constructor(private p:PrototipoService,private route:ActivatedRoute){}
 ngOnInit():void { this.route.data.subscribe(async d=>{
  this.listo=false;
  try {
   this.titulo=d['titulo']||'Inicio';const c=await this.p.actualizarContexto();
   this.nombre=roles.find(r=>r.idRole===c.rol)?.name||'';this.nivel=nivelRol(c.rol);this.admin=c.rol===1;this.integridad=moduloRol(c.rol)==='INTEGRIDAD';
   this.base=this.integridad?'/pages/integridad':'/pages/qrd'+this.nivel;this.listo=true;
   if(this.admin){const r=await this.p.motor.ejecutar('GET','/prototipo/resumen');this.casos=Array(r.total);this.indicadores=[{nombre:'Integridad',total:r.integridad},{nombre:'QRD',total:r.qrd}];}
   else {const rows=await this.p.motor.ejecutar('GET',this.integridad?'/integridad/bandeja?vista=listado':'/expedientes');
    this.casos=rows.map((r:any)=>r.expediente||r);this.indicadores=this.integridad ? [...new Set(rows.map((r:any)=>r.faseRespuesta))].map(fase=>({nombre: String(fase),total: rows.filter((r:any)=>r.faseRespuesta===fase).length})) : estados.map(e=>({nombre:e.nombre,total:this.casos.filter(r=>r.idEstado===e.idEstado).length})).filter(e=>e.total>0);}
  }catch(e:any){this.error=e.message;}
 });}
}
