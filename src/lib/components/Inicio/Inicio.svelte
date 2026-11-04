<script>
    import logo from '#lib/assets/logo-iub.png';
    import Icon from '../common/Icon.svelte';
    const steps = [
        { title: 'Escanea el QR', icon: 'qr', description: 'Busca el código de la ubicación donde encontraste el problema y ábrelo con tu celular.' },
        { title: 'Inicia sesión', icon: 'lock', description: 'Ingresa con tu cuenta de estudiante o docente. La ubicación se conservará al entrar.' },
        { title: 'Describe la incidencia', icon: 'edit', description: 'Completa el título y la descripción, y selecciona una categoría y una prioridad.' },
        { title: 'Conserva tu folio', icon: 'check', description: 'Al enviar, recibirás un folio único para identificar tu reporte.' }
    ];
    const examples = [
        { title: 'Instalaciones', icon: 'building', description: 'Fallas de iluminación, conexiones o elementos de las instalaciones.' },
        { title: 'Espacios de aprendizaje', icon: 'pin', description: 'Problemas en aulas, laboratorios, mobiliario y zonas compartidas.' },
        { title: 'Servicios del campus', icon: 'activity', description: 'Situaciones que afectan el uso y el cuidado de nuestros espacios.' }
    ];
</script>

<svelte:head><title>Incidencias IUB | Cuidemos nuestro campus</title></svelte:head>

