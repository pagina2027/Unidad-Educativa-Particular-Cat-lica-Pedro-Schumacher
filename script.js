const PAYMENT_ENDPOINT = ''; // Opcional: URL HTTPS de Google Apps Script o backend

// Atajos HTTPS a banca web oficial (verificar vigencia antes de publicar)
const PAYMENT_LINKS = {
  pichincha: 'https://bancaenlinea.pichincha.com/',
  guayaquil: 'https://www.bancoguayaquil.com/',
  banecuador: 'https://www.banecuador.fin.ec/',
  jeep: 'https://www.coopjeep.fin.ec/'
};

const BANK_INFO = {
  pichincha: {
    nombre: 'Banco Pichincha',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'Confirmar en secretaría',
    tipo: 'Confirmar en secretaría',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  guayaquil: {
    nombre: 'Banco Guayaquil',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'Confirmar en secretaría',
    tipo: 'Confirmar en secretaría',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  banecuador: {
    nombre: 'BanEcuador B.P.',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'Confirmar en secretaría',
    tipo: 'Confirmar en secretaría',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  },
  jeep: {
    nombre: 'Cooperativa Jeep',
    beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
    ruc: 'Confirmar en secretaría',
    tipo: 'Confirmar en secretaría',
    cuenta: 'Solicitar en secretaría',
    correo: 'secretaria@pedroschumacher.edu.ec'
  }
};

function $(id) { return document.getElementById(id); }
function normalizeText(value) { return String(value || '').trim().replace(/\s+/g, ' '); }
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function isValidNumeric(value, min, max) { return /^\d+$/.test(value) && value.length >= min && value.length <= max; }
function isValidName(value) { return /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/.test(value); }
function isSafeHttpsUrl(url) {
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
function formatMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return '$0.00';
  return '$' + num.toFixed(2);
}
function getSelectedMethod() {
  const checked = document.querySelector('input[name="metodoPago"]:checked');
  return checked ? checked.value : '';
}
function generateFolio() {
  const now = new Date();
  const stamp = now.toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return 'PS-' + stamp + '-' + rand;
}

const menuToggle = $('menuToggle');
const mainNav = $('mainNav');
const form = $('paymentForm');
const submitBtn = $('submitBtn');
const btnText = $('submitBtnText');
const formAlert = $('formAlert');
const fieldIds = ['estudiante', 'cedulaEstudiante', 'nivel', 'representante', 'correo', 'telefono', 'concepto', 'mes', 'monto', 'acepto'];

let currentFolio = '—';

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

function updateSummary() {
  const estudiante = normalizeText($('estudiante').value);
  const nivel = $('nivel').value;
  const concepto = $('concepto').value;
  const mes = $('mes').value;
  const monto = $('monto').value;
  const method = getSelectedMethod();
  const bank = BANK_INFO[method];

  $('sum-folio').textContent = currentFolio;
  $('sum-estudiante').textContent = estudiante || '—';
  $('sum-nivel').textContent = nivel || '—';
  $('sum-concepto').textContent = concepto || '—';
  $('sum-mes').textContent = mes || '—';
  $('sum-metodo').textContent = bank ? bank.nombre : '—';
  $('sum-monto').textContent = formatMoney(monto);
}

function updateBankUI() {
  const method = getSelectedMethod();
  const bank = BANK_INFO[method] || BANK_INFO.pichincha;
  const hasLink = isSafeHttpsUrl(PAYMENT_LINKS[method]);

  $('bankPanelName').textContent = bank.nombre;
  $('bankBeneficiario').textContent = bank.beneficiario;
  $('bankRuc').textContent = bank.ruc;
  $('bankTipo').textContent = bank.tipo;
  $('bankCuenta').textContent = bank.cuenta;
  $('bankCorreo').textContent = bank.correo;

  if (btnText) {
    btnText.textContent = hasLink
      ? 'Generar folio e ir a ' + bank.nombre
      : 'Generar folio y ver datos';
  }
}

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

  if (!data.estudiante || data.estudiante.length < 5 || !isValidName(data.estudiante)) {
    setFieldError('estudiante', 'Ingrese el nombre completo válido del estudiante.');
    isValid = false;
  }
  if (!isValidNumeric(data.cedulaEstudiante, 10, 15)) {
    setFieldError('cedulaEstudiante', 'Ingrese una cédula o ID válido (10 a 15 dígitos).');
    isValid = false;
  }
  if (!data.nivel) { setFieldError('nivel', 'Seleccione el nivel educativo.'); isValid = false; }
  if (!data.representante || data.representante.length < 5 || !isValidName(data.representante)) {
    setFieldError('representante', 'Ingrese el nombre completo válido del representante.');
    isValid = false;
  }
  if (!isValidEmail(data.correo)) {
    setFieldError('correo', 'Ingrese un correo electrónico válido.');
    isValid = false;
  }
  if (!isValidNumeric(data.telefono, 7, 15)) {
    setFieldError('telefono', 'Ingrese un teléfono válido (7 a 15 dígitos).');
    isValid = false;
  }
  if (!data.concepto) { setFieldError('concepto', 'Seleccione un concepto de pago.'); isValid = false; }
  if (!data.mes) { setFieldError('mes', 'Seleccione el mes o período.'); isValid = false; }

  const montoNum = Number(data.monto);
  if (!Number.isFinite(montoNum) || montoNum <= 0 || montoNum > 10000) {
    setFieldError('monto', 'Ingrese un monto válido entre $1.00 y $10,000.00.');
    isValid = false;
  }
  if (!data.metodoPago) { setFieldError('metodoPago', 'Seleccione un método de pago.'); isValid = false; }
  if (!data.acepto) { setFieldError('acepto', 'Debe confirmar los datos para continuar.'); isValid = false; }

  return { isValid: isValid, data: data };
}

function setLoading(isLoading) {
  if (!submitBtn || !btnText) return;
  submitBtn.disabled = isLoading;
  submitBtn.classList.toggle('is-loading', isLoading);
  if (isLoading) btnText.textContent = 'Generando folio...';
  else updateBankUI();
}

async function registrarSolicitud(data, folio) {
  if (!isSafeHttpsUrl(PAYMENT_ENDPOINT)) return { skipped: true };

  const bank = BANK_INFO[data.metodoPago] || {};
  const payload = {
    folio: folio,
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
    estado: 'Pendiente de comprobante'
  };

  const formData = new FormData();
  Object.keys(payload).forEach(function (key) { formData.append(key, payload[key]); });

  await fetch(PAYMENT_ENDPOINT, { method: 'POST', body: formData, mode: 'no-cors' });
  return { skipped: false };
}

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

  currentFolio = generateFolio();
  updateSummary();
  setLoading(true);

  try {
    await registrarSolicitud(data, currentFolio);

    if (hasLink) {
      window.open(link, '_blank', 'noopener,noreferrer');
      showAlert('Folio ' + currentFolio + ' generado. Se abrió el canal de ' + bank.nombre + ' en una pestaña nueva; envíe su comprobante a ' + bank.correo + '.', 'success');
    } else {
      showAlert('Folio ' + currentFolio + ' generado. Realice la transferencia en ' + bank.nombre + ' con los datos mostrados y envíe su comprobante a ' + bank.correo + '.', 'success');
      $('bankPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } catch (error) {
    console.error('Error al generar folio:', error);
    showAlert('No se pudo registrar el folio en el servidor externo, pero puede conservar el folio ' + currentFolio + ' y contactar a secretaría al (05) 233-0149.', 'error');
  } finally {
    setLoading(false);
  }
}

document.querySelectorAll('.copy-btn').forEach(function (btn) {
  btn.addEventListener('click', async function () {
    const target = $(btn.getAttribute('data-copy-target'));
    if (!target) return;
    const text = target.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = 'Copiado';
      setTimeout(function () { btn.textContent = prev; }, 1600);
    } catch {
      showAlert('Copie manualmente el valor: ' + text, 'loading');
    }
  });
});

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

  fieldIds.forEach(function (id) {
    const el = $(id);
    if (!el) return;
    const evt = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(evt, function () {
      if (el.classList && el.classList.contains('has-error')) setFieldError(id, '');
    });
  });
}

updateSummary();
updateBankUI();
```[cite: 3]
