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

  const $ = (id) => document.getElementById(id);
  const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  const norm = (v) => String(v || '').trim().replace(/\s+/g, ' ');
  const isHttps = (u) => {
    try { return new URL(String(u || '').trim()).protocol === 'https:'; } catch { return false; }
  };
  const money = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? '$' + n.toFixed(2) : '$0.00';
  };
  const getMethod = () => {
    const r = document.querySelector('input[name="metodoPago"]:checked');
    return r ? r.value : 'pichincha';
  };
  const makeFolio = () => {
    const d = new Date();
    const stamp = d.toISOString().slice(2, 10).replace(/-/g, '');
    return 'PS-' + stamp + '-' + Math.floor(1000 + Math.random() * 9000);
  };

  const form = $('paymentForm');
  const submitBtn = $('submitBtn');
  const btnText = $('submitBtnText');
  const formAlert = $('formAlert');
  let currentFolio = '—';

  function showAlert(msg, type) {
    if (!formAlert) return;
    formAlert.textContent = msg;
    formAlert.className = 'form-alert is-visible is-' + type;
    formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
    setText('sum-estudiante', norm($('estudiante')?.value) || '—');
    setText('sum-nivel', $('nivel')?.value || '—');
    setText('sum-concepto', $('concepto')?.value || '—');
    setText('sum-mes', $('mes')?.value || '—');
    setText('sum-metodo', bank ? bank.nombre : '—');
    setText('sum-monto', money($('monto')?.value));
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
      estudiante: norm($('estudiante')?.value),
      cedula: norm($('cedulaEstudiante')?.value),
      nivel: ($('nivel')?.value || '').trim(),
      representante: norm($('representante')?.value),
      correo: norm($('correo')?.value),
      telefono: norm($('telefono')?.value),
      concepto: ($('concepto')?.value || '').trim(),
      mes: ($('mes')?.value || '').trim(),
      monto: ($('monto')?.value || '').trim(),
      referencia: norm($('referencia')?.value),
      acepto: Boolean($('acepto')?.checked),
      metodo: getMethod()
    };

    ['estudiante', 'cedulaEstudiante', 'nivel', 'representante', 'correo', 'telefono', 'concepto', 'mes', 'monto', 'acepto', 'metodoPago']
      .forEach((id) => setErr(id, ''));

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
    return { ok, data };
  }

  async function onSubmit(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const { ok, data } = validate();
    if (!ok) {
      showAlert('Revise los campos marcados en rojo antes de generar el folio.', 'error');
      return false;
    }

    currentFolio = makeFolio();
    updateSummary();
    updateBankUI();

    const bank = BANK_INFO[data.metodo] || BANK_INFO.pichincha;
    const url = PAYMENT_LINKS[data.metodo];

    if (isHttps(PAYMENT_ENDPOINT)) {
      try {
        const fd = new FormData();
        Object.entries({ ...data, folio: currentFolio, metodoPago: bank.nombre }).forEach(([k, v]) => fd.append(k, v));
        await fetch(PAYMENT_ENDPOINT, { method: 'POST', body: fd, mode: 'no-cors' });
      } catch (_) {}
    }

    showAlert(
      'Folio ' + currentFolio + ' generado. Copie los datos de ' + bank.nombre +
      ', transfiera desde su banca y envíe el comprobante a ' + bank.correo +
      (isHttps(url) ? ' (o use el enlace directo en el panel).' : '.'),
      'success'
    );
    $('bankPanel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return false;
  }

  if (form) {
    form.removeAttribute('action');
    form.addEventListener('submit', onSubmit);
  }
  if (submitBtn && (!form || submitBtn.type !== 'submit')) {
    submitBtn.addEventListener('click', onSubmit);
  }

  document.querySelectorAll('input[name="metodoPago"]').forEach((r) => {
    r.addEventListener('change', () => { setErr('metodoPago', ''); updateBankUI(); updateSummary(); });
  });
  ['estudiante', 'nivel', 'concepto', 'mes', 'monto'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', updateSummary);
  });

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = $(btn.getAttribute('data-copy-target'));
      if (!target) return;
      const txt = target.textContent.trim();
      try {
        await navigator.clipboard.writeText(txt);
        const prev = btn.textContent;
        btn.textContent = 'Copiado';
        setTimeout(() => { btn.textContent = prev; }, 1500);
      } catch {
        showAlert('Copie manualmente: ' + txt, 'loading');
      }
    });
  });

  updateSummary();
  updateBankUI();
})();