<div class="incident-landing">
    <section class="landing-hero" aria-labelledby="landing-title">
        <div class="landing-copy">
            <p class="eyebrow"><span class="yellow-dot"></span> SOMOS COMUNIDAD IUB</p>
            <h1 id="landing-title">Cuidemos juntos<br /><span>nuestro campus.</span></h1>
            <p class="landing-intro">Tu reporte es el primer paso. Ayúdanos a identificar las situaciones que afectan nuestros espacios y a construir una mejor experiencia para todos.</p>
            <a class="button primary" href="#como-reportar">Cómo reportar una incidencia <Icon name="arrow" size={18} /></a>
            <p class="landing-hint"><Icon name="qr" size={19} /> Todo empieza con el QR de la ubicación.</p>
        </div>
        <div class="landing-identity">
            <span class="identity-orbit" aria-hidden="true"></span>
            <div class="landing-logo"><img src={logo} alt="Institución Universitaria de Barranquilla" width="230" height="230" /></div>
            <div class="identity-copy"><span>PORTAL DE INCIDENCIAS</span><p>Un campus que cuidamos<br /><strong>entre todos.</strong></p></div>
            <span class="identity-pin" aria-hidden="true"><Icon name="pin" size={27} /></span>
        </div>
    </section>

    <section id="como-reportar" class="landing-section" aria-labelledby="report-steps-title">
        <div class="landing-section-heading"><p class="eyebrow">DEL LUGAR AL REPORTE</p><h2 id="report-steps-title">Reportar es sencillo.</h2><p>Identifica la ubicación, cuéntanos qué ocurre y conserva tu folio.</p></div>
        <ol class="landing-steps">{#each steps as step, index}<li>
            <div class="landing-step-top"><span class="icon-box"><Icon name={step.icon} size={23} /></span><span class="step-number">0{index + 1}</span></div>
            <h3>{step.title}</h3><p>{step.description}</p>
        </li>{/each}</ol>
    </section>

    <section id="que-reportar" class="landing-section" aria-labelledby="report-examples-title">
        <div class="landing-section-heading"><p class="eyebrow">CADA ESPACIO CUENTA</p><h2 id="report-examples-title">¿Qué puedes reportar?</h2><p>Una descripción clara nos ayuda a entender mejor la situación.</p></div>
        <div class="landing-example-grid">{#each examples as example}<article><Icon name={example.icon} size={26} /><h3>{example.title}</h3><p>{example.description}</p></article>{/each}</div>
    </section>

    <section class="landing-callout" aria-labelledby="report-callout-title">
        <div><p class="eyebrow">TU PARTICIPACIÓN HACE LA DIFERENCIA</p><h2 id="report-callout-title">¿Encontraste algo que mejorar?</h2><p>Escanea el QR del lugar y registra tu incidencia con tu cuenta institucional.</p></div>
        <a class="button" href="/login">Acceso institucional <Icon name="arrow" size={18} /></a>
    </section>
</div>

<style>
    .incident-landing { padding-top: 12px; }
    .landing-hero { display: grid; grid-template-columns: 1.2fr 1fr; gap: 64px; align-items: center; padding-bottom: 66px; }
    .landing-copy h1 { font-size: clamp(38px, 4.5vw, 58px); line-height: 1.12; letter-spacing: -2.3px; margin-block: 20px 24px; }
    .landing-copy h1 span { box-shadow: inset 0 -12px var(--yellow); }
    .landing-intro { max-width: 490px; font-size: 15px; color: var(--muted); line-height: 1.9; margin-bottom: 28px; }
    .landing-hint { display: flex; align-items: center; gap: 10px; margin-top: 21px; color: var(--muted); font-size: 12px; }
    .landing-identity { background: var(--navy); position: relative; overflow: hidden; border-radius: 18px; padding: 35px; min-height: 400px; border-bottom: 7px solid var(--yellow); }
    .landing-logo { position: relative; width: 190px; height: 190px; padding: 12px; background: white; border-radius: 12px; }
    .landing-logo img { width: 100%; height: 100%; }
    .identity-copy { color: white; position: relative; margin-top: 28px; }
    .identity-copy > span { font-size: 9px; letter-spacing: 2px; color: #cbd2e2; }
    .identity-copy p { margin: 12px 0 0; font-size: 21px; line-height: 1.5; font-weight: 350; }
    .identity-copy strong { font-weight: 700; }
    .identity-orbit { width: 340px; height: 340px; border: 1px solid #ffffff17; border-radius: 50%; position: absolute; right: -130px; top: 10px; }
    .identity-orbit::after { content: ''; position: absolute; inset: 35px; border: 1px solid #ffffff17; border-radius: 50%; }
    .identity-pin { position: absolute; right: 34px; bottom: 37px; width: 58px; height: 58px; display: grid; place-items: center; border-radius: 15px; color: var(--navy); background: var(--yellow); transform: rotate(-7deg); }
    .landing-section { border-top: 1px solid var(--line); padding-top: 40px; margin-bottom: 48px; scroll-margin-top: 28px; }
    .landing-section-heading .eyebrow { color: var(--muted); }
    .landing-section-heading h2 { font-size: 29px; margin-bottom: 10px; }
    .landing-section-heading > p:last-child { font-size: 14px; color: var(--muted); margin-bottom: 28px; }
    .landing-steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; padding: 0; margin: 0; list-style: none; }
    .landing-steps li { padding: 22px; border-radius: 12px; border: 1px solid var(--line); background: white; }
    .landing-step-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; }
    .landing-step-top .icon-box { background: #fff8cd; }
    .step-number { font-size: 12px; letter-spacing: 1px; color: #7a8396; }
    .landing-steps h3, .landing-example-grid h3 { font-size: 17px; margin-bottom: 11px; }
    .landing-steps li > p, .landing-example-grid p { font-size: 13px; color: var(--muted); line-height: 1.8; margin: 0; }
    .landing-example-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; }
    .landing-example-grid article { padding: 4px 16px 0 0; }
    .landing-example-grid article > :global(svg) { color: #7a671a; margin-bottom: 17px; }
    .landing-callout { background: var(--navy); border-radius: 14px; padding: 32px 35px; display: flex; justify-content: space-between; align-items: center; gap: 25px; color: white; }
    .landing-callout .eyebrow { color: #ffe334; font-size: 9px; }
    .landing-callout h2 { font-size: 25px; }
    .landing-callout p:last-child { color: #cbd2e2; font-size: 13px; margin: 0; }
    .landing-callout .button { color: var(--navy); background: var(--yellow); flex-shrink: 0; }
    .landing-callout .button:hover { background: #ffed76; }
    @media (max-width: 1000px) { .landing-hero { gap: 30px; } .landing-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 700px) {
        .incident-landing { padding-top: 0; }
        .landing-hero { grid-template-columns: 1fr; gap: 28px; padding-bottom: 38px; }
        .landing-copy h1 { font-size: clamp(34px, 7vw, 48px); letter-spacing: -1.5px; }
        .landing-intro { font-size: 14px; }
        .landing-identity { min-height: 280px; padding: 25px; display: flex; align-items: center; gap: 22px; }
        .landing-logo { width: 135px; height: 135px; flex-shrink: 0; }
        .identity-copy { margin-top: 0; }
        .identity-copy > span { font-size: 8px; letter-spacing: 1px; }
        .identity-copy p { font-size: 19px; }
        .identity-pin { right: 20px; bottom: 16px; width: 38px; height: 38px; }
        .landing-section { padding-top: 30px; margin-bottom: 35px; }
        .landing-section-heading h2 { font-size: 26px; }
        .landing-example-grid { grid-template-columns: 1fr; gap: 25px; }
        .landing-example-grid article { border-bottom: 1px solid var(--line); padding-bottom: 25px; }
        .landing-callout { flex-direction: column; align-items: flex-start; padding: 27px; }
        .landing-callout .button { width: 100%; }
    }
    @media (max-width: 420px) {
        .landing-steps { grid-template-columns: 1fr; }
        .landing-identity { gap: 16px; min-height: 250px; padding: 20px; }
        .landing-logo { width: 112px; height: 112px; padding: 8px; }
        .identity-copy p { font-size: 16px; }
        .landing-copy > .button { width: 100%; padding-inline: 12px; font-size: 12px; }
    }
</style>
