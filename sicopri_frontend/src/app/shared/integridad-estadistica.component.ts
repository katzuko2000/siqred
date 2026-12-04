import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PrototipoService } from '../prototipo/prototipo.service';
@Component({selector:'app-integridad-estadistica',standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'./integridad-estadistica.component.html',styleUrl:'./integridad-estadistica.component.css'})
export class IntegridadEstadisticaComponent implements OnInit {
 @Input() integridad=true; @Input() nivel=2; @Input() base='/pages/integridad';
 get modulo(){return this.integridad?'Integridad':'QRD';}
 rows:any[]=[]; filtered:any[]=[]; desde='';hasta='';error=''; loading=true; updated=new Date(); groups:any[]=[]; levels:any[]=[]; months:any[]=[];
 constructor(private p:PrototipoService){}
 async ngOnInit(){try{const rows=await this.p.motor.ejecutar('GET',this.integridad?'/integridad/bandeja?vista=listado':'/expedientes');this.rows=rows.map((r:any)=>r.expediente?r:{expediente:r});this.apply();}catch(e:any){this.error=e.message;}finally{this.loading=false;}}
 apply(){this.filtered=this.rows.filter(r=>{const d=String(r.expediente.fechaRegistro||'').slice(0,10);return (!this.desde||d>=this.desde)&&(!this.hasta||d<=this.hasta);});
 const definitions=[['Por enviar','#64748b',(r:any)=>r.expediente.idEstado===1],['En atención','#2584c5',(r:any)=>r.expediente.idEstado!==1&&r.expediente.nivelActual!==2],['Respuestas en Nivel 2','#0d7654',(r:any)=>r.expediente.idEstado!==1&&r.expediente.nivelActual===2]];
 this.groups=definitions.map(([label,color,fn])=>({label,color,total:this.filtered.filter(fn as any).length}));
 this.levels=[2,3,4].map(n=>({label:'Nivel '+n,total:this.filtered.filter(r=>r.expediente.nivelActual===n).length}));
 const now=new Date();this.months=Array.from({length:6},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-5+i,1);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return {label:d.toLocaleDateString('es-PE',{month:'short',year:'2-digit'}),total:this.filtered.filter(r=>String(r.expediente.fechaRegistro||'').startsWith(key)).length};});this.updated=new Date();}
 get total(){return this.filtered.length;} get received(){return this.groups[2]?.total||0;} get coverage(){return this.total?Math.round(this.received/this.total*100):0;}
 get gradient(){let a=0;return 'conic-gradient('+this.groups.map(g=>{const start=a;a+=this.total?g.total/this.total*100:0;return g.color+' '+start+'% '+a+'%';}).join(',')+')';}
 percent(n:number){return this.total?Math.round(n/this.total*100):0;}
 height(n:number){const max=Math.max(1,...this.months.map(m=>m.total));return n/max*100;}
 reset(){this.desde='';this.hasta='';this.apply();}
 exportCsv(){const lines=[['Indicador','Total'],['Expedientes',this.total],...this.groups.map(g=>[g.label,g.total]),...this.levels.map(g=>[g.label,g.total])];const b=new Blob(['\uFEFF'+lines.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='SIQRED-estadistica-'+this.modulo.toLowerCase()+'-nivel-'+this.nivel+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
}
