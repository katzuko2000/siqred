import { AdministracionComponent } from '../shared/administracion.component';
import { Routes } from '@angular/router';
import { certGuard } from '../guard/cert.guard';
import { ModuloInfoComponent } from '../shared/modulo-info.component';
import { RegistrarComponent } from './qrd2-total/registrar/registrar.component';
import { PendientesComponent } from './qrd2-total/pendiente-qrd/pendientes.component';
import { ListadoTotalComponent } from './qrd2-total/listado-total/listado-total.component';
import { RegistroQrd3Component } from './qrd-nivel3-total/registro-qrd3/registro-qrd3.component';
import { PendientesQrd3Component } from './qrd-nivel3-total/pendientes-qrd3/pendientes-qrd3.component';
import { ListadoQrd3Component } from './qrd-nivel3-total/listado-qrd3/listado-qrd3.component';
import { RegistroQrd4Component } from './qrd-nivel4-total/registro-qrd4/registro-qrd4.component';
import { PendientesQrd4Component } from './qrd-nivel4-total/pendientes-qrd4/pendientes-qrd4.component';
import { ListadoQrd4Component } from './qrd-nivel4-total/listado-qrd4/listado-qrd4.component';
import { RegistrarIntegridadComponent } from './integridad/registrar-integridad/registrar_integridad.component';
import { PendientesIntegridadComponent } from './integridad/pendientes-integridad/pendientes_integridad.component';
export const pagesRoutes: Routes = [
...['usuarios','estadistica-integridad','estadistica-qrd','mantenimiento'].map(v => ({path:'admin/'+v,component:AdministracionComponent,data:{vista:v},canActivate:[certGuard]})),
{path:'integridad/registrar',component:RegistrarIntegridadComponent,canActivate:[certGuard]},
{path:'integridad/pendientes',component:PendientesIntegridadComponent,canActivate:[certGuard]},
{path:'integridad/listado',component:PendientesIntegridadComponent,canActivate:[certGuard]},
{path:'integridad/inicio',component:ModuloInfoComponent,data:{titulo:'Inicio'},canActivate:[certGuard]},
{path:'integridad/estadistica',component:ModuloInfoComponent,data:{titulo:'Estadística'},canActivate:[certGuard]},
{path:'integridad/manual',component:ModuloInfoComponent,data:{titulo:'Manual'},canActivate:[certGuard]},
{path:'qrd2/registrar',component:RegistrarComponent,canActivate:[certGuard]},
{path:'qrd2/pendientes',component:PendientesComponent,canActivate:[certGuard]},
{path:'qrd2/listado',component:ListadoTotalComponent,canActivate:[certGuard]},
{path:'qrd2/inicio',component:ModuloInfoComponent,data:{titulo:'Inicio'},canActivate:[certGuard]},
{path:'qrd2/estadistica',component:ModuloInfoComponent,data:{titulo:'Estadística'},canActivate:[certGuard]},
{path:'qrd2/manual',component:ModuloInfoComponent,data:{titulo:'Manual'},canActivate:[certGuard]},
{path:'qrd3/registrar',component:RegistroQrd3Component,canActivate:[certGuard]},
{path:'qrd3/pendientes',component:PendientesQrd3Component,canActivate:[certGuard]},
{path:'qrd3/listado',component:ListadoQrd3Component,canActivate:[certGuard]},
{path:'qrd3/inicio',component:ModuloInfoComponent,data:{titulo:'Inicio'},canActivate:[certGuard]},
{path:'qrd3/estadistica',component:ModuloInfoComponent,data:{titulo:'Estadística'},canActivate:[certGuard]},
{path:'qrd3/manual',component:ModuloInfoComponent,data:{titulo:'Manual'},canActivate:[certGuard]},
{path:'qrd4/registrar',component:RegistroQrd4Component,canActivate:[certGuard]},
{path:'qrd4/pendientes',component:PendientesQrd4Component,canActivate:[certGuard]},
{path:'qrd4/listado',component:ListadoQrd4Component,canActivate:[certGuard]},
{path:'qrd4/inicio',component:ModuloInfoComponent,data:{titulo:'Inicio'},canActivate:[certGuard]},
{path:'qrd4/estadistica',component:ModuloInfoComponent,data:{titulo:'Estadística'},canActivate:[certGuard]},
{path:'qrd4/manual',component:ModuloInfoComponent,data:{titulo:'Manual'},canActivate:[certGuard]},
{path:'home',component:ModuloInfoComponent,data:{titulo:'Inicio'},canActivate:[certGuard]},
{path:'manual',component:ModuloInfoComponent,data:{titulo:'Manual'},canActivate:[certGuard]},
{path:'**',redirectTo:'home'}];
