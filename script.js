(function () {
  'use strict';

  const PAYMENT_ENDPOINT = '';

  const PAYMENT_LINKS = {
    pichincha: 'https://www.pichincha.com/',
    guayaquil: 'https://www.bancoguayaquil.com/',
    banecuador: 'https://www.banecuador.fin.ec/',
    jeep: 'https://www.coopjeep.fin.ec/'
  };

  const BANK_INFO = {
    pichincha: {
      nombre: 'Banco Pichincha',
      beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
      ruc: 'Pendiente de contrato',
      tipo: 'Pendiente de contrato',
      cuenta: 'Pendiente de contrato',
      correo: 'secretaria@pedroschumacher.edu.ec'
    },
    guayaquil: {
      nombre: 'Banco Guayaquil',
      beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
      ruc: 'Pendiente de contrato',
      tipo: 'Pendiente de contrato',
      cuenta: 'Pendiente de contrato',
      correo: 'secretaria@pedroschumacher.edu.ec'
    },
    banecuador: {
      nombre: 'BanEcuador B.P.',
      beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
      ruc: 'Pendiente de contrato',
      tipo: 'Pendiente de contrato',
      cuenta: 'Pendiente de contrato',
      correo: 'secretaria@pedroschumacher.edu.ec'
    },
    jeep: {
      nombre: 'Cooperativa Jeep',
      beneficiario: 'Unidad Educativa Particular Católica Pedro Schumacher',
      ruc: 'Pendiente de contrato',
      tipo: 'Pendiente de contrato',
      cuenta: 'Pendiente de contrato',
      correo: 'secretaria@pedroschumacher.edu.ec'
    }
  };

  function $(id) { return document.getElementById(id); }
  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
  }
  function norm(v) { return String(v || '').trim().replace(/\s+/g, ' '); }
  function isHttps(u) {
    try {
      return new URL(String(u || '').trim()).protocol === 'https:';
    } catch (e) {
      return false;
    }
  }
  function money(v) {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? '$' + n.toFixed(2) : '$0.00';
  }
  function getMethod() {
    const r = document.querySelector('input[name="metodoPago"]:checked');
    return r ? r.value : 'pichincha';
  }
  function makeFolio() {
    const d = new Date();
    const stamp = d.toISOString().slice(2, 10).replace(/-/g, '');
    return 'PS-' + stamp + '-' + Math.floor(1000 + Math.random() * 9000);
  }

  const menuToggle = $('menuToggle');
  const mainNav = $('mainNav');
  const form = $('paymentForm');
  const submitBtn = $('submitBtn');
  const btnText = $('submitBtnText');
  const formAlert = $('formAlert');
  const fieldIds = [
    'estudiante', 'cedulaEstudiante', 'nivel', 'representante',
    'correo', 'telefono', 'concepto', 'mes', 'monto', 'acepto'
  ];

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

  function showAlert(msg, type) {
    if (!formAlert) return;
    formAlert.textContent = msg;
    formAlert.className = 'form-alert is-visible is-' + type;
    if (formAlert.scrollIntoView) {
      formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function setErr(id, msg) {
    const err = $('err-' + id);
    const el = $(id);
    if (err) err.textContent = msg;
    if (el) {
      el.classList.toggle('has-error', Boolean(msg));
      if (msg) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }
  }

  function updateSummary() {
    const m = getMethod();
    const bank = BANK_INFO[m];
    setText('sum-folio', currentFolio);
    setText('sum-estudiante', norm($('estudiante') && $('estudiante').value) || '—');
    setText('sum-nivel', ($('nivel') && $('nivel').value) || '—');
    setText('sum-concepto', ($('concepto') && $('concepto').value) || '—');
    setText('sum-mes', ($('mes') && $('mes').value) || '—');
    setText('sum-metodo', bank ? bank.nombre : '—');
    setText('sum-monto', money($('monto') && $('monto').value));
  }

  function updateBankUI() {
    const m = getMethod();
    const bank = BANK_INFO[m] || BANK_INFO.pichincha;
    const url = PAYMENT_LINKS[m];
    const ok = isHttps(url);

    setText('bankPanelName', bank.nombre);
    setText('bankBeneficiario', bank.beneficiario);
    setText('bankRuc', bank.ruc);
    setText('bankTipo', bank.tipo);
    setText('bankCuenta', bank.cuenta);
    setText('bankCorreo', bank.correo);

    const directLink = $('bankOpenLink');
    if (directLink) {
      if (ok) {
        directLink.href = url;
        directLink.textContent = 'Abrir portal de ' + bank.nombre;
        directLink.style.display = '';
      } else {
        directLink.removeAttribute('href');
        directLink.style.display = 'none';
      }
    }
    if (btnText) btnText.textContent = 'Generar folio y ver datos';
  }

  function validate() {
    const data = {
      estudiante: norm($('estudiante') && $('estudiante').value),
      cedula: norm($('cedulaEstudiante') && $('cedulaEstudiante').value),
      nivel: (($('nivel') && $('nivel').value) || '').trim(),
      representante: norm($('representante') && $('representante').value),
      correo: norm($('correo') && $('correo').value),
      telefono: norm($('telefono') && $('telefono').value),
      concepto: (($('concepto') && $('concepto').value) || '').trim(),
      mes: (($('mes') && $('mes').value) || '').trim(),
      monto: (($('monto') && $('monto').value) || '').trim(),
      referencia: norm($('referencia') && $('referencia').value),
      acepto: Boolean($('acepto') && $('acepto').checked),
      metodo: getMethod()
    };

    fieldIds.concat('metodoPago').forEach(function (id) { setErr(id, ''); });

    let ok = true;
    if (data.estudiante.length < 5) { setErr('estudiante', 'Ingrese el nombre completo del estudiante.'); ok = false; }
    if (!/^\d{10,15}$/.test(data.cedula)) { setErr('cedulaEstudiante', 'Ingrese una cédula o ID válido (10 a 15 dígitos).'); ok = false; }
    if (!data.nivel) { setErr('nivel', 'Seleccione el nivel educativo.'); ok = false; }
    if (data.representante.length < 5) { setErr('representante', 'Ingrese el nombre completo del representante.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.correo)) { setErr('correo', 'Ingrese un correo válido.'); ok = false; }
    if (!/^\d{7,15}$/.test(data.telefono)) { setErr('telefono', 'Ingrese un teléfono válido (7 a 15 dígitos).'); ok = false; }
    if (!data.concepto) { setErr('concepto', 'Seleccione un concepto.'); ok = false; }
    if (!data.mes) { setErr('mes', 'Seleccione el mes o período.'); ok = false; }
    const nMonto = Number(data.monto);
    if (!Number.isFinite(nMonto) || nMonto <= 0 || nMonto > 10000) { setErr('monto', 'Monto entre $1.00 y $10,000.00.'); ok = false; }
    if (!data.metodo) { setErr('metodoPago', 'Seleccione un método de pago.'); ok = false; }
    if (!data.acepto) { setErr('acepto', 'Debe confirmar los datos.'); ok = false; }
    return { ok: ok, data: data };
  }

  async function onSubmit(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const res = validate();
    if (!res.ok) {
      showAlert('Revise los campos marcados en rojo antes de generar el folio.', 'error');
      const firstInvalid = form && form.querySelector('[aria-invalid="true"], .has-error');
      if (firstInvalid && firstInvalid.focus) firstInvalid.focus();
      return false;
    }

    const data = res.data;
    const bank = BANK_INFO[data.metodo] || BANK_INFO.pichincha;
    const url = PAYMENT_LINKS[data.metodo];

    currentFolio = makeFolio();
    updateSummary();
    updateBankUI();

    if (submitBtn) submitBtn.disabled = true;

    if (isHttps(PAYMENT_ENDPOINT)) {
      try {
        const fd = new FormData();
        const payload = {
          folio: currentFolio,
          estudiante: data.estudiante,
          cedulaEstudiante: data.cedula,
          nivel: data.nivel,
          representante: data.representante,
          correo: data.correo,
          telefono: data.telefono,
          concepto: data.concepto,
          mes: data.mes,
          monto: Number(data.monto).toFixed(2),
          referencia: data.referencia,
          metodoPago: bank.nombre
        };
        Object.keys(payload).forEach(function (k) { fd.append(k, payload[k]); });
        await fetch(PAYMENT_ENDPOINT, { method: 'POST', body: fd, mode: 'no-cors' });
      } catch (err) {
        console.error('Error de registro remoto:', err);
      }
    }

    showAlert(
      'Folio ' + currentFolio + ' generado. Copie los datos de ' + bank.nombre +
      ', transfiera en su banca y envíe el comprobante a ' + bank.correo +
      (isHttps(url) ? ' (o abra el enlace directo en el panel).' : '.'),
      'success'
    );

    const bankPanel = $('bankPanel');
    if (bankPanel && bankPanel.scrollIntoView) {
      bankPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (submitBtn) submitBtn.disabled = false;
    return false;
  }

  if (form) {
    form.removeAttribute('action');
    form.addEventListener('submit', onSubmit);
  }

  document.querySelectorAll('input[name="metodoPago"]').forEach(function (r) {
    r.addEventListener('change', function () {
      setErr('metodoPago', '');
      updateBankUI();
      updateSummary();
    });
  });

  ['estudiante', 'nivel', 'concepto', 'mes', 'monto'].forEach(function (id) {
    const el = $(id);
    if (el) el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', updateSummary);
  });

  fieldIds.forEach(function (id) {
    const el = $(id);
    if (!el) return;
    const evt = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(evt, function () {
      if (el.classList.contains('has-error')) setErr(id, '');
    });
  });

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      const target = $(btn.getAttribute('data-copy-target'));
      if (!target) return;
      const txt = target.textContent.trim();
      try {
        await navigator.clipboard.writeText(txt);
        const prev = btn.textContent;
        btn.textContent = 'Copiado';
        setTimeout(function () { btn.textContent = prev; }, 1500);
      } catch (err) {
        showAlert('Copie manualmente: ' + txt, 'loading');
      }
    });
  });

  updateSummary();
  updateBankUI();
})();
