import { Injectable } from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';

import {
  Observable
} from 'rxjs';


@Injectable({
  providedIn: 'root'
})
export class IntegridadService {
  revisionInicial(id: number, tipo: string, datos: any, archivo: File | null): Observable<any> {
    if(tipo === 'subsanar') { const form=new FormData();form.append('datos',new Blob([JSON.stringify(datos)],{type:'application/json'}));form.append('archivo',archivo!);return this.http.post(`${this.apiIntegridad}/${id}/revision-inicial/subsanar`,form); }
    return this.http.post(`${this.apiIntegridad}/${id}/revision-inicial/${tipo}`,datos);
  }
  observarRespuesta(id: number, respuesta: number, nivel: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/devolucion-nivel-${nivel}`,body); }
  trasladarObservacion(id: number, respuesta: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/traslado-observacion`,body); }

  registrarActuacion(id: number, tipo: 'investigacion' | 'conclusion' | 'archivo', body: any): Observable<any> {
    return this.http.post(`${this.apiIntegridad}/${id}/${tipo}`, body);
  }
  agregarOriginales(id: number, archivos: File[]): Observable<any> {
    const body = new FormData();
    archivos.forEach(file => body.append('archivos', file));
    return this.http.post(`${this.apiIntegridad}/${id}/archivos`, body);
  }
  contexto(): Observable<any> { return this.http.get(`${this.apiIntegridad}/contexto`); }
  seleccionarContexto(idInspectoria: number): Observable<any> { return this.http.put(`${this.apiIntegridad}/contexto`, { idInspectoria }); }
  bandeja(vista = 'pendientes', todas = false): Observable<any[]> { return this.http.get<any[]>(`${this.apiIntegridad}/bandeja`, { params: { vista, todas } }); }
  detalleDocumental(id: number, respuesta: number): Observable<any> {
    return this.http.get(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/detalle-documental`);
  }
  guardarDocumentoRespuesta(id: number, respuesta: number, datos: any, archivo: File): Observable<any> {
    const form = new FormData(); form.append('datos', new Blob([JSON.stringify(datos)], { type: 'application/json' })); form.append('archivo', archivo);
    return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/documentos/guardar`, form);
  }
  pdfVersionRespuesta(id: number, respuesta: number, numero: number, version: number, descargar: boolean): Observable<Blob> {
    return this.http.get(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/documentos/${numero}/versiones/${version}/pdf?descargar=${descargar}`, { responseType: 'blob' });
  }
  respuestas(id: number): Observable<any[]> { return this.http.get<any[]>(`${this.apiIntegridad}/${id}/respuestas`); }
  observaciones(id: number): Observable<any[]> { return this.http.get<any[]>(`${this.apiIntegridad}/${id}/observaciones`); }
  devolverRespuestaNivel3(id: number, respuesta: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/devolucion-nivel-3`, body); }
  guardarRespuesta(id: number, datos: any, archivo: File): Observable<any> {
    const body = new FormData();
    body.append('datos', new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    body.append('archivo', archivo);
    return this.http.post(`${this.apiIntegridad}/${id}/respuestas`, body);
  }
  agregarDocumentoRespuesta(id: number, respuesta: number, datos: any, archivo: File): Observable<any> {
    const body = new FormData();
    body.append('datos', new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    body.append('archivo', archivo);
    return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/documentos`, body);
  }
  pdfDocumentoRespuesta(id: number, respuesta: number, documento: number, descargar: boolean): Observable<Blob> {
    return this.http.get(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/documentos/${documento}/pdf`, { params: { descargar }, responseType: 'blob' });
  }
  enviarRespuesta(id: number, respuesta: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/envio-nivel-2`, body); }
  enviarRespuestaNivel3(id: number, respuesta: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/envio-nivel-3`, body); }
  remitirRespuestaNivel2(id: number, respuesta: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/remision-nivel-2`, body); }
  pdfRespuesta(id: number, respuesta: number, descargar: boolean): Observable<Blob> { return this.http.get(`${this.apiIntegridad}/${id}/respuestas/${respuesta}/pdf`, { params: { descargar }, responseType: 'blob' }); }
  gestion(id: number): Observable<any> { return this.http.get(`${this.apiIntegridad}/${id}/gestion`); }
  asignar(id: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/asignaciones`, body); }
  plazo(id: number, body: any): Observable<any> { return this.http.put(`${this.apiIntegridad}/${id}/plazo-inicial`, body); }
  enviarNivel3(id: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/derivaciones/nivel-3`, body); }
  enviarNivel4(id: number, body: any): Observable<any> { return this.http.post(`${this.apiIntegridad}/${id}/derivaciones/nivel-4`, body); }


  // =========================================
  // API
  // =========================================

  private apiIntegridad =
    '/backend-sistema/integridad';


  constructor(
    private http: HttpClient
  ) { }


  // =========================================
  // GUARDAR DENUNCIA
  // =========================================

  guardarDenuncia(
    expediente: any,
    datosIntegridad: any,
    archivos: File[]
  ): Observable<any> {


    const formData =
      new FormData();


    const expedienteBlob =
      new Blob(

        [
          JSON.stringify(
            expediente
          )
        ],

        {
          type:
            'application/json'
        }

      );


    formData.append(
      'expediente',
      expedienteBlob
    );


    this.agregarSiExiste(
      formData,
      'tipoDocumento',
      datosIntegridad.tipoDocumento
    );


    this.agregarSiExiste(
      formData,
      'dni',
      datosIntegridad.dni
    );


    this.agregarSiExiste(
      formData,
      'correo',
      datosIntegridad.correo
    );


    this.agregarSiExiste(
      formData,
      'telefono',
      datosIntegridad.telefono
    );


    this.agregarSiExiste(
      formData,
      'fechaActoCorrupcion',
      datosIntegridad.fechaActoCorrupcion
    );


    this.agregarSiExiste(
      formData,
      'motivoDenuncia',
      datosIntegridad.motivoDenuncia
    );


    this.agregarSiExiste(
      formData,
      'medidaProteccion',
      datosIntegridad.medidaProteccion
    );


    this.agregarSiExiste(
      formData,
      'identificacion',
      datosIntegridad.identificacion
    );


    this.agregarSiExiste(
      formData,
      'sexo',
      datosIntegridad.sexo
    );


    this.agregarSiExiste(
      formData,
      'detalle',
      datosIntegridad.detalle
    );


    this.agregarSiExiste(
      formData,
      'detalleOtros',
      datosIntegridad.detalleOtros
    );


    archivos.forEach(
      (
        archivo: File
      ) => {

        formData.append(
          'archivos',
          archivo
        );

      }
    );


    return this.http.post<any>(
      this.apiIntegridad,
      formData
    );

  }


  // =========================================
  // LISTAR REGISTRADOS
  // =========================================

  listarRegistrados():
    Observable<any[]> {

    return this.http.get<any[]>(
      `${this.apiIntegridad}/registrados`
    );

  }


  // =========================================
  // OBTENER DETALLE
  // =========================================

  obtenerDetalle(
    idExpediente: number
  ): Observable<any> {

    return this.http.get<any>(
      `${this.apiIntegridad}/${idExpediente}`
    );

  }


  // =========================================
  // EDITAR DENUNCIA
  //
  // PUT /integridad/{id}
  // =========================================

  actualizarDenuncia(
    idExpediente: number,
    datos: any
  ): Observable<any> {


    const formData =
      new FormData();

    // Ausencia conserva los valores en clientes anteriores; objeto explícito permite corregirlos.
    if (datos.ubicacion !== undefined && datos.ubicacion !== null) {
      formData.append('ubicacion', new Blob([JSON.stringify(datos.ubicacion)], { type: 'application/json' }));
    }


    // =======================================
    // AQUÍ SÍ ENVIAMOS VACÍOS
    //
    // porque si el usuario borra un dato,
    // también debe quedar borrado en Oracle.
    // =======================================

    this.agregarInclusoVacio(
      formData,
      'nroDocumento',
      datos.nroDocumento
    );


    this.agregarInclusoVacio(
      formData,
      'tipoDocumento',
      datos.tipoDocumento
    );


    this.agregarInclusoVacio(
      formData,
      'dni',
      datos.dni
    );


    this.agregarInclusoVacio(
      formData,
      'correo',
      datos.correo
    );


    this.agregarInclusoVacio(
      formData,
      'telefono',
      datos.telefono
    );


    this.agregarInclusoVacio(
      formData,
      'fechaActoCorrupcion',
      datos.fechaActoCorrupcion
    );


    this.agregarInclusoVacio(
      formData,
      'motivoDenuncia',
      datos.motivoDenuncia
    );


    this.agregarInclusoVacio(
      formData,
      'medidaProteccion',
      datos.medidaProteccion
    );


    this.agregarInclusoVacio(
      formData,
      'identificacion',
      datos.identificacion
    );


    this.agregarInclusoVacio(
      formData,
      'sexo',
      datos.sexo
    );


    this.agregarInclusoVacio(
      formData,
      'detalle',
      datos.detalle
    );


    this.agregarInclusoVacio(
      formData,
      'detalleOtros',
      datos.detalleOtros
    );


    return this.http.put<any>(

      `${this.apiIntegridad}/${idExpediente}`,

      formData

    );

  }


  // =========================================
  // ELIMINACIÓN LÓGICA
  //
  // DELETE /integridad/{id}
  // =========================================

  eliminarDenuncia(
    idExpediente: number
  ): Observable<void> {

    return this.http.delete<void>(
      `${this.apiIntegridad}/${idExpediente}`
    );

  }


  // =========================================
  // HELPER REGISTRO
  // =========================================

  private agregarSiExiste(
    formData: FormData,
    nombre: string,
    valor: any
  ): void {

    if (
      valor !== null &&
      valor !== undefined &&
      String(valor).trim() !== ''
    ) {

      formData.append(
        nombre,
        String(valor)
      );

    }

  }


  // =========================================
  // HELPER EDICIÓN
  // =========================================

  private agregarInclusoVacio(
    formData: FormData,
    nombre: string,
    valor: any
  ): void {

    formData.append(

      nombre,

      valor === null ||
      valor === undefined
        ? ''
        : String(valor)

    );

  }

}
