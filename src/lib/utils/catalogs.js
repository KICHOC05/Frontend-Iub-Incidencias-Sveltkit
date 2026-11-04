import { edificiosApi, ubicacionesApi, qrUbicacionApi, rolesApi, modulosApi, usuariosRolApi, moduloxrolApi, usuariosCatalogApi, categoriasIncidenciaApi, prioridadesApi, estadosIncidenciaApi } from '#lib/services/api_catalogos.js';

export const permissionFields = [
	{ key: 'puede_leer', label: 'Leer' }, { key: 'puede_crear', label: 'Crear' },
	{ key: 'puede_editar', label: 'Editar' }, { key: 'puede_eliminar', label: 'Eliminar' }
];

const access = {
	eyebrow: 'ADMINISTRACIÓN DE ACCESOS', refreshSession: true,
	deactivateMessage: 'Se conservará el registro y se revocará su acceso. Si afecta a tu cuenta, tus permisos se actualizarán al guardar.'
};
const userParent = { key: 'usuario_public_id', label: 'Usuario', api: usuariosCatalogApi, hideColumn: true,
	optionLabel: (item) => `${item.nombre} ${item.apellido} · ${item.correo}` };
const roleParent = { key: 'rol_public_id', label: 'Rol', api: rolesApi, recordKey: 'rol_nombre' };
const moduleParent = { key: 'modulo_public_id', label: 'Módulo', api: modulosApi, recordKey: 'modulo_nombre' };

export const catalogParents = (config) => config.parents || (config.parent ? [config.parent] : []);
export const parentLabel = (parent, item) => parent.optionLabel ? parent.optionLabel(item) : `${item.codigo ? item.codigo + ' - ' : ''}${item.nombre}`;

