# SIQRED — Prototipo interactivo

Aplicación web Angular para presentar el recorrido de Quejas, Reclamos, Denuncias e Integridad en los niveles 2, 3 y 4.

**[Abrir SIQRED en la web](https://katzuko2000.github.io/siqred/)** — acceso público, sin instalar dependencias.

El alojamiento web se prepara para GitHub Pages, desde la rama `main` y la carpeta `/docs`. Cada visitante conserva sus expedientes y PDF en su propio navegador; los registros de la versión local no se transfieren automáticamente al sitio web.

Incluye registro de expedientes, catálogos jerárquicos, bandejas, plazos, derivaciones, respuestas, trazabilidad y consulta de documentos PDF. Los registros y sus archivos permanecen en IndexedDB, dentro del navegador. Funciona sin backend ni conexión a una base de datos institucional.

## Ejecutar

Se necesita Node.js con npm. Desde la raíz del repositorio:

```sh
cd sicopri_frontend
npm ci
npm run build
cd ..
node scripts/servir-prototipo.cjs
```

Abra **http://127.0.0.1:4206/**. Para detener el servidor, pulse Ctrl+C.

En Windows también puede usar `scripts/iniciar-prototipo.ps1` después de instalar las dependencias. El script compila cuando es necesario y permite detener el servidor con `scripts/detener-prototipo.ps1`.

## Desarrollo y pruebas

```sh
cd sicopri_frontend
npm start
```

El servidor de desarrollo utiliza http://127.0.0.1:4205/. Para ejecutar las pruebas del motor:

```sh
cd sicopri_frontend
npm test
```

Las pruebas cubren los recorridos de ambos módulos, conservación de documentos, versiones, migración de presentación, concurrencia y restablecimiento. Utilizan persistencia en memoria; el almacenamiento real de la aplicación utiliza IndexedDB.

## Presentación

Seleccione el módulo y nivel desde la barra superior. En **Herramientas de presentación**, use **Preparar datos de presentación** para cargar diez escenarios sin duplicarlos. **Restablecer** solicita confirmación antes de eliminar los datos locales del prototipo.

Consulte la [guía de exposición de cinco minutos](docs/GUIA_EXPOSICION_SIQRED_5_MINUTOS.md).

El contexto seleccionado representa un rol para la exposición académica. No implementa autenticación ni autorización institucional. Los datos dependen del navegador y del origen utilizado: cambiar de puerto no comparte los expedientes existentes.

## Estructura

- `sicopri_frontend/src/app/prototipo`: motor de flujo, catálogos y persistencia local.
- `sicopri_frontend/src/app/pages`: pantallas de QRD e Integridad.
- `sicopri_frontend/src/assets`: recursos locales del visor y documentos de presentación.
- `scripts`: servidor estático, inicio, detención y pruebas.
- `docs`: guía para la exposición.

Este repositorio contiene el frontend autónomo y sus recursos de presentación. Los PDF adjuntados por el usuario se guardan en su navegador y no forman parte del repositorio.

## Estadística de Integridad Nivel 2

Incluye filtros por fecha de registro, distribución de expedientes, registros mensuales, nivel actual y exportación CSV. Los indicadores se calculan con los registros locales y no equivalen a expedientes concluidos.

## Publicar en GitHub Pages

En Settings → Pages, seleccione Deploy from a branch, rama `main`, carpeta `/docs`. El código fuente Angular está en `sicopri_frontend/src`; el HTML, CSS y JavaScript compilados están en `docs`.

Para generar la versión web: `cd sicopri_frontend` y `npm run build -- --base-href /siqred/`. Copie el contenido de `dist/sistema/browser` a `docs` en la raíz del repositorio antes de subir los cambios.

## Acceso de presentación

La entrada abre el login. Usuario: `presentador`. Contraseña: `SIQRED2026`. Después de Iniciar sesión, el diálogo de verificación acepta el código de presentación `123456`. El flujo no está conectado con Google Authenticator y no constituye autenticación ni protección de datos real. GitHub Pages entrega archivos públicos; el control de navegación se realiza en el navegador. No utilice credenciales institucionales.

La sesión se mantiene durante la pestaña del navegador y puede finalizarse con **Salir**. Los PDF y expedientes locales se conservan al salir.
