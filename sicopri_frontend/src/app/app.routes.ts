import { LoginComponent } from './acceso/login.component';
import { accesoGuard } from './acceso/sesion';
import { Routes, Router } from '@angular/router';
import { Component, inject } from '@angular/core';
import { LayoutComponent } from './pages/layout/layout.component';
import { PrototipoService } from './prototipo/prototipo.service';
import { rutaRol } from './prototipo/catalogos';
@Component({standalone:true,template:''})
export class CambioContextoComponent {}
const inicio = () => inject(Router).parseUrl(rutaRol(inject(PrototipoService).contexto?.rol || 2));
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'prototipo-cambio', component: CambioContextoComponent },
  { path: 'login', component: LoginComponent },
  { path: 'pages', component: LayoutComponent, canActivate:[accesoGuard], canActivateChild:[accesoGuard], loadChildren: () => import('./pages/pages.routes').then(x => x.pagesRoutes) },
  { path: '**', redirectTo: '' }
];
