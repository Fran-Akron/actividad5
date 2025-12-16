const factorKeys = Array.from({ length: 12 }, (_, idx) => (idx + 8).toString());
const STORAGE_KEY = 'nuam_calificaciones';
const tableBody = document.querySelector('#tablaCalificaciones tbody');
const formPanel = document.getElementById('formPanel');
const cargaPanel = document.getElementById('cargaPanel');
const form = document.getElementById('calificacionForm');
const $ = (id) => document.getElementById(id);
let selectedId = null;
let editingId = null;

const state = {
  registros: cargarDesdeStorage(),
  filtros: { mercado: '', origen: '', periodo: '' },
};

document.addEventListener('DOMContentLoaded', () => {
  inicializarFactoresYMontos();
  renderTabla();
  configurarFiltros();
  configurarBotones();
  cargarFiltrosDesdePrimeraFila();
});

function cargarDesdeStorage() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.warn('No se pudo leer storage, usando arreglo vacío', e);
    return [];
  }
}

function guardarEnStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.registros));
}

function configurarFiltros() {
  $('btnBuscar').addEventListener('click', renderTabla);
  $('btnLimpiar').addEventListener('click', () => {
    state.filtros = { mercado: '', origen: '', periodo: '' };
    $('filtroMercado').value = '';
    $('filtroOrigen').value = '';
    $('filtroPeriodo').value = '';
    renderTabla();
  });

  ['Mercado', 'Origen', 'Periodo'].forEach((campo) => {
    const select = $(`filtro${campo}`);
    select.addEventListener('change', () => {
      state.filtros[campo.toLowerCase()] = select.value;
    });
  });
}

function configurarBotones() {
  $('btnIngresar').addEventListener('click', () => abrirFormulario());
  $('btnCerrarFormulario').addEventListener('click', cerrarFormulario);
  $('btnResetForm').addEventListener('click', () => {
    form.reset();
    limpiarFactoresYMontos();
  });
  $('btnCalcular').addEventListener('click', calcularFactores);
  $('btnLimpiarMontos').addEventListener('click', limpiarMontos);
  $('btnModificar').addEventListener('click', () => abrirFormulario(true));
  $('btnEliminar').addEventListener('click', eliminarRegistroSeleccionado);
  $('btnCargaMasiva').addEventListener('click', () => {
    cargaPanel.classList.remove('hidden');
    formPanel.classList.add('hidden');
  });
  $('btnCerrarCarga').addEventListener('click', () => {
    cargaPanel.classList.add('hidden');
    limpiarPreview();
  });
  $('btnSubir').addEventListener('click', procesarArchivoCsv);

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    guardarFormulario();
  });
}

function inicializarFactoresYMontos() {
  const montosContainer = document.getElementById('montosContainer');
  const factoresContainer = document.getElementById('factoresContainer');

  factorKeys.forEach((key) => {
    const montoLabel = document.createElement('label');
    montoLabel.innerHTML = `<span>Monto columna ${key}</span><input type="number" step="0.00000001" min="0" id="monto_${key}" placeholder="0">`;
    montosContainer.appendChild(montoLabel);

    const factorLabel = document.createElement('label');
    factorLabel.innerHTML = `<span>Factor ${key}</span><input type="number" step="0.00000001" min="0" max="1" id="factor_${key}" placeholder="0">`;
    factoresContainer.appendChild(factorLabel);
    factorLabel.querySelector('input').addEventListener('input', validarSumaFactores);
  });
}

function cargarFiltrosDesdePrimeraFila() {
  if (state.registros.length === 0) return;
  const { mercado, periodo } = state.registros[0];
  document.getElementById('filtroMercado').value = mercado;
  document.getElementById('filtroPeriodo').value = periodo;
  state.filtros.mercado = mercado;
  state.filtros.periodo = periodo;
}

function limpiarMontos() {
  factorKeys.forEach((k) => (document.getElementById(`monto_${k}`).value = ''));
}

function limpiarFactoresYMontos() {
  factorKeys.forEach((k) => {
    document.getElementById(`monto_${k}`).value = '';
    document.getElementById(`factor_${k}`).value = '';
  });
  actualizarEstadoFactores(0);
  editingId = null;
  selectedId = null;
  document.getElementById('btnModificar').disabled = true;
  document.getElementById('btnEliminar').disabled = true;
}

function calcularFactores() {
  const montos = factorKeys.map((k) => Number(document.getElementById(`monto_${k}`).value) || 0);
  const suma = montos.reduce((acc, val) => acc + val, 0);
  if (suma === 0) {
    alert('Ingresa montos mayores a 0 para calcular factores.');
    return;
  }
  montos.forEach((monto, idx) => {
    const factor = monto / suma;
    document.getElementById(`factor_${factorKeys[idx]}`).value = factor.toFixed(8);
  });
  validarSumaFactores();
}

