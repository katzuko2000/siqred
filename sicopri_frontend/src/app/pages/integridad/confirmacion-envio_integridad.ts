import Swal from 'sweetalert2';

/** Captura el recorrido antes de actualizar la bandeja. Invocar solo tras confirmar el envío. */
export function prepararAvisoEnvioIntegridad(
  cinv: string, origen: number, destino: number, devolucion = false,
): () => void {
  let mostrado = false;
  return () => {
    if (mostrado) return;
    mostrado = true;
    const contenido = document.createElement('div');
    const descripcion = document.createElement('p');
    descripcion.textContent = devolucion
      ? 'El expediente fue devuelto correctamente con las observaciones.'
      : 'El expediente fue enviado correctamente.';
    descripcion.style.cssText = 'margin:0 0 22px;color:#75827d;font-size:13px;line-height:1.5';
    const tarjeta = document.createElement('div');
    tarjeta.style.cssText = 'padding:15px 16px;border:1px solid #d5e5dd;border-radius:9px;background:#f5faf7';
    const etiqueta = document.createElement('span');
    etiqueta.textContent = 'EXPEDIENTE';
    etiqueta.style.cssText = 'display:block;margin-bottom:6px;color:#788b83;font-size:10px;font-weight:800;letter-spacing:.6px';
    const codigo = document.createElement('strong');
    codigo.textContent = cinv;
    codigo.style.cssText = 'display:block;color:#315f27;font-size:17px;font-weight:800;overflow-wrap:anywhere';
    const recorrido = document.createElement('p');
    recorrido.textContent = `Nivel ${origen} → Nivel ${destino}`;
    recorrido.style.cssText = 'margin:10px 0 0;color:#243c33;font-size:14px;font-weight:700';
    tarjeta.append(etiqueta, codigo, recorrido);
    contenido.append(descripcion, tarjeta);

    const cerrarAlCambiarContexto = () => {
      if (Swal.getPopup()?.classList.contains('integridad-aviso-envio')) Swal.close();
    };
    void Swal.fire({
      titleText: devolucion ? 'DEVOLUCIÓN EXITOSA' : 'ENVÍO EXITOSO',
      html: contenido,
      icon: 'success',
      iconHtml: '✓',
      customClass: { popup: 'integridad-aviso-envio' },
      width: 420,
      padding: '32px 34px',
      background: '#fff',
      backdrop: 'rgba(8,20,34,.62)',
      confirmButtonText: 'ACEPTAR',
      confirmButtonColor: '#315f27',
      allowOutsideClick: false,
      allowEscapeKey: false,
      returnFocus: false,
      didOpen: popup => {
        popup.style.cssText += ';max-width:calc(100vw - 40px);border-radius:16px;box-shadow:0 22px 60px rgba(0,0,0,.32)';
        const container = Swal.getContainer();
        if (container) { container.style.zIndex = '999999'; container.style.backdropFilter = 'blur(2px)'; }
        const icon = Swal.getIcon();
        if (icon) icon.style.cssText = 'display:flex;width:72px;height:72px;margin:0 auto 18px;border:0;border-radius:50%;background:#315f27;color:white;font-size:20px;font-weight:800;box-shadow:0 8px 20px rgba(49,95,39,.25)';
        const check = icon?.querySelector<HTMLElement>('.swal2-icon-content');
        if (check) check.style.cssText = 'font-size:40px;line-height:1';
        const title = Swal.getTitle();
        if (title) title.style.cssText = 'margin:0 0 10px;padding:0;color:#243c33;font-size:21px;font-weight:800';
        const html = Swal.getHtmlContainer();
        if (html) html.style.cssText = 'margin:0;padding:0;overflow:visible';
        const actions = Swal.getActions();
        if (actions) actions.style.margin = '23px 0 0';
        const button = Swal.getConfirmButton();
        if (button) button.style.cssText = 'min-width:150px;height:42px;margin:0;padding:0 24px;border:0;border-radius:7px;background:#315f27;color:white;font-size:12px;font-weight:800;cursor:pointer';
        window.addEventListener('siqred-demo-context-changing', cerrarAlCambiarContexto);
      },
      didDestroy: () => window.removeEventListener('siqred-demo-context-changing', cerrarAlCambiarContexto),
    });
  };
}
