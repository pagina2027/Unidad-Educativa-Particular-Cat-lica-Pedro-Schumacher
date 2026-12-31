/**
 * ============================================
 * U.E.P.C. PEDRO SCHUMACHER
 * Portal de pago de colegiaturas - script.js
 * ============================================
 *
 * CONFIGURACIÓN (IMPORTANTE):
 * 1) PAYMENT_LINKS: pega aquí los enlaces oficiales de pago/recaudación de cada institución.
 *    - Puede ser un link de botón de pagos, link de recaudación, o la URL de banca web que la institución le asigne.
 *    - Si lo dejas como "PEGA_AQUI_...", el botón mostrará los datos bancarios y pedirá configurar el enlace.
 *
 * 2) BANK_INFO: completa los datos reales (cuenta, RUC, tipo) confirmados por secretaría.
 *
 * 3) PAYMENT_ENDPOINT (opcional): URL de Google Apps Script / backend para registrar la solicitud en una hoja.
 */

const PAYMENT_ENDPOINT = 'PEGA_AQUI_TU_URL'; // Opcional: para registrar solicitudes

const PAYMENT_LINKS = {
  pichincha: 'PEGA_AQUI_LINK_PICHINCHA',   // Ej.: link de recaudación / botón de pagos / banca
  guayaquil: 'PEGA_AQUI_LINK_GUAYAQUIL',
  banecuador: 'PEGA_AQUI_LINK_BANECUADOR',
  jeep: 'PEGA_AQUI_LINK_JEEP'
};

const BANK_INFO = {
  pichincha: {
    nombre: 'Banco Pichincha',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'XXXXXXXXXX001 (confirmar en secretaría)',
    tipo: 'Ahorros / Corriente (confirmar en secretaría)',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  guayaquil: {
    nombre: 'Banco Guayaquil',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'XXXXXXXXXX001 (confirmar en secretaría)',
    tipo: 'Ahorros / Corriente (confirmar en secretaría)',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  banecuador: {
    nombre: 'BanEcuador B.P.',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'XXXXXXXXXX001 (confirmar en secretaría)',
    tipo: 'Ahorros / Corriente (confirmar en secretaría)',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  jeep: {
    nombre: 'Cooperativa Jeep',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'XXXXXXXXXX001 (confirmar en secretaría)',
    tipo: 'Ahorros (confirmar en secretaría)',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  }
};

// --- Utilidades ---
function $(id) { return document.getElementById(id); }
function normalizeText(value) { return String(value || '').trim().replace(/\s+/g, ' '); }
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function isValidNumeric(value, min, max) { return /^\d+$/.test(value) && value.length >= min && value.length <= max; }
function isValidName(value) { return /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/.test(value); }
function formatMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return '$0.00';
  return '$' + num.toFixed(2);
}
function getSelectedMethod() {
  const checked = document.querySelector('input[name="metodoPago"]:checked');
  return checked ? checked.value : '';
}
function isPlaceholderUrl(url) {
  return !url || /PEGA_AQUI/i.test(String(url));
}

// --- DOM ---
const menuToggle = $('menuToggle');
const mainNav = $('mainNav');
const form = $('paymentForm');
const submitBtn = $('submitBtn');
const btnText = $('submitBtnText');
const formAlert = $('formAlert');

const fieldIds = ['estudiante', 'cedulaEstudiante', 'nivel', 'representante', 'correo', 'telefono', 'concepto', 'mes', 'monto', 'acepto'];

// --- Menú móvil ---
if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', function () {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
  });
  mainNav.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menú');
    });
  });
}

// --- Alertas ---
function showAlert(message, type) {
  if (!formAlert) return;
  formAlert.textContent = message;
  formAlert.className = 'form-alert is-visible is-' + type;
}
function clearAlert() {
  if (!formAlert) return;
  formAlert.textContent = '';
  formAlert.className = 'form-alert';
}

// --- Errores por campo ---
function setFieldError(id, message) {
  const errorEl = $('err-' + id);
  const field = $(id);
  if (errorEl) errorEl.textContent = message;
  if (field) {
    if (message) {
      field.classList.add('has-error');
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.classList.remove('has-error');
      field.removeAttribute('aria-invalid');
    }
  }
}
function clearAllErrors() {
  fieldIds.forEach(function (id) { setFieldError(id, ''); });
  setFieldError('metodoPago', '');
}