export const catalogDefinitions = {
	categoriasIncidencia: { key: 'categoriasIncidencia', title: 'Categorías de incidencia', singular: 'categoría', create: 'Crear categoría', icon: 'grid', api: categoriasIncidenciaApi,
		eyebrow: 'CATÁLOGOS DE INCIDENCIAS', description: 'Clasifica las incidencias que se reportan en la institución.',
		deactivateMessage: 'Se conservará la categoría y las incidencias relacionadas. No estará disponible para nuevos reportes.',
		fields: [{ key: 'codigo', label: 'Código', max: 40 }, { key: 'nombre', label: 'Nombre', max: 80 }, { key: 'descripcion', label: 'Descripción', kind: 'textarea', optional: true, nullable: true }] },
	prioridades: { key: 'prioridades', title: 'Prioridades', singular: 'prioridad', create: 'Crear prioridad', icon: 'activity', api: prioridadesApi,
		eyebrow: 'CATÁLOGOS DE INCIDENCIAS', description: 'Administra los niveles de prioridad disponibles para reportar incidencias.',
		readDescription: 'Consulta los niveles activos disponibles para reportar incidencias.',
		formHelp: 'Cada nivel debe ser un entero positivo y único. El catálogo se muestra en orden numérico ascendente.',
		deactivateMessage: 'Se conservará la prioridad y las incidencias relacionadas. No estará disponible para nuevos reportes.',
		extraColumns: [{ key: 'nivel', label: 'Nivel' }],
		fields: [{ key: 'codigo', label: 'Código', max: 30 }, { key: 'nombre', label: 'Nombre', max: 50 }, { key: 'nivel', label: 'Nivel', kind: 'number', minValue: 1, maxValue: 32767 }] },
	estadosIncidencia: { key: 'estadosIncidencia', title: 'Estados de incidencia', singular: 'estado de incidencia', create: 'Crear estado', icon: 'check', api: estadosIncidenciaApi,
		eyebrow: 'CATÁLOGOS DE INCIDENCIAS', description: 'Define los estados de avance y cuáles finalizan una incidencia.',
		formHelp: 'Estado final indica que la incidencia termina en este punto. Registro activo controla si esta opción se puede usar.',
		deactivateMessage: 'Se conservará el estado y las incidencias relacionadas. No se cambiará el avance de esas incidencias.',
		extraColumns: [{ key: 'orden', label: 'Orden' }, { key: 'es_final', label: 'Estado final' }],
		fields: [{ key: 'codigo', label: 'Código', max: 30 }, { key: 'nombre', label: 'Nombre', max: 50 }, { key: 'orden', label: 'Orden', kind: 'number', minValue: -32768, maxValue: 32767 }],
		permissions: [{ key: 'es_final', label: 'Estado final' }], hidePermissionSummary: true, permissionsTitle: 'Comportamiento del estado', permissionsHelp: 'Marca esta opción si representa el final de una incidencia.' },
	roles: { ...access, key: 'roles', title: 'Roles', singular: 'rol', create: 'Crear rol', icon: 'shield', api: rolesApi,
		description: 'Administra los roles disponibles para las cuentas de la institución.', searchPlaceholder: 'Código o nombre de rol',
		formHelp: 'Crear un rol no concede permisos ni lo asigna a usuarios. Conserva el código ADMINISTRADOR para el acceso administrativo.',
		fields: [{ key: 'codigo', label: 'Código', max: 40 }, { key: 'nombre', label: 'Nombre', max: 80 }] },
	modulos: { ...access, key: 'modulos', title: 'Módulos', singular: 'módulo', create: 'Crear módulo', icon: 'grid', api: modulosApi,
		description: 'Organiza los módulos sobre los que se conceden permisos.', searchPlaceholder: 'Código o nombre de módulo',
		formHelp: 'Los permisos se configuran en Permisos por rol. Conserva los códigos USUARIOS y UBICACIONES_QR usados por la API.',
		fields: [{ key: 'codigo', label: 'Código', max: 50 }, { key: 'nombre', label: 'Nombre', max: 80 }] },
	usuariosRol: { ...access, key: 'usuariosRol', title: 'Usuarios y roles', singular: 'asignación', create: 'Asignar rol', icon: 'users', api: usuariosRolApi,
		description: 'Asigna uno o más roles a cada usuario y administra su vigencia.', searchPlaceholder: 'Correo, nombre o rol',
		formHelp: 'Cada usuario y rol forman una asignación única. Si ya existe inactiva, edítala para reactivarla.',
		parents: [userParent, roleParent], fields: [],
		recordTitle: (item) => item.usuario_correo, recordCode: (item) => item.rol_codigo },
	moduloxrol: { ...access, key: 'moduloxrol', title: 'Permisos por rol', singular: 'permiso por rol', create: 'Configurar permisos', icon: 'lock', api: moduloxrolApi,
		description: 'Define qué puede leer, crear, editar o eliminar cada rol en un módulo.', searchPlaceholder: 'Rol o módulo',
		formHelp: 'Los cuatro permisos son independientes. Una combinación de rol y módulo sólo puede existir una vez.',
		parents: [{ ...roleParent, hideColumn: true }, moduleParent], fields: [], permissions: permissionFields,
		recordTitle: (item) => item.rol_nombre, recordCode: (item) => item.rol_codigo },
	edificios: { key: 'edificios', title: 'Edificios', singular: 'edificio', create: 'Crear edificio', icon: 'building', api: edificiosApi,
		fields: [{ key: 'codigo', label: 'Código', max: 30 }, { key: 'nombre', label: 'Nombre', max: 100 }] },
	ubicaciones: { key: 'ubicaciones', title: 'Ubicaciones', singular: 'ubicación', create: 'Crear ubicación', icon: 'pin', api: ubicacionesApi,
		parent: { key: 'edificio_public_id', label: 'Edificio', api: edificiosApi },
		fields: [{ key: 'codigo', label: 'Código', max: 30 }, { key: 'nombre', label: 'Nombre', max: 100 }, { key: 'piso', label: 'Piso', max: 20 }, { key: 'tipo', label: 'Tipo de ubicación', max: 40 }] },
	qr: { key: 'qr', title: 'Códigos QR', singular: 'QR', create: 'Crear QR', icon: 'qr', api: qrUbicacionApi,
		parent: { key: 'ubicacion_public_id', label: 'Ubicación', api: ubicacionesApi },
		fields: [{ key: 'etiqueta', label: 'Etiqueta', max: 100 }, { key: 'vence_en', label: 'Vencimiento (hora local)', kind: 'datetime-local', optional: true }] }
};

export function localDateInput(value) {
	if (!value) return '';
	const date = new Date(value);
	return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
