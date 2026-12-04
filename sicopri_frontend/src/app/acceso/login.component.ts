import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PrototipoService } from '../prototipo/prototipo.service';
import { moduloRol, nivelRol } from '../prototipo/catalogos';
import { abrirSesion } from './sesion';
@Component({selector:'app-login',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./login.component.html',styleUrl:'./login.component.css'})
export class LoginComponent {
 usuario='';clave='';codigo='';error='';errorCodigo='';mostrar=false;ayuda=false;ocupado=false;
 @ViewChild('verificacion',{static:true}) verificacion!:ElementRef<HTMLDialogElement>;
 @ViewChild('otp',{static:true}) otp!:ElementRef<HTMLInputElement>;
 constructor(private router:Router,private p:PrototipoService){}
 iniciar(){this.error='';if(this.usuario.trim().toLowerCase()!=='presentador'||this.clave!=='SIQRED2026'){this.error='Utiliza las credenciales de presentación indicadas debajo del formulario.';return;}this.clave='';this.codigo='';this.errorCodigo='';this.verificacion.nativeElement.showModal();this.otp.nativeElement.focus();}
 limpiarCodigo(){this.codigo=this.codigo.replace(/\D/g,'').slice(0,6);this.errorCodigo='';}
 cancelar(){this.verificacion.nativeElement.close();this.codigo='';this.errorCodigo='';}
 async verificar(){if(this.ocupado)return;if(!/^\d{6}$/.test(this.codigo)){this.errorCodigo='Introduce los seis dígitos del código.';return;}if(this.codigo!=='123456'){this.errorCodigo='Código incorrecto. Para la presentación utiliza 123456.';return;}this.ocupado=true;try{const c=await this.p.actualizarContexto();abrirSesion();this.verificacion.nativeElement.close();this.codigo='';const base=c.rol===1?'/pages/home':(moduloRol(c.rol)==='INTEGRIDAD'?'/pages/integridad/inicio':'/pages/qrd'+nivelRol(c.rol)+'/inicio');await this.router.navigateByUrl(base);}catch(e:any){this.errorCodigo='No se pudo abrir la sesión. Inténtalo otra vez.';}finally{this.ocupado=false;}}
}
