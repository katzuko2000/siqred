import { Routes, Router } from '@angular/router';
import { Component, inject } from '@angular/core';
import { LayoutComponent } from './pages/layout/layout.component';
import { PrototipoService } from './prototipo/prototipo.service';
import { rutaRol } from './prototipo/catalogos';
@Component({standalone:true,template:''})
export class CambioContextoComponent {}
const inicio = () => inject(Router).parseUrl(rutaRol(inject(PrototipoService).contexto?.rol || 2));
export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [inicio], children: [] },
  { path: 'prototipo-cambio', component: CambioContextoComponent },
  { path: 'login', redirectTo: '', pathMatch: 'full' },
  { path: 'pages', component: LayoutComponent, loadChildren: () => import('./pages/pages.routes').then(x => x.pagesRoutes) },
  { path: '**', redirectTo: '' }
];
