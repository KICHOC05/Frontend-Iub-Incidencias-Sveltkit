<script>
	let { name = 'arrow', size = 20, ...rest } = $props();
	const paths = {
		bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
		building: 'M4 21V3h16v18M8 7h2m4 0h2M8 11h2m4 0h2M9 21v-6h6v6M2 21h20',
		pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
		qr: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h3v3h-3Zm6 0h1v3m-7 3h3v1m3-1h1v1M6 6h1m10 0h1M6 17h1',
		download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
		edit: 'm16 3 5 5-12 12-6 1 1-6Zm-3 3 5 5',
		userOff: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4 3 5 5m0-5-5 5',
		grid: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
		close: 'm6 6 12 12M6 18 18 6',
		shield: 'M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7Zm-5 9 3 3 7-7',
		arrow: 'M5 12h14m-6-6 6 6-6 6',
		back: 'M19 12H5m6-6-6 6 6 6',
		home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
		users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
		user: 'M20 21v-2a7 7 0 0 0-14 0v2M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
		plus: 'M12 5v14M5 12h14',
		activity: 'M2 12h4l3-9 6 18 3-9h4',
		server: 'M4 3h16v7H4Zm0 11h16v7H4ZM7 6h.01M7 17h.01M11 6h6m-6 11h6',
		database: 'M20 6c0 2.2-3.6 4-8 4S4 8.2 4 6s3.6-4 8-4 8 1.8 8 4Zm0 0v12c0 2.2-3.6 4-8 4s-8-1.8-8-4V6m0 6c0 2.2 3.6 4 8 4s8-1.8 8-4',
		search: 'm21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
		logout: 'M9 21H4V3h5m6 14 5-5-5-5m-7 5h12',
		lock: 'M5 10h14v11H5Zm3 0V6a4 4 0 0 1 8 0v4m-4 5v2',
		check: 'm5 12 4 4L19 6',
		refresh: 'M20 7v5h-5M4 17v-5h5m-4-4a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3',
		mail: 'M3 5h18v14H3Zm0 0 9 8 9-8',
		eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
		info: 'M12 11v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
		chevron: 'm9 5 7 7-7 7',
		expand: 'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',
		menu: 'M3 6h18M3 12h18M3 18h18'
	};
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" {...rest}>
	<path d={paths[name] || paths.arrow} />
</svg>
