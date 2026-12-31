/**
 * ============================================
 * U.E.P.C. PEDRO SCHUMACHER
 * Portal de pago de colegiaturas - script.js
 * ============================================
 *
 * CONFIGURACION (IMPORTANTE):
 * 1) PAYMENT_LINKS: pega aqui los enlaces OFICIALES de pago/recaudacion de cada institucion.
 *    - Deben ser URLs HTTPS (por seguridad).
 *    - Si lo dejas como "PEGA_AQUI_...", el boton mostrara los datos bancarios para transferencia.
 *
 * 2) BANK_INFO: completa los datos reales (cuenta, RUC, tipo) confirmados por secretaria.
 *
 * 3) PAYMENT_ENDPOINT (opcional): URL HTTPS de Google Apps Script / backend propio para registrar la solicitud.
 *    - Usa solo un endpoint de la institucion y controla el acceso a los datos.
 */

const PAYMENT_ENDPOINT = 'PEGA_AQUI_TU_URL'; // Opcional: para registrar solicitudes

// Enlaces oficiales (canales de pago) de cada entidad. Si la institución tiene un link de recaudo/botón de pagos específico, reemplázalo aquí.
const PAYMENT_LINKS = {
  pichincha: 'https://www.pichincha.com/pago-servicios/personas-pagos',   // Pago de Servicios (oficial)
  guayaquil: 'https://www.bancoguayaquil.com/pago-de-servicios/',          // Pago de Servicios (oficial)
  banecuador: 'https://www.banecuador.fin.ec/todo-pago/',                  // Todo Pago (oficial)
  jeep: 'https://www.jep.coop/app/jepvirtual/'                             // JEPVirtual (oficial)
};

