/**
 * ============================================
 * UNIDAD EDUCATIVA NUEVOS HORIZONTES
 * Lógica del formulario de registro
 * ============================================
 *
 * IMPORTANTE (GitHub Pages):
 * Pega aquí la URL de tu Web App de Google Apps Script.
 * Ejemplo: const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycb.../exec';
 */
const SCRIPT_URL = 'PEGA_AQUI_TU_URL';

// --- Referencias al DOM ---
const form = document.getElementById('registrationForm');
const submitBtn = document.getElementById('submitBtn');
const btnText = submitBtn.querySelector('.btn-submit-text');
const formAlert = document.getElementById('formAlert');

// Campos del formulario
const fields = {
  nombres: document.getElementById('nombres'),
  cedula: document.getElementById('cedula'),
  correo: document.getElementById('correo'),
  telefono: document.getElementById('telefono'),
  curso: document.getElementById('curso'),
  representante: document.getElementById('representante')
};

/**
 * Muestra un mensaje de estado general (éxito, error o carga).
 * @param {string} message - Texto a mostrar.
 * @param {'success'|'error'|'loading'} type - Tipo de alerta.
 */
function showAlert(message, type) {
  formAlert.textContent = message;
  formAlert.className = 'form-alert is-visible is-' + type;
}

/** Oculta la alerta general. */
function clearAlert() {
  formAlert.textContent = '';
  formAlert.className = 'form-alert';
  formAlert.setAttribute('role', 'alert');
}

/**
 * Muestra u oculta el error de un campo específico.
 * @param {string} fieldName - Nombre del campo.
 * @param {string} message - Mensaje de error (vacío para limpiar).
 */
function setFieldError(fieldName, message) {
  const errorEl = document.getElementById('error-' + fieldName);
  const inputEl = fields[fieldName];

  if (errorEl) {
    errorEl.textContent = message;
  }

  if (inputEl) {
    if (message) {
      inputEl.classList.add('has-error');
      inputEl.setAttribute('aria-invalid', 'true');
    } else {
      inputEl.classList.remove('has-error');
      inputEl.removeAttribute('aria-invalid');
    }
  }
}

/** Limpia todos los errores de campos. */
function clearAllFieldErrors() {
  Object.keys(fields).forEach(function (name) {
    setFieldError(name, '');
  });
}

/**
 * Valida un valor de correo electrónico.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  // Patrón práctico para validación de correo en cliente
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Valida un número de cédula/teléfono (solo dígitos, con longitud razonable).
 * @param {string} value
 * @param {number} minLen
 * @param {number} maxLen
 * @returns {boolean}
 */
function isValidNumeric(value, minLen, maxLen) {
  return /^\d+$/.test(value) && value.length >= minLen && value.length <= maxLen;
}

/**
 * Valida un nombre (letras, espacios y caracteres acentuados comunes).
 * @param {string} value
 * @returns {boolean}
 */
function isValidName(value) {
  // Permite letras (incluyendo acentos/ñ), espacios, apóstrofes y guiones
  return /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/.test(value);
}

/**
 * Valida todo el formulario.
 * @returns {{isValid: boolean, data: Object}}
 */
function validateForm() {
  let isValid = true;

  const data = {
    nombres: fields.nombres.value.trim(),
    cedula: fields.cedula.value.trim(),
    correo: fields.correo.value.trim(),
    telefono: fields.telefono.value.trim(),
    curso: fields.curso.value.trim(),
    representante: fields.representante.value.trim()
  };

  // Limpiar errores previos
  clearAllFieldErrors();

  // Nombres completos
  if (!data.nombres) {
    setFieldError('nombres', 'Ingrese los nombres completos del estudiante.');
    isValid = false;
  } else if (data.nombres.length < 5) {
    setFieldError('nombres', 'El nombre es demasiado corto. Ingrese el nombre completo.');
    isValid = false;
  } else if (!isValidName(data.nombres)) {
    setFieldError('nombres', 'El nombre solo debe contener letras y espacios.');
    isValid = false;
  }

  // Cédula
  if (!data.cedula) {
    setFieldError('cedula', 'Ingrese el número de cédula.');
    isValid = false;
  } else if (!isValidNumeric(data.cedula, 6, 15)) {
    setFieldError('cedula', 'Ingrese una cédula válida (solo números, entre 6 y 15 dígitos).');
    isValid = false;
  }

  // Correo
  if (!data.correo) {
    setFieldError('correo', 'Ingrese un correo electrónico.');
    isValid = false;
  } else if (!isValidEmail(data.correo)) {
    setFieldError('correo', 'Ingrese un correo electrónico válido (ej.: nombre@dominio.com).');
    isValid = false;
  }

  // Teléfono
  if (!data.telefono) {
    setFieldError('telefono', 'Ingrese un número de teléfono de contacto.');
    isValid = false;
  } else if (!isValidNumeric(data.telefono, 7, 15)) {
    setFieldError('telefono', 'Ingrese un teléfono válido (solo números, entre 7 y 15 dígitos).');
    isValid = false;
  }

  // Curso / Nivel
  if (!data.curso) {
    setFieldError('curso', 'Seleccione el curso o nivel al que postula.');
    isValid = false;
  }

  // Representante
  if (!data.representante) {
    setFieldError('representante', 'Ingrese el nombre del representante legal.');
    isValid = false;
  } else if (data.representante.length < 5) {
    setFieldError('representante', 'El nombre es demasiado corto. Ingrese el nombre completo.');
    isValid = false;
  } else if (!isValidName(data.representante)) {
    setFieldError('representante', 'El nombre solo debe contener letras y espacios.');
    isValid = false;
  }

  return { isValid: isValid, data: data };
}

