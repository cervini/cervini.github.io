(() => {
	const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
	let savedTheme = null;

	try {
		const storedTheme = localStorage.getItem('theme');
		if (storedTheme === 'light' || storedTheme === 'dark') {
			savedTheme = storedTheme;
		}
	} catch {}

	function applyTheme(theme) {
		const isDark = theme === 'dark';
		document.documentElement.dataset.theme = theme;
		document.querySelector('meta[name="theme-color"]').content = isDark ? '#191919' : '#f8f8f6';

		const toggle = document.querySelector('.theme-toggle');
		if (toggle) {
			toggle.setAttribute('aria-pressed', String(isDark));
			toggle.title = `Switch to ${isDark ? 'light' : 'dark'} theme`;
		}
	}

	applyTheme(savedTheme ?? (systemTheme.matches ? 'dark' : 'light'));

	systemTheme.addEventListener('change', (event) => {
		if (savedTheme === null) {
			applyTheme(event.matches ? 'dark' : 'light');
		}
	});

	document.addEventListener('DOMContentLoaded', () => {
		const toggle = document.querySelector('.theme-toggle');
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		let switchTimer;
		applyTheme(document.documentElement.dataset.theme);
		toggle.hidden = false;

		toggle.addEventListener('click', () => {
			savedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';

			if (!reducedMotion.matches) {
				clearTimeout(switchTimer);
				document.documentElement.classList.remove('theme-switching');
				void document.documentElement.offsetWidth;
				document.documentElement.classList.add('theme-switching');
				switchTimer = setTimeout(() => document.documentElement.classList.remove('theme-switching'), 340);
			}

			applyTheme(savedTheme);

			try {
				localStorage.setItem('theme', savedTheme);
			} catch {}
		});

		const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
		const sections = navLinks.map((link) => document.querySelector(link.hash)).filter(Boolean);

		function updateCurrentSection() {
			const offset = document.querySelector('.site-header').offsetHeight + 24;
			const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
			let current = atBottom ? sections[sections.length - 1] : null;

			if (!current) {
				for (const section of sections) {
					if (section.getBoundingClientRect().top <= offset) {
						current = section;
					}
				}
			}

			for (const link of navLinks) {
				if (current && link.hash === `#${current.id}`) {
					link.setAttribute('aria-current', 'location');
				} else {
					link.removeAttribute('aria-current');
				}
			}
		}

		let frame = 0;
		const scheduleUpdate = () => {
			if (!frame) {
				frame = requestAnimationFrame(() => {
					frame = 0;
					updateCurrentSection();
				});
			}
		};

		window.addEventListener('scroll', scheduleUpdate, { passive: true });
		window.addEventListener('resize', scheduleUpdate);
		updateCurrentSection();

		const dialog = document.getElementById('reinventory-showcase');
		if (dialog && typeof dialog.showModal === 'function') {
			const tabs = [...dialog.querySelectorAll('.showcase-tab')];
			const image = dialog.querySelector('.showcase-image');
			const caption = dialog.querySelector('.showcase-caption');
			const counter = dialog.querySelector('.showcase-counter');
			const openers = [...document.querySelectorAll('[data-showcase-open="reinventory-showcase"]')];
			let activeIndex = 0;
			let lastTrigger = null;

			function selectTab(nextIndex, { focusTab = false } = {}) {
				activeIndex = (nextIndex + tabs.length) % tabs.length;
				tabs.forEach((tab, index) => {
					const selected = index === activeIndex;
					tab.setAttribute('aria-selected', String(selected));
					tab.tabIndex = selected ? 0 : -1;
					if (selected && focusTab) {
						tab.focus();
					}
				});

				const activeTab = tabs[activeIndex];
				activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
				const nextSrc = activeTab.dataset.src;
				if (image && nextSrc) {
					image.removeAttribute('src');
					image.alt = activeTab.dataset.alt || '';
					image.src = nextSrc;
				}
				if (caption) {
					caption.textContent = activeTab.dataset.caption || '';
				}
				if (counter) {
					counter.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(tabs.length).padStart(2, '0')}`;
				}
			}

			function openShowcase(trigger = null) {
				lastTrigger = trigger;
				selectTab(activeIndex);
				if (!dialog.open) {
					dialog.showModal();
				}
				if (window.location.hash !== '#reinventory-showcase' && window.history?.replaceState) {
					window.history.replaceState(null, '', '#reinventory-showcase');
				}
			}

			function closeShowcase() {
				if (dialog.open) {
					dialog.close();
				}
			}

			for (const opener of openers) {
				opener.addEventListener('click', (event) => {
					event.preventDefault();
					openShowcase(opener);
				});
			}

			tabs.forEach((tab, index) => {
				tab.addEventListener('click', () => selectTab(index));
			});

			for (const stepBtn of dialog.querySelectorAll('[data-showcase-step]')) {
				stepBtn.addEventListener('click', () => {
					selectTab(activeIndex + Number(stepBtn.dataset.showcaseStep));
				});
			}

			dialog.querySelector('[data-showcase-close]')?.addEventListener('click', closeShowcase);

			dialog.addEventListener('click', (event) => {
				if (event.target === dialog) {
					closeShowcase();
				}
			});

			dialog.addEventListener('keydown', (event) => {
				if (event.key === 'ArrowRight') {
					event.preventDefault();
					selectTab(activeIndex + 1, { focusTab: dialog.contains(document.activeElement) && document.activeElement.getAttribute('role') === 'tab' });
				} else if (event.key === 'ArrowLeft') {
					event.preventDefault();
					selectTab(activeIndex - 1, { focusTab: dialog.contains(document.activeElement) && document.activeElement.getAttribute('role') === 'tab' });
				}
			});

			dialog.addEventListener('close', () => {
				if (image) {
					image.removeAttribute('src');
				}
				if (window.location.hash === '#reinventory-showcase' && window.history?.replaceState) {
					window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
				}
				lastTrigger?.focus();
			});

			if (window.location.hash === '#reinventory-showcase') {
				openShowcase();
			}

			window.addEventListener('hashchange', () => {
				if (window.location.hash === '#reinventory-showcase') {
					openShowcase();
				} else if (dialog.open) {
					closeShowcase();
				}
			});
		}
	});
})();