const BANK_INFO = {
  pichincha: {
    nombre: 'Banco Pichincha',
    beneficiario: 'Unidad Educativa Particular Catolica Pedro Schumacher',
    ruc: 'Por confirmar en secretaria',
    tipo: 'Por confirmar en secretaria',
    cuenta: 'Solicitar en secretaria',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  guayaquil: {
    nombre: 'Banco Guayaquil',
    beneficiario: 'Unidad Educativa Particular Catolica Pedro Schumacher',
    ruc: 'Por confirmar en secretaria',
    tipo: 'Por confirmar en secretaria',
    cuenta: 'Solicitar en secretaria',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  banecuador: {
    nombre: 'BanEcuador B.P.',
    beneficiario: 'Unidad Educativa Particular Catolica Pedro Schumacher',
    ruc: 'Por confirmar en secretaria',
    tipo: 'Por confirmar en secretaria',
    cuenta: 'Solicitar en secretaria',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  jeep: {
    nombre: 'Cooperativa Jeep',
    beneficiario: 'Unidad Educativa Particular Catolica Pedro Schumacher',
    ruc: 'Por confirmar en secretaria',
    tipo: 'Por confirmar en secretaria',
    cuenta: 'Solicitar en secretaria',
    correo: 'secretaria@pedroschumacher.edu.ec'
  }
};

// --- Utilidades ---
function $(id) { return document.getElementById(id); }
function normalizeText(value) { return String(value || '').trim().replace(/\s+/g, ' '); }
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function isValidNumeric(value, min, max) { return /^\d+$/.test(value) && value.length >= min && value.length <= max; }
function isValidName(value) { return /^[A-Za-z\u00C1\u00C9\u00CD\u00D3\u00DA\u00DC\u00D1\u00E1\u00E9\u00ED\u00F3\u00FA\u00FC\u00F1' .-]+$/.test(value); }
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
function isSafeHttpsUrl(url) {
  if (isPlaceholderUrl(url)) return false;
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
}
function escapeText(value) {
  return String(value || '');
}

// --- DOM ---
const menuToggle = $('menuToggle');
const mainNav = $('mainNav');
const form = $('paymentForm');
const submitBtn = $('submitBtn');
const btnText = $('submitBtnText');
const formAlert = $('formAlert');

const fieldIds = ['estudiante', 'cedulaEstudiante', 'nivel', 'representante', 'correo', 'telefono', 'concepto', 'mes', 'monto', 'acepto'];

// --- Menu movil ---
if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', function () {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar menu' : 'Abrir menu');
  });
  mainNav.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menu');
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

// --- Panel bancario y boton ---
function updateBankUI() {
  const method = getSelectedMethod();
  const bank = BANK_INFO[method] || BANK_INFO.pichincha;
  const link = PAYMENT_LINKS[method];
  const hasLink = isSafeHttpsUrl(link);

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

// --- Validacion ---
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

// --- Registro opcional (Google Apps Script / backend propio) ---
async function registrarSolicitud(data) {
  if (!isSafeHttpsUrl(PAYMENT_ENDPOINT)) {
    return { skipped: true };
  }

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

  // FormData: compatible con Google Apps Script en hosting estatico.
  const formData = new FormData();
  Object.keys(payload).forEach(function (key) { formData.append(key, payload[key]); });

  await fetch(PAYMENT_ENDPOINT, { method: 'POST', body: formData, mode: 'no-cors' });
  return { skipped: false };
}

// --- Envio ---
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
  const bank = BANK_INFO[data.metodoPago] || { nombre: 'la entidad seleccionada', correo: 'secretaria@pedroschumacher.edu.ec' };
  const link = PAYMENT_LINKS[data.metodoPago];
  const hasLink = isSafeHttpsUrl(link);

  // Si hay un link configurado pero no es HTTPS seguro, bloquear.
  if (!isPlaceholderUrl(link) && !hasLink) {
    showAlert('El enlace de pago configurado no es seguro. Use un enlace oficial HTTPS.', 'error');
    return;
  }

  setLoading(true);
  showAlert('Procesando su solicitud. Por favor, espere...', 'loading');

  try {
    await registrarSolicitud(data);

    if (hasLink) {
      showAlert('Abriendo el canal oficial de ' + bank.nombre + '...', 'loading');
      setTimeout(function () {
        window.open(link, '_blank', 'noopener,noreferrer');
        setLoading(false);
        showAlert('Se abrió el canal de pago de ' + bank.nombre + ' en una nueva pestaña. Complete el pago y conserve su comprobante.', 'success');
      }, 500);
      return;
    }

    // Sin link configurado: mostrar instrucciones claras
    showAlert('Para completar el pago en ' + bank.nombre + ', confirme los datos bancarios con secretaría, realice la transferencia o depósito y envíe el comprobante a ' + bank.correo + ' o preséntelo en ventanilla.', 'success');
    $('bankPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (error) {
    console.error('Error al procesar el pago:', error);
    showAlert('No se pudo procesar la solicitud. Verifique su conexion e intente nuevamente. Tambien puede comunicarse al (05) 233-0149.', 'error');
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

// --- Acordeones informativos (Conoce la UEPS) ---
document.querySelectorAll('.accordion-button').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const item = btn.closest('.accordion-item');
    if (!item) return;
    const isOpen = item.getAttribute('data-open') === 'true';
    item.setAttribute('data-open', String(!isOpen));
    btn.setAttribute('aria-expanded', String(!isOpen));
  });
});

// --- Copiar número de teléfono en la sección de ubicación ---
const copyPhoneBtn = $('copyPhoneBtn');
if (copyPhoneBtn) {
  copyPhoneBtn.addEventListener('click', function () {
    const phone = '(05) 233-0149';
    const original = copyPhoneBtn.innerHTML;
    const setFeedback = function (msg) {
      copyPhoneBtn.innerHTML = msg;
      setTimeout(function () { copyPhoneBtn.innerHTML = original; }, 2000);
    };
    try {
      const ta = document.createElement('textarea');
      ta.value = phone;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      setFeedback(ok ? '¡Copiado!' : 'No se pudo copiar');
    } catch (e) {
      setFeedback('No se pudo copiar');
    }
  });
}