// --- Resumen ---
function updateSummary() {
  const estudiante = normalizeText($('estudiante').value);
  const nivel = $('nivel').value;
  const concepto = $('concepto').value;
  const mes = $('mes').value;
  const monto = $('monto').value;
  const method = getSelectedMethod();
  const bank = BANK_INFO[method];

  $('sum-estudiante').textContent = estudiante || '—';
  $('sum-nivel').textContent = nivel || '—';
  $('sum-concepto').textContent = concepto || '—';
  $('sum-mes').textContent = mes || '—';
  $('sum-metodo').textContent = bank ? bank.nombre : '—';
  $('sum-monto').textContent = formatMoney(monto);
}

// --- Panel bancario y botón ---
function updateBankUI() {
  const method = getSelectedMethod();
  const bank = BANK_INFO[method] || BANK_INFO.pichincha;
  const link = PAYMENT_LINKS[method];
  const hasLink = !isPlaceholderUrl(link);

  $('bankPanelName').textContent = bank.nombre;
  $('bankBeneficiario').textContent = bank.beneficiario;
  $('bankRuc').textContent = bank.ruc;
  $('bankTipo').textContent = bank.tipo;
  $('bankCuenta').textContent = bank.cuenta;
  $('bankCorreo').textContent = bank.correo;

  if (btnText) {
    btnText.textContent = hasLink
      ? 'Realizar pago en ' + bank.nombre
      : 'Ver datos para pagar en ' + bank.nombre;
  }
}

// --- Validación ---
function validateForm() {
  const data = {
    estudiante: normalizeText($('estudiante').value),
    cedulaEstudiante: normalizeText($('cedulaEstudiante').value),
    nivel: $('nivel').value.trim(),
    representante: normalizeText($('representante').value),
    correo: normalizeText($('correo').value),
    telefono: normalizeText($('telefono').value),
    concepto: $('concepto').value.trim(),
    mes: $('mes').value.trim(),
    monto: $('monto').value.trim(),
    referencia: normalizeText($('referencia').value),
    acepto: $('acepto').checked,
    metodoPago: getSelectedMethod()
  };

  let isValid = true;
  clearAllErrors();

  if (!data.estudiante) { setFieldError('estudiante', 'Ingrese el nombre completo del estudiante.'); isValid = false; }
  else if (data.estudiante.length < 5) { setFieldError('estudiante', 'El nombre es demasiado corto.'); isValid = false; }
  else if (!isValidName(data.estudiante)) { setFieldError('estudiante', 'El nombre solo debe contener letras y espacios.'); isValid = false; }

  if (!data.cedulaEstudiante) { setFieldError('cedulaEstudiante', 'Ingrese la cédula o ID del estudiante.'); isValid = false; }
  else if (!isValidNumeric(data.cedulaEstudiante, 6, 15)) { setFieldError('cedulaEstudiante', 'Ingrese un número válido (6 a 15 dígitos).'); isValid = false; }

  if (!data.nivel) { setFieldError('nivel', 'Seleccione el nivel educativo.'); isValid = false; }

  if (!data.representante) { setFieldError('representante', 'Ingrese el nombre del representante.'); isValid = false; }
  else if (data.representante.length < 5) { setFieldError('representante', 'El nombre es demasiado corto.'); isValid = false; }
  else if (!isValidName(data.representante)) { setFieldError('representante', 'El nombre solo debe contener letras y espacios.'); isValid = false; }

  if (!data.correo) { setFieldError('correo', 'Ingrese un correo electrónico.'); isValid = false; }
  else if (!isValidEmail(data.correo)) { setFieldError('correo', 'Ingrese un correo válido (ej.: nombre@dominio.com).'); isValid = false; }

  if (!data.telefono) { setFieldError('telefono', 'Ingrese un teléfono de contacto.'); isValid = false; }
  else if (!isValidNumeric(data.telefono, 7, 15)) { setFieldError('telefono', 'Ingrese un teléfono válido (7 a 15 dígitos).'); isValid = false; }

  if (!data.concepto) { setFieldError('concepto', 'Seleccione un concepto de pago.'); isValid = false; }
  if (!data.mes) { setFieldError('mes', 'Seleccione el mes o período.'); isValid = false; }

  const montoNum = Number(data.monto);
  if (!data.monto) { setFieldError('monto', 'Ingrese el monto a pagar.'); isValid = false; }
  else if (!Number.isFinite(montoNum) || montoNum <= 0) { setFieldError('monto', 'Ingrese un monto válido mayor a 0.'); isValid = false; }
  else if (montoNum > 10000) { setFieldError('monto', 'El monto parece demasiado alto. Verifique el valor.'); isValid = false; }

  if (!data.metodoPago) { setFieldError('metodoPago', 'Seleccione un método de pago.'); isValid = false; }
  if (!data.acepto) { setFieldError('acepto', 'Debe confirmar que los datos son correctos para continuar.'); isValid = false; }

  return { isValid: isValid, data: data };
}