/**
 * Activa o desactiva el estado de carga del formulario.
 * @param {boolean} isLoading
 */
function setLoadingState(isLoading) {
  submitBtn.disabled = isLoading;

  if (isLoading) {
    submitBtn.classList.add('is-loading');
    btnText.textContent = 'Enviando registro...';
  } else {
    submitBtn.classList.remove('is-loading');
    btnText.textContent = 'Enviar registro';
  }
}

/**
 * Envía los datos al Google Apps Script usando fetch (FormData).
 * Se usa FormData para maximizar compatibilidad con Apps Script en hosting estático.
 * @param {Object} data - Datos validados del formulario.
 * @returns {Promise<void>}
 */
async function submitToGoogleScript(data) {
  // Armamos el payload con los datos del formulario + marca de tiempo
  const payload = {
    nombres: data.nombres,
    cedula: data.cedula,
    correo: data.correo,
    telefono: data.telefono,
    curso: data.curso,
    representante: data.representante,
    fechaRegistro: new Date().toLocaleString('es-EC', {
      timeZone: 'America/Guayaquil',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  };

  // Usamos FormData para evitar problemas de preflight CORS con Apps Script
  const formData = new FormData();
  Object.keys(payload).forEach(function (key) {
    formData.append(key, payload[key]);
  });

  // Nota: 'no-cors' permite enviar la petición desde GitHub Pages a Apps Script.
  // La respuesta será "opaca" (no legible), pero los datos sí llegan a la hoja.
  const response = await fetch(SCRIPT_URL, {
    method: 'POST',
    body: formData,
    mode: 'no-cors'
  });

  // Con mode: 'no-cors' no podemos leer el cuerpo de la respuesta.
  // Si no hubo excepción de red, consideramos el envío exitoso.
  return response;
}

/**
 * Maneja el envío del formulario.
 * @param {SubmitEvent} event
 */
async function handleSubmit(event) {
  event.preventDefault();
  clearAlert();

  // Verificar que la URL del script esté configurada
  if (!SCRIPT_URL || SCRIPT_URL === 'PEGA_AQUI_TU_URL') {
    showAlert(
      '⚠️ El formulario aún no está conectado. Configure la variable SCRIPT_URL en el archivo script.js con la URL de su Google Apps Script.',
      'error'
    );
    return;
  }

  // Validar
  const result = validateForm();
  if (!result.isValid) {
    showAlert('Por favor, corrija los campos marcados antes de continuar.', 'error');
    // Enfocar el primer campo con error
    const firstInvalid = form.querySelector('.has-error');
    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
    }
    return;
  }

  // Enviar
  setLoadingState(true);
  showAlert('Enviando registro... Por favor, espere un momento.', 'loading');

  try {
    await submitToGoogleScript(result.data);

    // Éxito: limpiar formulario y mostrar confirmación
    form.reset();
    clearAllFieldErrors();
    showAlert(
      '✅ ¡Registro enviado con éxito! Hemos recibido la información del estudiante. Nuestro equipo de admisiones se pondrá en contacto con usted pronto.',
      'success'
    );

    // Llevar la vista a la alerta para que el usuario la vea
    formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (error) {
    console.error('Error al enviar el registro:', error);
    showAlert(
      '❌ No se pudo enviar el registro. Verifique su conexión a internet e intente nuevamente. Si el problema persiste, contáctenos por correo o teléfono.',
      'error'
    );
  } finally {
    setLoadingState(false);
  }
}

// --- Validación en tiempo real (limpia el error al corregir) ---
Object.keys(fields).forEach(function (name) {
  const field = fields[name];
  const eventType = field.tagName === 'SELECT' ? 'change' : 'input';

  field.addEventListener(eventType, function () {
    // Si el campo tenía error, revalidamos solo ese campo al escribir
    if (field.classList.contains('has-error')) {
      // Revalidar de forma simple: ejecutar validación completa pero solo actualizar este campo
      const result = validateForm();
      // Si ya no hay errores globales y la alerta era de error de validación, limpiarla
      if (result.isValid && formAlert.classList.contains('is-error')) {
        clearAlert();
      }
    }
  });
});

// --- Envío del formulario ---
form.addEventListener('submit', handleSubmit);
