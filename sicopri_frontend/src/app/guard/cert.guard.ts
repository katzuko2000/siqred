import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PrototipoService } from '../prototipo/prototipo.service';
import { moduloRol, nivelRol, rutaRol } from '../prototipo/catalogos';
// Navegación de demostración. No representa seguridad institucional.
export const certGuard: CanActivateFn = async (_route, state) => {
  const p = inject(PrototipoService), router = inject(Router);
  const c = await p.actualizarContexto();
  const base = moduloRol(c.rol) === 'INTEGRIDAD' ? '/pages/integridad/' : '/pages/qrd' + nivelRol(c.rol) + '/';
  if (c.rol === 1) return state.url.startsWith('/pages/admin/') || ['/pages/home', '/pages/manual'].includes(state.url) || router.parseUrl('/pages/home');
  return state.url.startsWith(base) || router.parseUrl(rutaRol(c.rol));
};
