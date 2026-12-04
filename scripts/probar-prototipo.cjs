// Pruebas del motor real con persistencia en memoria; IndexedDB se verifica además en navegador.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const esbuild = require(path.join(root, 'sicopri_frontend/node_modules/esbuild'));
const result = esbuild.buildSync({ entryPoints: [path.join(root, 'sicopri_frontend/src/app/prototipo/motor-local.ts')], bundle: true, write: false, platform: 'node', format: 'cjs' });
const mod = { exports: {} };
vm.runInThisContext('(function(module,exports,require){' + result.outputFiles[0].text + '\n})')(mod, mod.exports, require);
const { MotorLocal } = mod.exports;
const registros = [];
class Memoria {
  estado = {version:1,secuencia:0,preparado:false,contexto:{rol:2,inspectorias:{2:2,3:31,4:411}},casos:[]};
  archivos = new Map();
  async leer(){return structuredClone(this.estado);}
  async guardar(e,archivos,reiniciar){if(reiniciar)this.archivos.clear();this.estado=structuredClone(e);archivos.forEach((v,k)=>this.archivos.set(k,v));}
  async pdf(id){assert(this.archivos.has(id),'Blob debe existir');return this.archivos.get(id);}
}
const memoria = new Memoria(); let motor = new MotorLocal(memoria);
const call=(method,url,body)=>motor.ejecutar(method,url,body);
const rol=(n)=>call('PUT','/users/active-role/'+n);
const pdf=(name='prueba.pdf',data='%PDF-1.4\ncontenido ficticio')=>new File([data],name,{type:'application/pdf'});
function registro(modulo='INTEGRIDAD',file=pdf(),destino=4){
  const f=new FormData();f.append('expediente',JSON.stringify({nroDocumento:'DEMO-RECON-PRUEBA',idNucleo:'1',idBrigada:'11',idUnidad:'111',nivelDestino:destino,asunto:'FICTICIO',idTipoExpediente:1,idTipoDocumento:2}));
  for(const [k,v] of Object.entries({tipoDocumento:'OFICIO',fechaActoCorrupcion:'2026-10-25',motivoDenuncia:'OTROS',identificacion:'ANONIMA',detalle:'Ejercicio sin hechos reales.'}))f.append(k,v);
  if(file)f.append('archivos',file);return f;
}
function informe(extra={},file=pdf()){
  const f=new FormData();f.append('datos',JSON.stringify({nombreDocumento:'Informe ficticio',tipoDocumento:'INFORME',fechaDocumento:'2026-10-25',descripcion:'Sin hechos reales',...extra}));f.append('archivo',file);return f;
}
async function prueba(nombre,fn){await fn();registros.push({prueba:nombre,resultado:'OK'});console.log('OK '+nombre);}
(async()=>{
  await prueba('Inicio sin red y preparación idempotente',async()=>{
    global.fetch=()=>{throw Error('No debe usarse red');};
    await call('GET','/prototipo/iniciar');assert.equal(memoria.estado.casos.length,2);
    assert.equal((await call('POST','/prototipo/preparar')).agregados,8);
    assert.deepEqual(await call('POST','/prototipo/preparar'),{agregados:0,total:10});
    assert.equal(new Set(memoria.estado.casos.map(c=>c.expediente.cinv)).size,10);
  });
  await prueba('Actualización visual conserva expedientes, relaciones y PDF del usuario',async()=>{
    const antes=memoria.estado.casos.length,c=memoria.estado.casos[0];
    const id=c.expediente.idExpediente,asignaciones=JSON.stringify(c.asignaciones.map(a=>a.idAsignacion));
    c.expediente.cinv=c.expediente.cinv.replace('SIQRED-','FICTICIO-');
    c.expediente.nroDocumento='DEMO-RECON-INT-ESCENARIO-1';
    c.expediente.asunto='FICTICIO: Registro nuevo';c.movimientos[0].usuario='Presentador ficticio';
    memoria.estado.presentacion=undefined;
    const originalId=c.archivos[0].idArchivo;
    memoria.archivos.set(originalId,new Blob(['%PDF-1.4 (SIQRED - PROTOTIPO INTERACTIVO) /F1 15 Tf (DENUNCIA FICTICIA) (Caso completamente ficticio para exposicion academica.)'],{type:'application/pdf'}));
    const otro=memoria.estado.casos[1].archivos[0].idArchivo;
    const custom=new Blob(['%PDF-1.4 Documento aportado por el usuario'],{type:'application/pdf'});memoria.archivos.set(otro,custom);
    await call('GET','/prototipo/iniciar');
    const actualizado=memoria.estado.casos[0];assert.equal(memoria.estado.casos.length,antes);assert.equal(actualizado.expediente.idExpediente,id);
    assert.equal(JSON.stringify(actualizado.asignaciones.map(a=>a.idAsignacion)),asignaciones);
    assert.equal(actualizado.expediente.nroDocumento,'DOC-INT-ESCENARIO-1');assert(actualizado.expediente.cinv.startsWith('SIQRED-'));
    assert(!/fictici|demo/i.test(JSON.stringify(actualizado)));assert(!/fictici|demo/i.test(await memoria.archivos.get(originalId).text()));
    assert.equal(await memoria.archivos.get(otro).text(),await custom.text());
    const snapshot=JSON.stringify(memoria.estado);await call('GET','/prototipo/iniciar');assert.equal(JSON.stringify(memoria.estado),snapshot);
  });
  await prueba('Catálogos en cascada y separación de módulos/inspectorías',async()=>{
    assert.equal((await call('GET','/users/brigadas/1')).length,2);
    assert.equal((await call('GET','/users/unidades/1/11')).length,2);
    assert.equal((await call('GET','/integridad')).length,5);
    await rol(3);assert((await call('GET','/expedientes')).every(e=>e.categoria==='QRD'));
    await rol(4);await call('PUT','/prototipo/contexto',{idInspectoria:32});assert.equal((await call('GET','/integridad')).length,0);
    await call('PUT','/prototipo/contexto',{idInspectoria:31});await rol(2);
  });
  await prueba('Validación PDF, cantidad y ubicación: sin cambios parciales',async()=>{
    const antes=JSON.stringify(memoria.estado),size=memoria.archivos.size;
    for(const file of [pdf('texto.txt'),pdf('falso.pdf','no es PDF'),pdf('vacio.pdf',''),new File(['%PDF-',new Uint8Array(10*1024*1024)],'grande.pdf')])await assert.rejects(call('POST','/integridad',registro('INTEGRIDAD',file)),/PDF/);
    const muchos=registro();for(let i=0;i<5;i++)muchos.append('archivos',pdf());await assert.rejects(call('POST','/integridad',muchos),/hasta 5/);
    const malo=registro();malo.set('expediente',JSON.stringify({nroDocumento:'DEMO',idNucleo:'1',idBrigada:'22',idUnidad:'221'}));await assert.rejects(call('POST','/integridad',malo),/gran unidad/);
    assert.equal(JSON.stringify(memoria.estado),antes);assert.equal(memoria.archivos.size,size);
  });
  let id,base,respuestaId;
  await prueba('Registro nuevo, CINV único, asignación y plazo inclusivo',async()=>{
    const e=await call('POST','/integridad',registro());id=e.idExpediente;base='/integridad/'+id;
    assert(e.cinv.startsWith('SIQRED-INT-'));assert.equal(new Set(memoria.estado.casos.map(c=>c.expediente.cinv)).size,11);
    await assert.rejects(call('POST',base+'/derivaciones/nivel-3',{}),/plazo/);
    await call('POST',base+'/asignaciones',{idInspectoriaResponsable:411,motivo:'Ficticio',idOperacion:'asignacion-test'});
    await assert.rejects(call('POST',base+'/plazo-inicial',{fechaInicio:'2026-02-30',fechaFin:'2026-03-01'}),/fechas/);
    await assert.rejects(call('POST',base+'/plazo-inicial',{fechaInicio:'2026-10-26',fechaFin:'2026-10-25'}),/fechas/);
    assert.equal((await call('POST',base+'/plazo-inicial',{fechaInicio:'2026-10-25',fechaFin:'2026-10-31'})).cantidadDias,7);
    assert.equal((await call('POST',base+'/plazo-inicial',{fechaInicio:'2026-10-25',fechaFin:'2026-10-25'})).cantidadDias,1);
  });
  await prueba('N2 → N3 → N4; idempotencia y bloqueo de edición tardía',async()=>{
    await call('POST',base+'/derivaciones/nivel-3',{idOperacion:'envio-test'});
    const n=memoria.estado.casos.at(-1).movimientos.length;
    await call('POST',base+'/derivaciones/nivel-3',{idOperacion:'envio-test'});assert.equal(memoria.estado.casos.at(-1).movimientos.length,n);
    await assert.rejects(call('PUT',base,{nroDocumento:'CAMBIO'}),/antes/);
    await rol(4);assert((await call('GET','/integridad/bandeja?vista=pendientes')).some(g=>g.expediente.idExpediente===id));
    await call('GET',base+'/gestion');await call('POST',base+'/derivaciones/nivel-4',{});
    await rol(6);assert((await call('GET','/integridad/bandeja?vista=pendientes')).some(g=>g.expediente.idExpediente===id));
    await call('GET',base+'/gestion');
  });
  await prueba('Varios documentos, versiones conservadas y corrección concurrente rechazada',async()=>{
    const r=await call('POST',base+'/respuestas',informe({idOperacion:'informe-1'}));respuestaId=r.idRespuesta;
    const rp=base+'/respuestas/'+respuestaId;
    await call('POST',rp+'/documentos',informe({idOperacion:'informe-1'}));
    assert.equal(memoria.estado.casos.at(-1).respuestas[0].documentos.length,1);
    await call('POST',rp+'/documentos',informe({idOperacion:'informe-2'}));
    await call('POST',rp+'/documentos',informe({numeroDocumento:1,versionEsperada:1,motivoCorreccion:'Corrección ficticia',idOperacion:'v2'}));
    await assert.rejects(call('POST',rp+'/documentos',informe({numeroDocumento:1,versionEsperada:1,motivoCorreccion:'Obsoleto',idOperacion:'obsoleto'})),/versión/);
    const d=await call('GET',rp+'/detalle-documental');assert.equal(d.documentos.length,2);assert.equal(d.documentos[0].versiones.length,2);
    for(const version of [1,2])assert.equal((await call('GET',rp+'/documentos/1/versiones/'+version+'/pdf')).type,'application/pdf');
  });
  await prueba('Retorno N4 → N3 → N2, historial y persistencia entre instancias',async()=>{
    await call('POST',base+'/respuestas/'+respuestaId+'/envio-nivel-3',{});await rol(4);await call('GET',base+'/gestion');
    await call('POST',base+'/respuestas/'+respuestaId+'/remision-nivel-2',{});await rol(2);
    motor=new MotorLocal(memoria);const g=await call('GET',base+'/gestion');assert.equal(g.expediente.nivelActual,2);assert.equal(g.respuestaPendienteRevision,true);assert.equal(g.puedeConcluir,false);
    const acciones=g.movimientos.map(m=>m.accion);for(const accion of ['ENVIO_N3','ENVIO_N4','RESPUESTA_N4_N3','REMISION_N3_N2','RECIBIDO EN N2'])assert(acciones.includes(accion));
    const archivos=await call('GET',base+'/archivos');assert((await call('GET','/expedientes/archivos/'+archivos[0].idArchivo+'/ver')).size>0);
    assert.equal((await call('GET',base+'/respuestas/'+respuestaId+'/documentos/1/versiones/1/pdf')).type,'application/pdf');
  });
  await prueba('Respuesta directa de N3 a N2',async()=>{
    const e=await call('POST','/integridad',registro());const p='/integridad/'+e.idExpediente;
    await call('POST',p+'/asignaciones',{idInspectoriaResponsable:31});await call('POST',p+'/plazo-inicial',{fechaInicio:'2026-10-25',fechaFin:'2026-10-31'});await call('POST',p+'/derivaciones/nivel-3',{});
    await rol(4);const r=await call('POST',p+'/respuestas',informe());await call('POST',p+'/respuestas/'+r.idRespuesta+'/envio-nivel-2',{});await rol(2);assert.equal((await call('GET',p+'/gestion')).expediente.nivelActual,2);
  });
  await prueba('QRD: registro, ida/retorno y consulta individual de dos PDF',async()=>{
    await rol(3);const e=await call('POST','/expedientes',registro('QRD'));const p='/expedientes/'+e.idExpediente;
    await call('POST',p+'/seguimiento',{fechaInicio:'2026-10-25',fechaFin:'2026-10-31'});await call('POST',p+'/enviar-nivel-3',{});await rol(5);await call('POST',p+'/enviar-nivel-4',{});await rol(7);
    await call('POST',p+'/respuestas',informe());await call('POST',p+'/respuestas',informe({nombreDocumento:'Segundo PDF'}));await call('POST',p+'/enviar-respuesta-nivel-3',{});await rol(5);await call('POST',p+'/enviar-respuesta-nivel-2',{});await rol(3);
    const docs=await call('GET',p+'/respuestas');assert.equal(docs.length,2);assert.equal(docs[1].numeroInforme,2);assert.notEqual(docs[0].idRespuesta,docs[1].idRespuesta);
    for(const d of docs)assert((await call('GET','/expedientes/respuestas/'+d.idRespuesta+'/ver')).size>0);
    assert((await call('GET',p+'/movimientos')).some(m=>m.accion==='REGISTRO DE PLAZO'));
  });
  await prueba('Cola de escritura conserva registros simultáneos',async()=>{
    const antes=memoria.estado.casos.length;await Promise.all([call('POST','/expedientes',registro('QRD')),call('POST','/expedientes',registro('QRD'))]);assert.equal(memoria.estado.casos.length,antes+2);
  });
  await prueba('Administrador: menús completos y consulta de ambos módulos sin cambiar de rol',async()=>{
    await rol(2); await assert.rejects(call('GET','/prototipo/estadistica-admin'),/Administrador/);
    await rol(1); const menus=await call('POST','/menus/user');
    assert.deepEqual(menus.map(m=>m.name),['INICIO','USUARIOS','ESTADÍSTICA INTEGRIDAD','ESTADÍSTICA QRD','MANTENIMIENTO','MANUAL']);
    const rows=await call('GET','/prototipo/estadistica-admin');
    assert(rows.some(r=>r.categoria==='INTEGRIDAD'));assert(rows.some(r=>r.categoria==='QRD'));
    assert.equal(rows.length,memoria.estado.casos.filter(c=>c.expediente.activo==='S').length);
    assert.equal(memoria.estado.contexto.rol,1);await rol(3);
  });
  await prueba('Restablecimiento exige confirmación, borra solo sus datos y permite reponer escenarios',async()=>{
    const n=memoria.estado.casos.length;await assert.rejects(call('POST','/prototipo/restablecer',{}),/Confirme/);assert.equal(memoria.estado.casos.length,n);
    await call('POST','/prototipo/restablecer',{confirmado:true});assert.equal(memoria.estado.casos.length,0);assert.equal(memoria.archivos.size,0);
    await call('GET','/prototipo/iniciar');assert.equal(memoria.estado.casos.length,0);assert.equal((await call('POST','/prototipo/preparar')).total,10);
  });
  fs.mkdirSync(path.join(root,'docs/evidencias-prototipo'),{recursive:true});
  fs.writeFileSync(path.join(root,'docs/evidencias-prototipo/pruebas-motor.json'),JSON.stringify({fecha:new Date().toISOString(),alcance:'Motor real; persistencia en memoria. La prueba de IndexedDB se realizó adicionalmente en navegador.',pruebas:registros},null,2));
  console.log(registros.length+' pruebas completadas.');
})().catch(e=>{console.error(e);process.exitCode=1;});
