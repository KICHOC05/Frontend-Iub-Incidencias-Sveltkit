<script>
	import logo from '#lib/assets/logo-iub.png';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { login, initializeSession, logout } from '#lib/services/index.js';
	import { session } from '#lib/stores/session.js';
	import Icon from '../common/Icon.svelte';
	import Alert from '../common/Alert.svelte';
	let correo = $state('');
	let password = $state('');
	let visible = $state(false);
	let busy = $state(false);
	let error = $state('');

	async function navigateAfterLogin() {
		const target = new URL(page.url.searchParams.get('next') || '/dashboard', page.url.origin);
		const allowed = ['/dashboard', '/inicio', '/usuarios', '/usuarios/nuevo', '/perfil', '/salud', '/incidencias', '/reportes', '/dashboard-incidencias', '/notificaciones'];
		const incident = /^\/incidencias\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target.pathname);
		const scan = /^\/reportar\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target.pathname);
		const catalog = ['/edificios', '/ubicaciones', '/qr-ubicacion', '/roles', '/modulos', '/usuarios-rol', '/moduloxrol', '/categorias-incidencia', '/prioridades', '/estados-incidencia'].includes(target.pathname);
		await goto(target.origin === page.url.origin && (allowed.includes(target.pathname) || scan || catalog || incident) ? target.pathname + target.search : '/dashboard');
	}

	async function retryProfile() {
		busy = true; error = '';
		try {
			await initializeSession(true);
			if ($session.user) await navigateAfterLogin();
			else error = $session.error;
		} finally { busy = false; }
	}

	async function submit(event) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		error = '';
		try {
			await login(correo, password);
			password = '';
			await navigateAfterLogin();
		} catch (exception) {
			error = exception.message;
			if ($session.token) password = '';
		} finally { busy = false; }
	}
</script>

<svelte:head><title>Iniciar sesión | IUB</title></svelte:head>

<a href="/inicio" class="back-link"><Icon name="back" size={17} /> Volver al inicio</a>
<div class="login-layout">
	<section class="login-story">
		<p class="eyebrow">COMUNIDAD IUB</p>
		<h1>El siguiente paso<br />empieza <span>contigo.</span></h1>
		<p>Ingresa a tu espacio institucional y accede a las herramientas de gestión de nuestra comunidad.</p>
		<div class="login-brand"><img src={logo} alt="Institución Universitaria de Barranquilla" width="160" height="160" /></div>
		<div class="login-story-footer"><span class="yellow-dot"></span> Institución Universitaria de Barranquilla</div>
	</section>
	<section class="login-form-panel" aria-labelledby="login-title">
		<div class="icon-box"><Icon name="lock" size={25} /></div>
		<p class="eyebrow">PORTAL INSTITUCIONAL</p>
		<h2 id="login-title">{$session.user ? 'Ya estás en tu cuenta' : 'Bienvenido de nuevo'}</h2>
		{#if $session.user}
			<p class="muted">Has iniciado sesión como {$session.user.nombre} {$session.user.apellido}.</p>
			<a class="button primary full-width" href="/perfil">Consultar mi perfil <Icon /></a>
		{:else if $session.token}
			<p class="muted">Tu acceso está pendiente de validación. Puedes reintentarlo sin volver a introducir la contraseña.</p>
			<Alert message={error || $session.error} />
			<button class="button primary full-width" disabled={busy || !$session.ready} onclick={retryProfile}><Icon name="refresh" /> {busy || !$session.ready ? 'Validando sesión…' : 'Reintentar conexión'}</button>
			<button class="button secondary full-width switch-account" disabled={busy} onclick={() => { logout(); error = ''; password = ''; }}>Usar otra cuenta</button>
		{:else}
			<p class="muted">Ingresa con los datos de tu cuenta.</p>
			<Alert message={error || $session.error} />
			<form onsubmit={submit} method="POST">
				<fieldset disabled={busy || !$session.ready}>
					<div class="field"><label for="login-correo">Correo electrónico</label><div class="input-with-icon"><Icon name="mail" size={19} /><input id="login-correo" name="correo" type="email" bind:value={correo} required autocomplete="username" placeholder="tu.correo@ejemplo.edu.co" /></div></div>
					<div class="field"><label for="login-password">Contraseña</label><div class="input-with-icon"><Icon name="lock" size={19} /><input id="login-password" name="password" type={visible ? 'text' : 'password'} bind:value={password} required autocomplete="current-password" /><button class="icon-button password-toggle" type="button" onclick={() => visible = !visible} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={visible}><Icon name="eye" size={19} /></button></div></div>
					<button class="button primary full-width" type="submit">{#if busy}<span class="spinner"></span> Ingresando…{:else if !$session.ready}<span class="spinner"></span> Preparando acceso…{:else}Iniciar sesión <Icon />{/if}</button>
				</fieldset>
			</form>
			<div class="form-help"><Icon name="info" size={18} /><p>¿Necesitas una cuenta? Solicita el acceso al administrador institucional.</p></div>
		{/if}
	</section>
</div>
