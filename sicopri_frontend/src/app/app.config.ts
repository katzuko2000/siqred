import { APP_INITIALIZER, ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { HashLocationStrategy, LocationStrategy } from '@angular/common';
import { HttpBackend, provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';
import { AdaptadorLocal, PrototipoService } from './prototipo/prototipo.service';
export const appConfig: ApplicationConfig = { providers: [
  provideRouter(routes), provideAnimationsAsync(), provideHttpClient(),
  { provide: HttpBackend, useClass: AdaptadorLocal },
  { provide: LocationStrategy, useClass: HashLocationStrategy },
  { provide: APP_INITIALIZER, multi: true, deps: [PrototipoService], useFactory: (p: PrototipoService) => () => p.iniciar() }
] };
