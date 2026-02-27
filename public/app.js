document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registroForm');
    const submitBtn = document.getElementById('submitBtn');
    const submitBtnText = document.getElementById('submitBtnText');
    const spinner = document.getElementById('spinner');
    const statusMessage = document.getElementById('statusMessage');
    const tableBody = document.getElementById('tableBody');
    const tableSpinner = document.getElementById('tableSpinner');

    // Elementos para el modo edición
    const formTitle = document.getElementById('formTitle');
    const formSubtitle = document.getElementById('formSubtitle');
    const btnNuevoRegistro = document.getElementById('btnNuevoRegistro');
    const registroIdInput = document.getElementById('registro_id');

    // Estado local de los registros
    let registros = [];

    // Auto update year and month when date is selected
    const dateInput = document.getElementById('fecha');
    const yearInput = document.getElementById('año');
    const monthInput = document.getElementById('mes');

    dateInput.addEventListener('change', (e) => {
        if (e.target.value) {
            const date = new Date(e.target.value);
            yearInput.value = date.getFullYear();
            monthInput.value = date.getMonth() + 1;
        }
    });

    // Cambiar el formulario a modo "Nuevo"
    btnNuevoRegistro.addEventListener('click', () => {
        form.reset();
        registroIdInput.value = '';
        formTitle.textContent = 'Nuevo Registro';
        formSubtitle.textContent = 'Ingrese los datos para registrar en Azure SQL Database';
        submitBtnText.textContent = 'Guardar Registro';
        btnNuevoRegistro.style.display = 'none';
        statusMessage.style.display = 'none';
    });

    // Cargar registros al inicio
    fetchRegistros();

    function showStatus(message, isSuccess) {
        statusMessage.textContent = message;
        statusMessage.className = 'status-message';
        statusMessage.style.display = 'block';
        if (isSuccess) {
            statusMessage.classList.add('status-success');
        } else {
            statusMessage.classList.add('status-error');
        }
    }

    // --- LEER (GET) ---
    async function fetchRegistros() {
        tableSpinner.style.display = 'block';
        tableBody.innerHTML = '';
        try {
            const response = await fetch('/api/registros');
            if (response.ok) {
                registros = await response.json();
                renderTable(registros);
            } else {
                console.error('Error al cargar registros');
            }
        } catch (error) {
            console.error('Error de red:', error);
        } finally {
            tableSpinner.style.display = 'none';
        }
    }

    function renderTable(data) {
        tableBody.innerHTML = '';
        if (data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay registros disponibles.</td></tr>';
            return;
        }

        data.forEach(item => {
            // Formatear la fecha para mostrar (asumiendo formato ISO desde DB)
            const fechaStr = item.fecha ? new Date(item.fecha).toLocaleDateString() : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${item.id}</strong></td>
                <td>${item.dni || ''}</td>
                <td>${fechaStr}</td>
                <td>${item.departamento || ''}</td>
                <td><span class="status-indicator" style="background: rgba(156, 163, 175, 0.1); border: 1px solid rgba(156, 163, 175, 0.2); color: var(--text-secondary); width: fit-content;">${item.muerte_violenta || ''}</span></td>
                <td class="action-buttons">
                    <button type="button" class="btn-action btn-edit" data-id="${item.id}" title="Editar">
                        <i class="fa-solid fa-pen" style="pointer-events: none;"></i>
                    </button>
                    <button type="button" class="btn-action btn-delete" data-id="${item.id}" title="Eliminar">
                        <i class="fa-solid fa-trash" style="pointer-events: none;"></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(tr);
        });

        // Add event listeners to new buttons
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => handleEditClick(e.target.dataset.id));
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => handleDeleteClick(e.target.dataset.id));
        });
    }

    // --- PREPARAR ACTUALIZACIÓN (Cargar datos en el formulario) ---
    function handleEditClick(id) {
        const registro = registros.find(r => r.id == id);
        if (!registro) return;

        // Cambiar UI del formulario
        formTitle.textContent = 'Editar Registro';
        formSubtitle.textContent = `Actualizando el registro ID: ${id}`;
        submitBtnText.textContent = 'Actualizar Registro';
        btnNuevoRegistro.style.display = 'block';
        statusMessage.style.display = 'none';

        // Llenar campos
        registroIdInput.value = registro.id;
        document.getElementById('dni').value = registro.dni || '';
        document.getElementById('sexo').value = registro.sexo || '';
        document.getElementById('edad').value = registro.edad || '';
        document.getElementById('estado_civil').value = registro.estado_civil || '';
        document.getElementById('nivel_instruccion').value = registro.nivel_instruccion || '';
        document.getElementById('etnia').value = registro.etnia || '';
        document.getElementById('departamento').value = registro.departamento || '';
        document.getElementById('provincia').value = registro.provincia || '';
        document.getElementById('distrito').value = registro.distrito || '';

        // Formatear fecha para el input type="date" (YYYY-MM-DD)
        if (registro.fecha) {
            const d = new Date(registro.fecha);
            const formattedDate = d.toISOString().split('T')[0];
            document.getElementById('fecha').value = formattedDate;
        } else {
            document.getElementById('fecha').value = '';
        }

        document.getElementById('año').value = registro.año || '';
        document.getElementById('mes').value = registro.mes || '';
        document.getElementById('tipo_lugar').value = registro.tipo_lugar || '';
        document.getElementById('institucion').value = registro.institucion || '';
        document.getElementById('muerte_violenta').value = registro.muerte_violenta || '';
        document.getElementById('tipo_seguro').value = registro.tipo_seguro || '';

        // Hacer scroll suave hacia el formulario (útil en móviles)
        form.scrollIntoView({ behavior: 'smooth' });
    }

    // --- ELIMINAR (DELETE) ---
    async function handleDeleteClick(id) {
        if (!confirm(`¿Estás seguro que deseas eliminar el registro ID ${id}? Esta acción no se puede deshacer.`)) {
            return;
        }

        try {
            const response = await fetch(`/api/registros/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                showStatus('✅ Registro eliminado correctamente.', true);
                fetchRegistros(); // Recargar tabla

                // Si estábamos editando el mismo que eliminamos, resetear form
                if (registroIdInput.value == id) {
                    btnNuevoRegistro.click();
                }
            } else {
                const result = await response.json();
                showStatus(`❌ Error al eliminar: ${result.error}`, false);
            }
        } catch (error) {
            console.error('Error:', error);
            showStatus('❌ Error de red al intentar eliminar.', false);
        }
    }

    // --- CREAR Y ACTUALIZAR (POST / PUT) ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        submitBtn.disabled = true;
        spinner.style.display = 'block';
        statusMessage.style.display = 'none';

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const isEditMode = data.id !== '';

        data.edad = parseInt(data.edad, 10);
        data.año = parseInt(data.año, 10);
        data.mes = parseInt(data.mes, 10);

        const url = isEditMode ? `/api/registros/${data.id}` : '/api/insertar';
        const method = isEditMode ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                const actionMsg = isEditMode ? 'actualizado' : 'insertado';
                showStatus(`✅ Registro ${actionMsg} exitosamente`, true);

                // Recargar tabla con nuevos datos
                fetchRegistros();

                if (!isEditMode) {
                    form.reset();
                }
            } else {
                showStatus(`❌ Error: ${result.error} - ${result.details || ''}`, false);
            }
        } catch (error) {
            showStatus(`❌ Error de red al intentar conectar con el servidor.`, false);
            console.error(error);
        } finally {
            submitBtn.disabled = false;
            spinner.style.display = 'none';
        }
    });
});