function actualizarEstadoFactores(total) {
  const status = document.getElementById('factorStatus');
  const excede = total > 1 + 1e-8;
  status.textContent = `Suma de factores 8-19: ${total.toFixed(8)}`;
  status.style.background = excede ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.12)';
}

function validarSumaFactores() {
  const suma = factorKeys.reduce((acc, key) => acc + (Number(document.getElementById(`factor_${key}`).value) || 0), 0);
  actualizarEstadoFactores(suma);
  return suma <= 1 + 1e-8;
}

function abrirFormulario(isEdit = false) {
  if (isEdit && !selectedId) {
    alert('Selecciona un registro para modificar.');
    return;
  }
  formPanel.classList.remove('hidden');
  cargaPanel.classList.add('hidden');

  if (isEdit) {
    document.getElementById('formTitle').textContent = 'Modificar calificación';
    const registro = state.registros.find((r) => r.id === selectedId);
    if (!registro) return;
    editingId = registro.id;
    $('mercado').value = registro.mercado;
    $('periodo').value = registro.periodo;
    $('instrumento').value = registro.instrumento;
    $('secuencia').value = registro.secuencia;
    $('fechaPago').value = registro.fechaPago;
    $('descripcion').value = registro.descripcion;
    $('origen').value = registro.origen;
    $('factorActualizacion').value = registro.factorActualizacion || 0;
    $('isfut').checked = registro.isfut;
    $('noInscrito').checked = registro.noInscrito;
    factorKeys.forEach((k) => {
      document.getElementById(`factor_${k}`).value = registro.factores?.[k] ?? '';
      document.getElementById(`monto_${k}`).value = '';
    });
    validarSumaFactores();
  } else {
    document.getElementById('formTitle').textContent = 'Ingresar calificación';
    form.reset();
    limpiarFactoresYMontos();
    if (state.filtros.mercado) $('mercado').value = state.filtros.mercado;
    if (state.filtros.periodo) $('periodo').value = state.filtros.periodo;
  }
}

function cerrarFormulario() {
  formPanel.classList.add('hidden');
  editingId = null;
}

function obtenerFactoresDesdeFormulario() {
  const factores = {};
  factorKeys.forEach((k) => {
    const val = Number(document.getElementById(`factor_${k}`).value);
    factores[k] = isNaN(val) ? 0 : Number(val.toFixed(8));
  });
  return factores;
}

function guardarFormulario() {
  if (!validarSumaFactores()) {
    alert('La suma de los factores 8 al 19 debe ser menor o igual a 1.');
    return;
  }

  const nuevoRegistro = {
    id: editingId || crypto.randomUUID(),
    mercado: $('mercado').value,
    periodo: $('periodo').value,
    instrumento: $('instrumento').value.trim(),
    secuencia: Number($('secuencia').value),
    fechaPago: $('fechaPago').value,
    descripcion: $('descripcion').value.trim(),
    origen: $('origen').value,
    factorActualizacion: Number($('factorActualizacion').value) || 0,
    isfut: $('isfut').checked,
    noInscrito: $('noInscrito').checked,
    factores: obtenerFactoresDesdeFormulario(),
    fuente: editingId ? 'Modificado' : 'Manual',
    actualizado: new Date().toISOString(),
  };

  const indiceExistente = state.registros.findIndex((r) => r.id === editingId);
  if (indiceExistente >= 0) {
    state.registros[indiceExistente] = nuevoRegistro;
  } else {
    state.registros.push(nuevoRegistro);
  }

  guardarEnStorage();
  renderTabla();
  cerrarFormulario();
  limpiarFactoresYMontos();
}

function renderTabla() {
  const filas = state.registros
    .filter((r) => (state.filtros.mercado ? r.mercado === state.filtros.mercado : true))
    .filter((r) => (state.filtros.origen ? r.origen === state.filtros.origen : true))
    .filter((r) => (state.filtros.periodo ? String(r.periodo) === state.filtros.periodo : true));

  tableBody.innerHTML = '';

  if (filas.length === 0) {
    const tr = document.createElement('tr');
    tr.classList.add('empty');
    const td = document.createElement('td');
    td.colSpan = 22;
    td.textContent = 'Sin resultados. Usa "Ingresar" o "Carga masiva".';
    tr.appendChild(td);
    tableBody.appendChild(tr);
    return;
  }

  filas.forEach((registro) => {
    const tr = document.createElement('tr');
    tr.dataset.id = registro.id;
    tr.addEventListener('click', () => seleccionarFila(registro.id, tr));

    const selector = document.createElement('td');
    selector.innerHTML = '<input type="radio" name="selectedRow">';
    tr.appendChild(selector);

    const cells = [
      registro.periodo,
      registro.mercado,
      registro.instrumento,
      registro.fechaPago,
      registro.descripcion,
      registro.secuencia,
      registro.isfut ? 'Sí' : 'No',
      registro.origen,
      registro.fuente || 'Manual',
      (registro.factorActualizacion || 0).toFixed(8),
      ...factorKeys.map((k) => (registro.factores?.[k] ?? 0).toFixed(8)),
    ];

    cells.forEach((value) => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });

    tableBody.appendChild(tr);
  });
}

