// script.js

// Elementos del DOM
const form = document.getElementById('estudiante-form');
const formTitle = document.getElementById('form-title');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const idInput = document.getElementById('id');
const cedulaInput = document.getElementById('cedula');
const nombreInput = document.getElementById('nombre');
const apellidoInput = document.getElementById('apellido');
const emailInput = document.getElementById('email');
const telefonoInput = document.getElementById('telefono');
const carreraInput = document.getElementById('carrera');
const semestreInput = document.getElementById('semestre');
const fechaIngresoInput = document.getElementById('fecha_ingreso');
const estadoInput = document.getElementById('estado');
const promedioInput = document.getElementById('promedio');
const tbody = document.querySelector('#estudiantes-table tbody');

// Función para obtener los estudiantes del servidor y renderizar la tabla
async function cargarEstudiantes() {
  try {
    const res = await fetch('/api/estudiantes');
    const estudiantes = await res.json();
    // Vaciar la tabla
    tbody.innerHTML = '';
    estudiantes.forEach((estudiante) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${estudiante.cedula}</td>
        <td>${estudiante.nombre}</td>
        <td>${estudiante.apellido}</td>
        <td>${estudiante.email}</td>
        <td>${estudiante.telefono || ''}</td>
        <td>${estudiante.carrera}</td>
        <td>${estudiante.semestre}</td>
        <td>${estudiante.fecha_ingreso}</td>
        <td>${estudiante.estado}</td>
        <td>${estudiante.promedio.toFixed(2)}</td>
        <td class="actions">
          <button class="edit-btn" data-id="${estudiante.id}">Editar</button>
          <button class="delete-btn" data-id="${estudiante.id}">Eliminar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    console.error('Error al cargar estudiantes:', error);
  }
}

// Función para resetear el formulario a su estado inicial
function resetForm() {
  idInput.value = '';
  form.reset();
  formTitle.textContent = 'Agregar estudiante';
  submitButton.textContent = 'Guardar';
  cancelEditButton.classList.add('hidden');
}

// Manejar envío del formulario
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const estudiante = {
    cedula: cedulaInput.value.trim(),
    nombre: nombreInput.value.trim(),
    apellido: apellidoInput.value.trim(),
    email: emailInput.value.trim(),
    telefono: telefonoInput.value.trim(),
    carrera: carreraInput.value.trim(),
    semestre: semestreInput.value,
    fecha_ingreso: fechaIngresoInput.value,
    estado: estadoInput.value,
    promedio: promedioInput.value,
  };

  // Determinar si es creación o actualización
  const id = idInput.value;
  const method = id ? 'PUT' : 'POST';
  const url = id ? `/api/estudiantes/${id}` : '/api/estudiantes';
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(estudiante),
    });
    const data = await res.json();
    if (!res.ok) {
      // Mostrar errores en caso de validación
      alert((data.errors || data.error).join ? data.errors.join('\n') : data.error);
    } else {
      // Éxito
      resetForm();
      await cargarEstudiantes();
    }
  } catch (error) {
    console.error('Error al guardar estudiante:', error);
  }
});

// Manejar click en botones de la tabla (delegación de eventos)
tbody.addEventListener('click', (e) => {
  const target = e.target;
  if (target.matches('button.edit-btn')) {
    const id = target.dataset.id;
    editarEstudiante(id);
  }
  if (target.matches('button.delete-btn')) {
    const id = target.dataset.id;
    eliminarEstudiante(id);
  }
});

// Función para llenar el formulario con los datos del estudiante a editar
async function editarEstudiante(id) {
  try {
    const res = await fetch(`/api/estudiantes/${id}`);
    if (!res.ok) {
      const data = await res.json();
      alert(data.error);
      return;
    }
    const estudiante = await res.json();
    idInput.value = estudiante.id;
    cedulaInput.value = estudiante.cedula;
    nombreInput.value = estudiante.nombre;
    apellidoInput.value = estudiante.apellido;
    emailInput.value = estudiante.email;
    telefonoInput.value = estudiante.telefono || '';
    carreraInput.value = estudiante.carrera;
    semestreInput.value = estudiante.semestre;
    fechaIngresoInput.value = estudiante.fecha_ingreso;
    estadoInput.value = estudiante.estado;
    promedioInput.value = estudiante.promedio;
    formTitle.textContent = 'Editar estudiante';
    submitButton.textContent = 'Actualizar';
    cancelEditButton.classList.remove('hidden');
  } catch (error) {
    console.error('Error al obtener estudiante:', error);
  }
}

// Función para eliminar un estudiante
async function eliminarEstudiante(id) {
  if (!confirm('¿Está seguro de que desea eliminar este estudiante?')) return;
  try {
    const res = await fetch(`/api/estudiantes/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error);
    } else {
      await cargarEstudiantes();
    }
  } catch (error) {
    console.error('Error al eliminar estudiante:', error);
  }
}

// Manejar cancelación de edición
cancelEditButton.addEventListener('click', () => {
  resetForm();
});

// Cargar estudiantes al inicio
cargarEstudiantes();