<script>
	import { untrack } from 'svelte';
	import Modal from '../common/Modal.svelte';
	import Alert from '../common/Alert.svelte';
	import { localDateInput, catalogParents, parentLabel } from '#lib/utils/catalogs.js';
	let { config, record = null, choices = {}, onClose, onSaved } = $props();
	const initial = untrack(() => ({ config, record }));
	const parents = catalogParents(initial.config);
	let values = $state(Object.fromEntries(initial.config.fields.map((field) => [field.key, field.kind === 'datetime-local' ? localDateInput(initial.record?.[field.key]) : initial.record?.[field.key] ?? ''])));
	let selected = $state(Object.fromEntries(parents.map((parent) => [parent.key, initial.record?.[parent.key] || ''])));
	let permissions = $state(Object.fromEntries((initial.config.permissions || []).map((field) => [field.key, initial.record?.[field.key] ?? false])));
	let estado = $state(initial.record?.estado ?? true);
	let busy = $state(false);
	let error = $state('');
	let fields = $state({});
	function optionsFor(parent) {
		const options = choices[parent.key] || [];
		const value = selected[parent.key];
		return !value || options.some((item) => item.public_id === value) ? options : [{ public_id: value, nombre: 'Relación actual (no disponible para nuevas asignaciones)', current: true }, ...options];
	}
	async function submit(event) {
		event.preventDefault();
		if (busy) return;
		error = ''; fields = {};
		const data = {};
		for (const field of config.fields) {
			const value = values[field.key];
			if (field.kind === 'number') {
				if (!Number.isInteger(value) || value < field.minValue || value > field.maxValue) { error = `${field.label} debe ser un entero entre ${field.minValue} y ${field.maxValue}.`; return; }
				if (!record || value !== record[field.key]) data[field.key] = value;
				continue;
			}
			if (!field.optional && !value.trim()) { error = `Completa ${field.label.toLowerCase()}.`; return; }
			if (field.nullable) {
				const normalized = value.trim() || null;
				if (!record || normalized !== record[field.key]) data[field.key] = normalized;
				continue;
			}
			if (record && value === (field.kind === 'datetime-local' ? localDateInput(record[field.key]) : record[field.key])) continue;
			if (field.kind === 'datetime-local') {
				if (value && new Date(value).getTime() <= Date.now()) { error = 'El vencimiento debe ser una fecha futura.'; return; }
				data[field.key] = value ? new Date(value).toISOString() : null;
			} else data[field.key] = field.key === 'codigo' ? value.trim().toUpperCase() : value.trim();
		}
		for (const parent of parents) {
			if (!record || selected[parent.key] !== record[parent.key]) {
				if (!selected[parent.key]) { error = `Selecciona ${parent.label.toLowerCase()}.`; return; }
				data[parent.key] = selected[parent.key];
			}
		}
		for (const field of config.permissions || []) {
			if (!record || permissions[field.key] !== record[field.key]) data[field.key] = permissions[field.key];
		}
		if (record && estado !== record.estado) data.estado = estado;
		if (!Object.keys(data).length) { error = 'Modifica al menos un campo antes de guardar.'; return; }
		busy = true;
		try { const saved = record ? await config.api.update(record.public_id, data) : await config.api.create(data); onSaved(saved); }
		catch (exception) { error = exception.status === 403 ? 'No tienes permiso para realizar esta operación.' : exception.message; fields = exception.fields || {}; }
		finally { busy = false; }
	}
</script>

<Modal title={record ? `Editar ${config.singular}` : config.create} {busy} {onClose}>
	<p class="mutation-description">{record ? 'Se guardarán únicamente los campos que modifiques.' : 'Completa los datos del nuevo registro.'}</p>
	{#if config.formHelp}<p class="mutation-description">{config.formHelp}</p>{/if}
	<Alert message={error} />
	<form onsubmit={submit}><fieldset disabled={busy}><div class="form-grid">
		{#each parents as parent}<div class="field span-two"><label for={`catalog-parent-${parent.key}`}>{parent.label}</label><select id={`catalog-parent-${parent.key}`} bind:value={selected[parent.key]} required aria-invalid={!!fields[parent.key]}><option value="">Selecciona una opción</option>{#each optionsFor(parent) as item (item.public_id)}<option value={item.public_id}>{item.current ? item.nombre : parentLabel(parent, item)}</option>{/each}</select>{#if fields[parent.key]}<small class="field-error">{fields[parent.key]}</small>{/if}{#if !choices[parent.key]?.length}<small>No hay opciones activas. Registra o reactiva {parent.label.toLowerCase()} en su sección.</small>{/if}</div>{/each}
		{#each config.fields as field}<div class="field" class:span-two={field.key === 'nombre' || field.key === 'etiqueta' || field.kind === 'textarea'}><label for={`catalog-${field.key}`}>{field.label}</label>
			{#if field.kind === 'textarea'}<textarea id={`catalog-${field.key}`} bind:value={values[field.key]} rows="4" required={!field.optional} aria-invalid={!!fields[field.key]}></textarea>
			{:else if field.kind === 'number'}<input id={`catalog-${field.key}`} type="number" bind:value={values[field.key]} required min={field.minValue} max={field.maxValue} step="1" aria-invalid={!!fields[field.key]} />
			{:else}<input id={`catalog-${field.key}`} type={field.kind || 'text'} bind:value={values[field.key]} required={!field.optional} maxlength={field.max} aria-invalid={!!fields[field.key]} />{/if}
			{#if fields[field.key]}<small class="field-error">{fields[field.key]}</small>{/if}{#if field.key === 'vence_en'}<small>Opcional. Vacío significa sin vencimiento.</small>{/if}
		</div>{/each}
		{#if config.permissions}<fieldset class="permission-fields span-two"><legend>{config.permissionsTitle || 'Permisos del módulo'}</legend><div class="permission-options">{#each config.permissions as field}<div><label class="catalog-state"><input type="checkbox" bind:checked={permissions[field.key]} /> {field.label}</label>{#if fields[field.key]}<small class="field-error">{fields[field.key]}</small>{/if}</div>{/each}</div><small>{config.permissionsHelp || 'Sin marcar significa permiso denegado.'}</small></fieldset>{/if}
		{#if record}<label class="catalog-state span-two"><input type="checkbox" bind:checked={estado} /> Registro activo</label>{/if}
	</div><div class="form-actions"><button class="button primary" type="submit">{busy ? 'Guardando…' : 'Guardar registro'}</button><button class="button secondary" type="button" onclick={onClose}>Cancelar</button></div></fieldset></form>
</Modal>