function seleccionarFila(id, rowElement) {
  selectedId = id;
  document.querySelectorAll('#tablaCalificaciones tbody tr').forEach((tr) => tr.classList.remove('selected'));
  rowElement.classList.add('selected');
  document.getElementById('btnModificar').disabled = false;
  document.getElementById('btnEliminar').disabled = false;
}

function eliminarRegistroSeleccionado() {
  if (!selectedId) {
    alert('Selecciona un registro para eliminar.');
    return;
  }
  if (!confirm('¿Eliminar la calificación seleccionada?')) return;
  state.registros = state.registros.filter((r) => r.id !== selectedId);
  selectedId = null;
  guardarEnStorage();
  renderTabla();
  document.getElementById('btnModificar').disabled = true;
  document.getElementById('btnEliminar').disabled = true;
}

function procesarArchivoCsv() {
  const input = document.getElementById('archivoCsv');
  const archivo = input.files?.[0];
  if (!archivo) {
    alert('Selecciona un archivo CSV.');
    return;
  }

  const lector = new FileReader();
  lector.onload = (e) => {
    const contenido = e.target.result;
    manejarContenidoCsv(contenido);
  };
  lector.readAsText(archivo);
}

function manejarContenidoCsv(texto) {
  const filas = texto.trim().split(/\r?\n/).map((line) => line.split(','));
  const cabecera = filas.shift();
  if (!cabecera) return;

  const columnasEsperadas = ['mercado', 'periodo', 'instrumento', 'origen', 'fecha_pago', 'descripcion', 'secuencia', 'isfut', 'factor_actualizacion', ...factorKeys.map((k) => `factor${k}`)];
  const normalizar = (s) => s.trim().toLowerCase();
  const cabeceraNormalizada = cabecera.map(normalizar);

  const faltantes = columnasEsperadas.filter((col) => !cabeceraNormalizada.includes(col));
  if (faltantes.length) {
    alert(`Faltan columnas requeridas: ${faltantes.join(', ')}`);
    return;
  }

  const idx = Object.fromEntries(columnasEsperadas.map((col) => [col, cabeceraNormalizada.indexOf(col)]));
  const previewHead = document.getElementById('previewHead');
  const previewBody = document.getElementById('previewBody');
  previewHead.innerHTML = '';
  previewBody.innerHTML = '';
  cabecera.forEach((h) => {
    const th = document.createElement('th');
    th.textContent = h;
    previewHead.appendChild(th);
  });

  let agregados = 0;
  let actualizados = 0;

  filas.forEach((cols) => {
    if (cols.length < cabecera.length) return;
    const base = {
      mercado: cols[idx.mercado],
      periodo: cols[idx.periodo],
      instrumento: cols[idx.instrumento],
      origen: cols[idx.origen],
      fechaPago: cols[idx.fecha_pago],
      descripcion: cols[idx.descripcion],
      secuencia: Number(cols[idx.secuencia]),
      isfut: ['1', 'true', 'si', 'sí'].includes(cols[idx.isfut]?.toLowerCase()),
      factorActualizacion: Number(cols[idx.factor_actualizacion]) || 0,
      factores: {},
      fuente: 'Archivo',
      actualizado: new Date().toISOString(),
      id: crypto.randomUUID(),
    };

    factorKeys.forEach((k) => {
      const valor = Number(cols[idx[`factor${k}`]]) || 0;
      base.factores[k] = Number(valor.toFixed(8));
    });

    const existente = state.registros.find(
      (r) => r.mercado === base.mercado && r.periodo === base.periodo && r.instrumento === base.instrumento && r.secuencia === base.secuencia
    );

    if (existente) {
      Object.assign(existente, { ...base, id: existente.id });
      actualizados += 1;
    } else {
      state.registros.push(base);
      agregados += 1;
    }

    const tr = document.createElement('tr');
    cols.forEach((valor) => {
      const td = document.createElement('td');
      td.textContent = valor;
      tr.appendChild(td);
    });
    previewBody.appendChild(tr);
  });

  document.getElementById('preview').classList.remove('hidden');
  const mensaje = document.getElementById('cargaMensaje');
  mensaje.textContent = `Carga procesada. Agregados: ${agregados}, actualizados: ${actualizados}.`;
  guardarEnStorage();
  renderTabla();
}

function limpiarPreview() {
  document.getElementById('archivoCsv').value = '';
  document.getElementById('preview').classList.add('hidden');
  document.getElementById('previewHead').innerHTML = '';
  document.getElementById('previewBody').innerHTML = '';
  document.getElementById('cargaMensaje').textContent = '';
}
