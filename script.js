document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) document.body.classList.add('is-touch-device');

    // =========================================================
    // 0. TOAST NOTIFICATION HELPER
    // =========================================================
    const toastEl = document.getElementById('toast');
    let toastTimer = null;

    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove('show');
        }, 2200);
    }

    async function copyToClipboard(text, successMessage) {
        try {
            await navigator.clipboard.writeText(text);
            showToast(successMessage);
        } catch {
            const tempInput = document.createElement('textarea');
            tempInput.value = text;
            tempInput.setAttribute('readonly', '');
            tempInput.style.position = 'absolute';
            tempInput.style.left = '-9999px';
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);
            showToast(successMessage);
        }
    }

    // =========================================================
    // 1. PREMIUM LOADER LOGIC (Non-blocking & Skippable)
    // =========================================================
    const loader = document.getElementById('loader');
    const percentEl = document.getElementById('loading-percent');
    let loaderFinished = false;

    function finishLoader() {
        if (loaderFinished) return;
        loaderFinished = true;
        if (percentEl) percentEl.textContent = '100';
        document.body.classList.add('loaded');
        setTimeout(() => {
            if (loader) loader.style.display = 'none';
        }, prefersReducedMotion ? 50 : 900);
    }

    function startLoaderSequence() {
        if (prefersReducedMotion) {
            finishLoader();
            return;
        }

        let start = null;
        const duration = 1350;

        function updateCounter(timestamp) {
            if (loaderFinished) return;
            if (!start) start = timestamp;
            const progress = timestamp - start;
            const ratio = Math.min(progress / duration, 1);
            const easeOutQuart = 1 - Math.pow(1 - ratio, 4);
            const currentPercent = Math.floor(easeOutQuart * 100);

            if (percentEl) {
                percentEl.textContent = currentPercent.toString().padStart(2, '0');
            }

            if (progress < duration) {
                requestAnimationFrame(updateCounter);
            } else {
                finishLoader();
            }
        }

        requestAnimationFrame(updateCounter);
    }

    if (loader) {
        loader.addEventListener('click', finishLoader);
    }

    if (document.readyState === 'complete') {
        startLoaderSequence();
    } else {
        window.addEventListener('load', startLoaderSequence, { once: true });
        setTimeout(finishLoader, 2800);
    }

    // =========================================================
    // 2. LIVE TIME TRACKER (KOCHI / IST)
    // =========================================================
    const timeTracker = document.getElementById('clock');

    function updateLocationTime() {
        if (!timeTracker) return;
        const now = new Date();
        timeTracker.textContent = now.toLocaleTimeString('en-US', {
            timeZone: 'Asia/Kolkata',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    updateLocationTime();
    setInterval(updateLocationTime, 1000);

    // =========================================================
    // 3. SCROLL-DRIVEN REVEALS & ACTIVE SECTION SPY
    // =========================================================
    const scrollElements = document.querySelectorAll('[data-scroll]');
    const observerMargin = window.innerHeight > 800 ? '0px 0px -80px 0px' : '0px 0px -30px 0px';

    const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                obs.unobserve(entry.target);
            }
        });
    }, {
        root: null,
        rootMargin: observerMargin,
        threshold: 0.08
    });

    scrollElements.forEach(el => revealObserver.observe(el));

    requestAnimationFrame(() => {
        scrollElements.forEach(el => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                el.classList.add('revealed');
            }
        });
    });

    // Active section highlight in floating nav
    const navLinks = document.querySelectorAll('.floating-nav .nav-links a');
    const trackedSections = document.querySelectorAll('main section[id]');

    if (navLinks.length > 0 && trackedSections.length > 0) {
        const spyObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const id = entry.target.getAttribute('id');
                    navLinks.forEach(link => {
                        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                    });
                }
            });
        }, {
            rootMargin: '-35% 0px -50% 0px',
            threshold: 0
        });

        trackedSections.forEach(sec => spyObserver.observe(sec));
    }

    // Mobile scroll-focus highlight
    if (isTouchDevice) {
        const focusObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                entry.target.classList.toggle('active-scroll', entry.isIntersecting);
            });
        }, {
            root: null,
            rootMargin: '-20% 0px -20% 0px',
            threshold: 0.45
        });

        document.querySelectorAll('.exp-row, .forge-item, .achv-row').forEach(el => focusObserver.observe(el));
    }

    // =========================================================
    // 4. ON-DEMAND VELOCITY SKEW EFFECT
    // =========================================================
    if (!prefersReducedMotion && !(isTouchDevice && window.innerWidth < 1024)) {
        let lastPos = window.scrollY;
        let skewValue = 0;
        let skewRaf = null;

        function stepSkew() {
            const newPos = window.scrollY;
            const diff = newPos - lastPos;
            const targetSkew = Math.max(Math.min(diff * 0.08, 2.5), -2.5);
            skewValue += (targetSkew - skewValue) * 0.14;
            lastPos = newPos;

            if (Math.abs(skewValue) > 0.02 || Math.abs(targetSkew) > 0.02) {
                document.documentElement.style.setProperty('--scroll-skew', `${skewValue.toFixed(2)}deg`);
                skewRaf = requestAnimationFrame(stepSkew);
            } else {
                skewValue = 0;
                document.documentElement.style.setProperty('--scroll-skew', '0deg');
                skewRaf = null;
            }
        }

        window.addEventListener('scroll', () => {
            if (!skewRaf) {
                skewRaf = requestAnimationFrame(stepSkew);
            }
        }, { passive: true });
    } else {
        document.documentElement.style.setProperty('--scroll-skew', '0deg');
    }

    // =========================================================
    // 5. HERO SCROLL & CURSOR PARALLAX
    // =========================================================
    const heroParallax = document.getElementById('hero-parallax');
    const moodyPortrait = document.querySelector('.moody-portrait');
    let parallaxTicking = false;

    if (heroParallax) {
        heroParallax.addEventListener('animationend', (e) => {
            if (e.animationName === 'phantomMaterialize') {
                heroParallax.style.animation = 'none';
                heroParallax.style.opacity = '1';
                heroParallax.style.clipPath = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
                heroParallax.style.transform = 'perspective(2500px) rotateY(0deg) translateX(0) scale(1)';
                heroParallax.style.filter = 'blur(0) grayscale(0)';
                heroParallax.classList.add('parallax-ready');
            }
        });

        window.addEventListener('scroll', () => {
            if (!parallaxTicking) {
                requestAnimationFrame(() => {
                    if (window.innerWidth > 768 && !prefersReducedMotion) {
                        heroParallax.style.transform = `translateY(${window.scrollY * 0.35}px)`;
                    } else {
                        heroParallax.style.transform = '';
                    }
                    parallaxTicking = false;
                });
                parallaxTicking = true;
            }
        }, { passive: true });
    }

    if (moodyPortrait && !isTouchDevice && !prefersReducedMotion) {
        window.addEventListener('mousemove', (e) => {
            const xOffset = (e.clientX / window.innerWidth - 0.5) * 2;
            const yOffset = (e.clientY / window.innerHeight - 0.5) * 2;
            moodyPortrait.style.transform = `translate(${xOffset * -18}px, ${yOffset * -18}px) scale(1.08)`;
        }, { passive: true });
    }

    // =========================================================
    // 6. FLOATING NAV FADE & FOOTER OBSERVER
    // =========================================================
    const floatingNav = document.querySelector('.floating-nav');
    const footer = document.querySelector('.massive-footer');
    const mobileNavContainer = document.querySelector('.mobile-nav-container');
    const mobileScrollContainer = document.querySelector('.mobile-scroll-container');
    let scrollStopTimer = null;

    if (floatingNav) {
        window.addEventListener('scroll', () => {
            floatingNav.classList.add('nav-faded');
            clearTimeout(scrollStopTimer);
            scrollStopTimer = setTimeout(() => {
                floatingNav.classList.remove('nav-faded');
            }, 400);
        }, { passive: true });
    }

    if (footer && (floatingNav || mobileNavContainer)) {
        const footerObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const atFooter = entry.isIntersecting;
                if (floatingNav) floatingNav.classList.toggle('nav-at-footer', atFooter);
                if (mobileNavContainer) mobileNavContainer.classList.toggle('nav-at-footer', atFooter);
                if (mobileScrollContainer) mobileScrollContainer.classList.toggle('nav-at-footer', atFooter);
            });
        }, { threshold: 0.05 });

        footerObserver.observe(footer);
    }

    // =========================================================
    // 7. SCATTER GALLERY HOVER + PROJECT CASE-STUDY MODAL
    // =========================================================
    const scatterGallery = document.getElementById('scatter-gallery');
    const forgeItems = document.querySelectorAll('.forge-item');

    const PROJECT_DATA = {
        constructo: {
            title: 'CONSTRUCTO',
            year: '2024',
            category: 'E-COMMERCE PLATFORM · TEAM HEAD',
            description: 'A responsive construction materials e-commerce web application engineered with PHP and MySQL, featuring real-time inventory tracking and full checkout workflows.',
            highlights: [
                'Developed product catalog, shopping cart, and validated checkout flows.',
                'Built a MySQL inventory schema to track stock levels in real time.',
                'Connected frontend views cleanly to PHP backend endpoints with secure user authentication.'
            ],
            stack: ['HTML5', 'CSS3', 'JavaScript', 'Bootstrap', 'PHP', 'MySQL'],
            images: [
                'assets/Project 1/Screenshot 2026-02-13 142548.png',
                'assets/Project 1/Screenshot 2026-02-13 142601.png',
                'assets/Project 1/Screenshot 2026-02-13 142634.png',
                'assets/Project 1/Screenshot 2026-02-13 142650.png',
                'assets/Project 1/Screenshot 2026-02-13 142728.png',
                'assets/Project 1/Screenshot 2026-02-13 143146.png'
            ]
        },
        betacare: {
            title: 'BETA CARE HMS',
            year: '2026',
            category: 'HOSPITAL MANAGEMENT SYSTEM',
            description: 'Full-stack hospital management platform built with Django and MySQL to coordinate doctors, patients, emergency alerts, diagnostics, and pharmacy workflows.',
            highlights: [
                'Implemented instant emergency alerts to notify doctors about critical patient cases.',
                'Built online patient appointment booking with automatic slot adjustment around doctor schedules.',
                'Integrated doctor prescriptions synced to the pharmacy team and diagnostic test booking (blood tests, X-rays).'
            ],
            stack: ['Python', 'Django', 'MySQL', 'HTML5', 'CSS3', 'JavaScript'],
            images: [
                'assets/Project 2/Screenshot 2026-03-12 141215.png',
                'assets/Project 2/Screenshot 2026-03-12 141233.png',
                'assets/Project 2/Screenshot 2026-03-12 141251.png',
                'assets/Project 2/Screenshot 2026-03-12 141305.png',
                'assets/Project 2/Screenshot 2026-03-12 141317.png',
                'assets/Project 2/Screenshot 2026-03-12 141403.png',
                'assets/Project 2/Screenshot 2026-03-12 141620.png',
                'assets/Project 2/Screenshot 2026-03-12 141657.png',
                'assets/Project 2/Screenshot 2026-03-12 141828.png'
            ]
        },
        ems: {
            title: 'EMS',
            year: '2026',
            category: 'ENTERPRISE MANAGEMENT · JAVA & MYSQL',
            description: 'Structured management suite developed with Java and MySQL focused on clean relational data modeling, role-based operations, and reliable record workflows.',
            highlights: [
                'Designed normalized relational MySQL tables for consistent CRUD operations.',
                'Built structured Java application modules with clear separation of concerns.',
                'Streamlined administrative tracking and record management across multiple views.'
            ],
            stack: ['Java', 'MySQL', 'SQL', 'OOP Architecture'],
            images: [
                'assets/Project 3/Screenshot 2026-03-06 113123.png',
                'assets/Project 3/Screenshot 2026-03-03 125630.png',
                'assets/Project 3/Screenshot 2026-03-06 113413.png',
                'assets/Project 3/Screenshot 2026-03-06 113621.png',
                'assets/Project 3/Screenshot 2026-03-06 113707.png',
                'assets/Project 3/Screenshot 2026-03-06 113819.png',
                'assets/Project 3/Screenshot 2026-03-06 113949.png'
            ]
        },
        harlab: {
            title: 'HAR LAB',
            year: '2026',
            category: 'AI & DEEP LEARNING · ACTION RECOGNITION',
            description: 'Human Action Recognition web lab trained on three custom machine learning models over a shared dataset to benchmark prediction accuracy in real time.',
            highlights: [
                'Trained and benchmarked three custom models on identical action datasets.',
                'Implemented both image upload and live camera feed inference for real-time action detection.',
                'Visualized side-by-side model accuracy and prediction comparisons in the web UI.'
            ],
            stack: ['Python', 'Deep Learning', 'Computer Vision', 'HTML5', 'CSS3', 'JavaScript'],
            images: [
                'assets/Project 4/Screenshot 2026-03-06 174314.png',
                'assets/Project 4/Screenshot 2026-03-06 174501.png',
                'assets/Project 4/Screenshot 2026-03-06 174518.png',
                'assets/Project 4/Screenshot 2026-03-06 174531.png'
            ]
        }
    };

    if (scatterGallery && forgeItems.length > 0) {
        const scatterImages = scatterGallery.querySelectorAll('.scatter-img');

        document.addEventListener('mousemove', (e) => {
            scatterGallery.style.left = `${e.clientX}px`;
            scatterGallery.style.top = `${e.clientY}px`;
        }, { passive: true });

        forgeItems.forEach(item => {
            item.addEventListener('mouseenter', () => {
                if (isTouchDevice || document.body.classList.contains('modal-open')) return;
                const scatterData = item.getAttribute('data-scatter');
                if (!scatterData) return;

                const imgUrls = scatterData.split(',');
                scatterImages.forEach((img, index) => {
                    if (imgUrls[index]) img.src = imgUrls[index].trim();
                });

                const slots = [
                    { x: -160, y: -130, rot: -12 },
                    { x: 170, y: -40, rot: 12 },
                    { x: -80, y: 140, rot: -8 }
                ];

                for (let i = slots.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [slots[i], slots[j]] = [slots[j], slots[i]];
                }

                slots.forEach((slot, idx) => {
                    const num = idx + 1;
                    scatterGallery.style.setProperty(`--tx-${num}`, `${slot.x}px`);
                    scatterGallery.style.setProperty(`--ty-${num}`, `${slot.y}px`);
                    scatterGallery.style.setProperty(`--r-${num}`, `${slot.rot + (Math.random() * 6 - 3)}deg`);
                });

                scatterGallery.classList.add('active');
            });

            item.addEventListener('mouseleave', () => {
                scatterGallery.classList.remove('active');
            });
        });
    }

    // Modal Engine
    const projectModal = document.getElementById('project-modal');
    const certModal = document.getElementById('cert-modal');
    const pubModal = document.getElementById('pub-modal');

    const modalProjectImg = document.getElementById('modal-project-image');
    const modalProjectThumbs = document.getElementById('modal-project-thumbs');
    const modalProjectTitle = document.getElementById('modal-project-title');
    const modalProjectYear = document.getElementById('modal-project-year');
    const modalProjectCat = document.getElementById('modal-project-category');
    const modalProjectDesc = document.getElementById('modal-project-desc');
    const modalProjectHighlights = document.getElementById('modal-project-highlights');
    const modalProjectStack = document.getElementById('modal-project-stack');
    const galleryCounter = document.getElementById('gallery-counter');
    const galleryPrev = document.getElementById('gallery-prev');
    const galleryNext = document.getElementById('gallery-next');

    let activeProjectImages = [];
    let activeImageIndex = 0;

    function openModal(modalEl) {
        if (!modalEl) return;
        if (scatterGallery) scatterGallery.classList.remove('active');
        modalEl.hidden = false;
        document.body.classList.add('modal-open');
    }

    function closeAllModals() {
        [projectModal, certModal, pubModal].forEach(modal => {
            if (modal) modal.hidden = true;
        });
        document.body.classList.remove('modal-open');
    }

    function renderGallerySlide(index) {
        if (!activeProjectImages.length || !modalProjectImg) return;
        activeImageIndex = (index + activeProjectImages.length) % activeProjectImages.length;
        modalProjectImg.src = activeProjectImages[activeImageIndex];
        modalProjectImg.alt = `${modalProjectTitle?.textContent || 'Project'} screenshot ${activeImageIndex + 1}`;

        if (galleryCounter) {
            const cur = String(activeImageIndex + 1).padStart(2, '0');
            const tot = String(activeProjectImages.length).padStart(2, '0');
            galleryCounter.textContent = `${cur} / ${tot}`;
        }

        if (modalProjectThumbs) {
            modalProjectThumbs.querySelectorAll('.project-thumb-btn').forEach((btn, idx) => {
                btn.classList.toggle('active', idx === activeImageIndex);
            });
        }
    }

    function openProjectModal(projectKey) {
        const data = PROJECT_DATA[projectKey];
        if (!data || !projectModal) return;

        modalProjectTitle.textContent = data.title;
        modalProjectYear.textContent = data.year;
        modalProjectCat.textContent = data.category;
        modalProjectDesc.textContent = data.description;

        modalProjectHighlights.innerHTML = '';
        data.highlights.forEach(point => {
            const li = document.createElement('li');
            li.textContent = point;
            modalProjectHighlights.appendChild(li);
        });

        modalProjectStack.innerHTML = '';
        data.stack.forEach(tech => {
            const span = document.createElement('span');
            span.textContent = tech;
            modalProjectStack.appendChild(span);
        });

        activeProjectImages = data.images;
        modalProjectThumbs.innerHTML = '';
        activeProjectImages.forEach((src, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'project-thumb-btn';
            btn.setAttribute('aria-label', `View screenshot ${idx + 1}`);
            const img = document.createElement('img');
            img.src = src;
            img.alt = `${data.title} thumbnail ${idx + 1}`;
            btn.appendChild(img);
            btn.addEventListener('click', () => renderGallerySlide(idx));
            modalProjectThumbs.appendChild(btn);
        });

        renderGallerySlide(0);
        openModal(projectModal);
    }

    forgeItems.forEach(item => {
        const key = item.getAttribute('data-project');
        item.addEventListener('click', () => openProjectModal(key));
        item.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openProjectModal(key);
            }
        });
    });

    if (galleryPrev) galleryPrev.addEventListener('click', () => renderGallerySlide(activeImageIndex - 1));
    if (galleryNext) galleryNext.addEventListener('click', () => renderGallerySlide(activeImageIndex + 1));

    document.querySelectorAll('[data-close-modal]').forEach(el => {
        el.addEventListener('click', closeAllModals);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!loaderFinished) {
                finishLoader();
            }
            closeAllModals();
        }
        if (projectModal && !projectModal.hidden) {
            if (e.key === 'ArrowLeft') renderGallerySlide(activeImageIndex - 1);
            if (e.key === 'ArrowRight') renderGallerySlide(activeImageIndex + 1);
        }
    });

    // =========================================================
    // 8. PUBLICATION RECORD MODAL & COPY CITATION
    // =========================================================
    const pubRecordCard = document.getElementById('pub-record-card');
    const pubVerifyBtn = document.getElementById('pub-verify-btn');
    const copyCitationBtn = document.getElementById('copy-citation-btn');
    const pubCitationText = document.getElementById('pub-citation-text');

    function handleOpenPubModal(e) {
        if (e) e.stopPropagation();
        openModal(pubModal);
    }

    if (pubRecordCard) {
        pubRecordCard.addEventListener('click', handleOpenPubModal);
        pubRecordCard.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenPubModal();
            }
        });
    }

    if (pubVerifyBtn) {
        pubVerifyBtn.addEventListener('click', handleOpenPubModal);
    }

    if (copyCitationBtn && pubCitationText) {
        copyCitationBtn.addEventListener('click', () => {
            copyToClipboard(pubCitationText.textContent.trim(), 'Citation copied to clipboard');
        });
    }

    // =========================================================
    // 9. ABOUT ME 3D SCROLL REVEAL
    // =========================================================
    const aboutSection = document.getElementById('about-3d');
    if (aboutSection) {
        aboutSection.classList.add('hidden-3d');

        const aboutObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.remove('hidden-3d');
                    entry.target.classList.add('visible-3d');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.22 });

        aboutObserver.observe(aboutSection);
    }

    // =========================================================
    // 10. SPINNING BADGE LETTER-BY-LETTER HOVER
    // =========================================================
    const textPaths = document.querySelectorAll('.spinning-badge textPath');
    textPaths.forEach(textPath => {
        const text = textPath.textContent;
        textPath.textContent = '';
        for (const char of text) {
            const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            tspan.textContent = char === ' ' ? '\u00A0' : char;
            tspan.classList.add('hover-char');
            textPath.appendChild(tspan);
        }
    });

    // =========================================================
    // 11. DESKTOP SCROLLBAR & BACK TO TOP
    // =========================================================
    const desktopNavSide = document.querySelector('.desktop-nav-side');
    const customScrollThumb = document.querySelector('.custom-scrollbar-thumb');
    const customScrollbarContainer = desktopNavSide?.querySelector('.custom-scrollbar-container');

    if (desktopNavSide) {
        window.addEventListener('scroll', () => {
            const scrollPos = window.scrollY;
            const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollHeight > 0 ? scrollPos / scrollHeight : 0;

            desktopNavSide.classList.toggle('visible', scrollPos > 400);

            if (customScrollThumb) {
                customScrollThumb.style.transform = `scaleY(${progress})`;
            }
            if (customScrollbarContainer) {
                customScrollbarContainer.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
            }

            const bttRedLine = desktopNavSide.querySelector('.btt-red-line');
            if (bttRedLine) {
                bttRedLine.style.height = `${progress * 100}%`;
            }
        }, { passive: true });

        const bttClickArea = desktopNavSide.querySelector('.btt-unique');
        if (bttClickArea) {
            const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
            bttClickArea.addEventListener('click', scrollToTop);
            bttClickArea.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    scrollToTop();
                }
            });
        }

        if (customScrollbarContainer) {
            let isDragging = false;

            const updateScrollFromEvent = (e) => {
                const rect = customScrollbarContainer.getBoundingClientRect();
                const offsetY = e.clientY - rect.top;
                const percentage = Math.max(0, Math.min(offsetY / rect.height, 1));
                const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
                window.scrollTo({ top: percentage * totalHeight, behavior: 'auto' });
            };

            customScrollbarContainer.addEventListener('mousedown', (e) => {
                isDragging = true;
                updateScrollFromEvent(e);
                document.body.classList.add('is-scrolling');
            });

            window.addEventListener('mousemove', (e) => {
                if (isDragging) updateScrollFromEvent(e);
            });

            window.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    document.body.classList.remove('is-scrolling');
                }
            });
        }
    }

    // =========================================================
    // 12. THEME TOGGLE (VIEW TRANSITIONS API)
    // =========================================================
    const themeToggleBtn = document.getElementById('theme-toggle');
    let currentTheme = 'dark';

    try {
        currentTheme = localStorage.getItem('editorial-theme') || 'dark';
    } catch {
        currentTheme = 'dark';
    }

    if (currentTheme === 'light') {
        document.body.classList.add('light-mode');
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', (event) => {
            const performToggle = () => {
                document.body.classList.toggle('light-mode');
                const isLight = document.body.classList.contains('light-mode');
                try {
                    localStorage.setItem('editorial-theme', isLight ? 'light' : 'dark');
                } catch {
                    // Storage unavailable
                }
            };

            if (document.startViewTransition && !prefersReducedMotion) {
                const x = event.clientX || window.innerWidth / 2;
                const y = event.clientY || window.innerHeight / 2;
                const maxRadius = Math.hypot(
                    Math.max(x, window.innerWidth - x),
                    Math.max(y, window.innerHeight - y)
                );

                document.documentElement.style.setProperty('--vt-x', `${x}px`);
                document.documentElement.style.setProperty('--vt-y', `${y}px`);
                document.documentElement.style.setProperty('--vt-radius', `${maxRadius}px`);

                document.startViewTransition(performToggle);
            } else {
                document.body.classList.add('theme-transition');
                performToggle();
                setTimeout(() => {
                    document.body.classList.remove('theme-transition');
                }, 550);
            }
        });
    }

    // =========================================================
    // 13. HACKER / DECRYPTION SECTION TITLE REVEAL
    // =========================================================
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*_+';
    const decryptElements = document.querySelectorAll('.section-title');

    if (!prefersReducedMotion) {
        const decryptObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                if (el.dataset.decrypted === 'true') return;
                el.dataset.decrypted = 'true';

                const targetEl = el.querySelector('.line-under-text') || el;
                const originalText = targetEl.textContent;
                let iterations = 0;

                const interval = setInterval(() => {
                    targetEl.textContent = originalText
                        .split('')
                        .map((letter, index) => {
                            if (index < iterations) return originalText[index];
                            if (letter === ' ') return ' ';
                            return chars[Math.floor(Math.random() * chars.length)];
                        })
                        .join('');

                    if (iterations >= originalText.length) {
                        targetEl.textContent = originalText;
                        clearInterval(interval);
                    }
                    iterations += 1 / 3;
                }, 28);

                decryptObserver.unobserve(el);
            });
        }, { rootMargin: '0px 0px -80px 0px', threshold: 0.1 });

        decryptElements.forEach(el => decryptObserver.observe(el));
    }

    // =========================================================
    // 14. MOBILE FAB NAV & SCROLL TRACKER
    // =========================================================
    const mobileNavToggle = document.getElementById('mobile-nav-toggle');
    const mobileNavBtt = document.getElementById('mobile-btt');
    const mobileMenuItems = document.querySelectorAll('.mobile-menu-item');
    const mobileScrollThumb = document.querySelector('.mobile-scroll-thumb');

    function setMobileMenuState(isOpen) {
        if (!mobileNavContainer || !mobileNavToggle) return;
        mobileNavContainer.classList.toggle('menu-active', isOpen);
        mobileNavToggle.setAttribute('aria-expanded', String(isOpen));
    }

    if (mobileNavToggle && mobileNavContainer) {
        mobileNavToggle.addEventListener('click', () => {
            const nextState = !mobileNavContainer.classList.contains('menu-active');
            setMobileMenuState(nextState);
        });

        mobileMenuItems.forEach(item => {
            item.addEventListener('click', () => setMobileMenuState(false));
        });

        document.addEventListener('click', (e) => {
            if (!mobileNavContainer.contains(e.target)) {
                setMobileMenuState(false);
            }
        });
    }

    if (mobileNavBtt || mobileScrollThumb) {
        window.addEventListener('scroll', () => {
            const scrollPos = window.scrollY;
            const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollHeight > 0 ? scrollPos / scrollHeight : 0;

            if (mobileNavBtt) {
                mobileNavBtt.classList.toggle('visible', scrollPos > 400);
            }
            if (mobileScrollThumb) {
                mobileScrollThumb.style.transform = `scaleY(${progress})`;
            }
        }, { passive: true });
    }

    if (mobileNavBtt) {
        const mobileAscend = () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setMobileMenuState(false);
        };
        mobileNavBtt.addEventListener('click', mobileAscend);
        mobileNavBtt.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                mobileAscend();
            }
        });
    }

    // =========================================================
    // 15. CERTIFICATION INTERACTIVE VIEWER + LIGHTBOX
    // =========================================================
    const certCards = document.querySelectorAll('.cert-card');
    const certModalImg = document.getElementById('cert-modal-image');
    const certModalTitle = document.getElementById('cert-modal-title');
    const certModalMeta = document.getElementById('cert-modal-meta');

    certCards.forEach(card => {
        const viewCircle = card.querySelector('.view-circle');
        const expandBtn = card.querySelector('.cert-expand-btn');
        const certImg = card.querySelector('.cert-image');
        const titleEl = card.querySelector('.cert-title');
        const yearEl = card.querySelector('.cert-year');
        const providerEl = card.querySelector('.cert-provider');

        if (!isTouchDevice) {
            card.addEventListener('mousemove', (e) => {
                if (!viewCircle) return;
                const rect = card.getBoundingClientRect();
                viewCircle.style.left = `${e.clientX - rect.left}px`;
                viewCircle.style.top = `${e.clientY - rect.top}px`;
            });
        }

        const togglePreview = () => {
            certCards.forEach(c => {
                if (c !== card) c.classList.remove('active');
            });
            card.classList.toggle('active');
        };

        card.addEventListener('click', togglePreview);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                togglePreview();
            }
        });

        card.addEventListener('mouseleave', () => {
            card.classList.remove('active');
        });

        if (expandBtn && certImg) {
            expandBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (certModalImg) {
                    certModalImg.src = certImg.getAttribute('src');
                    certModalImg.alt = certImg.getAttribute('alt') || 'Certificate';
                }
                if (certModalTitle && titleEl) {
                    certModalTitle.textContent = titleEl.textContent;
                }
                if (certModalMeta && providerEl && yearEl) {
                    certModalMeta.textContent = `${providerEl.textContent} · ${yearEl.textContent}`;
                }
                openModal(certModal);
            });
        }
    });

    // =========================================================
    // 16. LOGIC ENGINE WORKFLOW PROGRESS
    // =========================================================
    const logicTrack = document.querySelector('.logic-track');
    const logicProgress = document.querySelector('.logic-progress');
    const workflowSection = document.querySelector('.workflow-section');

    if (logicTrack && logicProgress && workflowSection) {
        window.addEventListener('scroll', () => {
            const rect = workflowSection.getBoundingClientRect();
            const startFill = window.innerHeight * 0.85;
            const totalWorkHeight = rect.height || 1;
            const progress = (startFill - rect.top) / totalWorkHeight;
            const fillPercent = Math.max(0, Math.min(progress * 130, 100));
            logicProgress.style.height = `${fillPercent}%`;
        }, { passive: true });
    }

    // =========================================================
    // 17. FOOTER COPY EMAIL ACTION
    // =========================================================
    const copyEmailBtn = document.getElementById('copy-email-btn');
    if (copyEmailBtn) {
        copyEmailBtn.addEventListener('click', () => {
            const email = copyEmailBtn.getAttribute('data-email') || 'jefinjobi11@gmail.com';
            copyToClipboard(email, 'Email copied to clipboard');
        });
    }
});
