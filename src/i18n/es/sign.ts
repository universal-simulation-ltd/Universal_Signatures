import type { Messages } from '../en'

const sign: Messages['sign'] = {
  // ── The "Sign a PDF" card ────────────────────────────────────────────────
  'title': 'Firmar un PDF',
  'mode_group_label': 'Quién firma',
  'mode_self': 'Firmarlo yo',
  'mode_send': 'Enviar para firmar',
  'intro_self': 'Añada su firma a un documento: se procesa en su navegador y nunca se sube.',
  'intro_send': 'Pida a otra persona que firme un documento. Esa persona firma en su navegador, sin cuenta, y cada uno recibe un certificado. Para esto no necesita una firma propia.',

  // ── The drop circle ──────────────────────────────────────────────────────
  'drop_label': 'Suelte un PDF aquí o haga clic para elegir uno',
  'drop_label_another': 'Suelte otro PDF aquí o haga clic para elegir uno',
  'drop_pages_one': '{count} página',
  'drop_pages_other': '{count} páginas',
  'change_pdf': 'Cambiar PDF',
  'drop_over': 'Suelte para abrir',
  'drop_here': 'Suelte un PDF aquí',
  'drop_stays_local': 'se queda en su dispositivo',
  'drop_uploaded_on_send': 'solo se sube cuando lo envía',
  'drop_browse': 'o haga clic para buscarlo',
  'drop_browse_tap': 'o toque para buscarlo',
  'signature_first': 'Cree primero su firma y después añada el PDF.',
  'drop_anywhere_title': 'Suéltelo en cualquier sitio',
  'drop_anywhere_hint': 'Un PDF: se firma en este navegador y nunca se sube',

  // ── Errors ───────────────────────────────────────────────────────────────
  'error_not_pdf': '{name} no es un PDF.',
  'error_encrypted': '{name} está protegido con contraseña, así que no se puede firmar aquí. Quítele la contraseña y vuelva a intentarlo.',
  'error_unreadable': 'No se ha podido leer {name}. Puede que esté dañado o que no sea realmente un PDF.',
  'error_no_email': 'Su Universal ID no tiene ningún correo registrado, así que no se puede crear un registro verificable.',
  'error_record': 'No se ha podido crear el registro verificable.',
  'error_sign': 'No se ha podido firmar el PDF.',

  // ── Page, size and position ──────────────────────────────────────────────
  'layout_label': 'Cómo firmar',
  'layout_once': 'Firmar una vez',
  'layout_every': 'Firmar todas las páginas',
  'layout_initial_once': 'Iniciales en todas, firmar una vez',
  'layout_initial_every': 'Iniciales y firma en todas',
  'viewer_page': 'Página {n} de {total}',
  'viewer_sig_label': 'Su firma: arrástrela o use las flechas; + y − cambian su tamaño',
  'viewer_prev': 'Página anterior',
  'viewer_next': 'Página siguiente',
  'viewer_hint': 'Deslice por las páginas y toque donde va su firma. Después, arrástrela para moverla, o tóquela y tire de su esquina para cambiar su tamaño.',
  'size_label': 'Tamaño ({pct}%)',
  'position_needs_signature': 'Cree una firma para ver dónde se coloca.',

  // ── Options ──────────────────────────────────────────────────────────────
  'omit_extras': '{bold}: este documento se firma solo con la firma, sin lo que añadió en «Cree su firma».',
  'omit_extras_bold': 'Quitar el nombre, la fecha y la hora',
  'certificate': '{bold}: se añade al PDF una página de certificado y un QR, y se guarda un registro verificable gratuito (su correo, el nombre del archivo, un hash del original sin firmar y la hora). La página también muestra el reloj y la zona horaria de su dispositivo, marcados como autodeclarados. El documento en sí nunca se sube.',
  'certificate_bold': 'Añadir un certificado de firma',
  'certificate_sign_in': '{link} para activar los registros verificables.',
  'certificate_sign_in_link': 'Inicie sesión con un Universal ID gratuito',

  // ── Signing ──────────────────────────────────────────────────────────────
  'signing': 'Firmando…',
  'button_needs_signature': 'Cree primero una firma',
  'button_needs_initials': 'Añada primero sus iniciales',
  'button_sign': 'Firmar y descargar PDF',
  'button_sign_embedded': 'Firmar',
  'signed_as': '✓ Firmado: descargado como {name}',
  'record_created': '✓ Registro verificable creado',
  'record_qr_links_here': 'El PDF firmado lleva un QR que enlaza aquí:',
  'record_copy': 'Copiar',
  'record_copy_hash': 'La huella de la copia firmada también figura en el registro, así que cualquiera a quien se la envíe puede comprobar en esa página que no se ha modificado.',

  // ── Position picker (dialog) ─────────────────────────────────────────────
  'picker_title': 'Elegir la posición de la firma',
  'picker_hint': 'Haga clic en la página para colocar su firma y luego arrástrela para moverla, o use las teclas de flecha.',
  'picker_close': 'Cerrar',
  'picker_error': 'No se ha podido mostrar esta página.',
  'picker_rendering': 'Mostrando la página…',
  'picker_surface_label': 'Vista previa de la página. Use las teclas de flecha para mover la firma; mantenga pulsada Mayús para moverla más.',
  'picker_page_alt': 'Página del PDF',
  'picker_sig_alt': 'Vista previa de la firma',
  'picker_initials_alt': 'Vista previa de las iniciales',
  'picker_live': 'Centro de la firma: {x}% desde la izquierda y {y}% desde arriba de la página.',
  'picker_cancel': 'Cancelar',
  'picker_confirm': 'Usar esta posición',

  // ── Stamped into the signed PDF ──────────────────────────────────────────
  'qr_caption': 'Escanear para verificar · Universal Signatures',
  'attest_heading': 'Firma enviada desde un móvil',
  'attest_line': 'Firmado por {email} con Universal ID · {time}',
}

export default sign