function setLoading(isLoading) {
  if (!submitBtn || !btnText) return;
  submitBtn.disabled = isLoading;
  submitBtn.classList.toggle('is-loading', isLoading);
  if (isLoading) btnText.textContent = 'Procesando...';
  else updateBankUI();
}

// --- Registro opcional (Google Apps Script) ---
async function registrarSolicitud(data) {
  if (isPlaceholderUrl(PAYMENT_ENDPOINT)) return { skipped: true };

  const bank = BANK_INFO[data.metodoPago] || {};
  const payload = {
    fecha: new Date().toLocaleString('es-EC', { timeZone: 'America/Guayaquil' }),
    estudiante: data.estudiante,
    cedulaEstudiante: data.cedulaEstudiante,
    nivel: data.nivel,
    representante: data.representante,
    correo: data.correo,
    telefono: data.telefono,
    concepto: data.concepto,
    mes: data.mes,
    monto: Number(data.monto).toFixed(2),
    referencia: data.referencia,
    metodoPago: bank.nombre || data.metodoPago,
    estado: 'Iniciado'
  };

  const formData = new FormData();
  Object.keys(payload).forEach(function (key) { formData.append(key, payload[key]); });

  await fetch(PAYMENT_ENDPOINT, { method: 'POST', body: formData, mode: 'no-cors' });
  return { skipped: false };
}

// --- Envío ---
async function handleSubmit(event) {
  event.preventDefault();
  clearAlert();

  const result = validateForm();
  if (!result.isValid) {
    showAlert('Por favor, corrija los campos marcados antes de continuar.', 'error');
    const firstInvalid = form.querySelector('[aria-invalid="true"], .has-error');
    if (firstInvalid && firstInvalid.focus) firstInvalid.focus({ preventScroll: false });
    return;
  }

  const data = result.data;
  const bank = BANK_INFO[data.metodoPago] || { nombre: 'la entidad seleccionada' };
  const link = PAYMENT_LINKS[data.metodoPago];
  const hasLink = !isPlaceholderUrl(link);

  setLoading(true);
  showAlert('Procesando su solicitud. Por favor, espere...', 'loading');

  try {
    await registrarSolicitud(data);

    if (hasLink) {
      showAlert('Solicitud registrada. Redirigiendo al canal oficial de ' + bank.nombre + '...', 'loading');
      setTimeout(function () { window.open(link, '_blank', 'noopener,noreferrer'); setLoading(false); showAlert('Se abrió el canal de pago de ' + bank.nombre + ' en una nueva pestaña. Complete el pago y conserve su comprobante.', 'success'); }, 500);
      return;
    }

    // Sin link configurado: mostrar instrucciones claras
    showAlert('Solicitud registrada. Para completar el pago en ' + bank.nombre + ', realice la transferencia con los datos mostrados y envíe el comprobante a secretaría al correo ' + bank.correo + ' o preséntelo en ventanilla. (El enlace directo de pago se puede configurar en script.js).', 'success');
    $('bankPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (error) {
    console.error('Error al procesar el pago:', error);
    showAlert('No se pudo procesar la solicitud. Verifique su conexión e intente nuevamente. También puede comunicarse al (05) 233-0149.', 'error');
  } finally {
    if (!hasLink) setLoading(false);
  }
}

// --- Listeners ---
if (form) {
  form.addEventListener('submit', handleSubmit);

  ['estudiante', 'nivel', 'concepto', 'mes', 'monto'].forEach(function (id) {
    const el = $(id);
    if (!el) return;
    const evt = (el.tagName === 'SELECT') ? 'change' : 'input';
    el.addEventListener(evt, updateSummary);
  });

  document.querySelectorAll('input[name="metodoPago"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      setFieldError('metodoPago', '');
      updateBankUI();
      updateSummary();
    });
  });

  const acepto = $('acepto');
  if (acepto) {
    acepto.addEventListener('change', function () {
      if (acepto.checked) setFieldError('acepto', '');
    });
  }

  fieldIds.forEach(function (id) {
    const el = $(id);
    if (!el) return;
    const evt = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(evt, function () {
      if (el.classList && el.classList.contains('has-error')) setFieldError(id, '');
    });
  });
}

// Init
updateSummary();
updateBankUI();
