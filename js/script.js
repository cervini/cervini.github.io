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

		const showcase = document.getElementById('reinventory-showcase');
		if (showcase) {
			const tabList = showcase.querySelector('.showcase-tabs');
			const tabs = [...showcase.querySelectorAll('.showcase-tab')];
			const panel = showcase.querySelector('.showcase-stage');
			const image = showcase.querySelector('.showcase-image');
			const caption = showcase.querySelector('.showcase-caption');
			const counter = showcase.querySelector('.showcase-counter');
			let activeIndex = Math.max(
				0,
				tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'),
			);

			function revealTab(tab) {
				if (!tabList || tabList.scrollWidth <= tabList.clientWidth) {
					return;
				}
				const tabLeft = tab.offsetLeft;
				const tabRight = tabLeft + tab.offsetWidth;
				const viewLeft = tabList.scrollLeft;
				const viewRight = viewLeft + tabList.clientWidth;

				if (tabLeft < viewLeft) {
					tabList.scrollTo({ left: tabLeft, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
				} else if (tabRight > viewRight) {
					tabList.scrollTo({ left: tabRight - tabList.clientWidth, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
				}
			}

			function selectTab(nextIndex, { focusTab = false, restartGif = true } = {}) {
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
				revealTab(activeTab);

				if (panel && activeTab.id) {
					panel.setAttribute('aria-labelledby', activeTab.id);
				}

				const nextSrc = activeTab.dataset.src;
				if (image && nextSrc) {
					image.alt = activeTab.dataset.alt || '';
					if (restartGif || image.getAttribute('src') !== nextSrc) {
						image.removeAttribute('src');
						image.src = nextSrc;
					}
				}
				if (caption) {
					caption.textContent = activeTab.dataset.caption || '';
				}
				if (counter) {
					counter.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(tabs.length).padStart(2, '0')}`;
				}
			}

			selectTab(activeIndex, { restartGif: false });

			tabs.forEach((tab, index) => {
				tab.addEventListener('click', () => selectTab(index));
			});

			for (const stepBtn of showcase.querySelectorAll('[data-showcase-step]')) {
				stepBtn.addEventListener('click', () => {
					selectTab(activeIndex + Number(stepBtn.dataset.showcaseStep));
				});
			}

			showcase.addEventListener('keydown', (event) => {
				const onTab = document.activeElement?.getAttribute('role') === 'tab';
				if (event.key === 'ArrowRight') {
					event.preventDefault();
					selectTab(activeIndex + 1, { focusTab: onTab });
				} else if (event.key === 'ArrowLeft') {
					event.preventDefault();
					selectTab(activeIndex - 1, { focusTab: onTab });
				} else if (onTab && event.key === 'Home') {
					event.preventDefault();
					selectTab(0, { focusTab: true });
				} else if (onTab && event.key === 'End') {
					event.preventDefault();
					selectTab(tabs.length - 1, { focusTab: true });
				}
			});
		}
	});
})();