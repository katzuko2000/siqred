import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
const KEY='siqred-acceso-presentacion-v1';
export const accesoGuard: CanActivateFn = () => sessionStorage.getItem(KEY)==='verificado' || inject(Router).parseUrl('/login');
export function abrirSesion(){sessionStorage.setItem(KEY,'verificado');}
export function cerrarSesion(){sessionStorage.removeItem(KEY);}
