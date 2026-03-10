// ========== Parallax Slider com Autoplay Infinito ==========
(function () {
    const slider = document.getElementById('parallaxSlider');
    const dotsContainer = document.getElementById('parallaxDots');
    if (!slider || !dotsContainer) return;

    const slides = Array.from(slider.querySelectorAll('.parallax-slide'));
    let current = 0;
    let timer;

    slides.forEach(function (slide) {
        slide.style.backgroundImage = "url('" + slide.dataset.bg + "')";
    });

    slides.forEach(function (_, i) {
        const dot = document.createElement('button');
        dot.className = 'parallax-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Ir para slide ' + (i + 1));
        dot.addEventListener('click', function () {
            goTo(i);
            restart();
        });
        dotsContainer.appendChild(dot);
    });

    function goTo(index) {
        const outgoing = slides[current];

        // Congela a escala atual para evitar o "salto" ao remover a animação
        outgoing.style.transform = window.getComputedStyle(outgoing).transform;
        outgoing.style.animation = 'none';
        outgoing.classList.remove('active');
        dotsContainer.children[current].classList.remove('active');

        current = (index + slides.length) % slides.length;
        const incoming = slides[current];

        // Limpa qualquer estado congelado de execução anterior
        incoming.style.transform = '';
        incoming.style.animation = 'none';
        void incoming.offsetWidth; // força reflow
        incoming.style.animation = '';

        incoming.classList.add('active');
        dotsContainer.children[current].classList.add('active');

        // Após o fade-out concluir, reseta o slide saindo
        setTimeout(function () {
            outgoing.style.transform = '';
            outgoing.style.animation = '';
        }, 1600);
    }

    function next() {
        goTo(current + 1);
    }

    function restart() {
        clearInterval(timer);
        timer = setInterval(next, 5500);
    }

    restart();
})();

// Funções do Modal
function openModal(imageSrc, altText) {
    const modal = document.getElementById('photoModal');
    const modalImage = document.getElementById('modalImage');
    modalImage.src = imageSrc;
    modalImage.alt = altText;
    modal.style.display = 'flex';
    void modal.offsetWidth;
}

function closeModal() {
    document.getElementById('photoModal').style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('photoModal');
    if (event.target == modal) modal.style.display = 'none';
};

// ========== Carrosséis: thumbnails deslizam com zoom até o centro ==========

function initThumbnailCarousel(galleryEl) {
    if (!galleryEl || typeof gsap === 'undefined') return;

    const imagesStr = galleryEl.getAttribute('data-images');
    const altsStr   = galleryEl.getAttribute('data-alts');
    const textsStr  = galleryEl.getAttribute('data-texts');
    if (!imagesStr || !altsStr) return;

    const images = imagesStr.split(',').map(s => s.trim());
    const alts   = altsStr.split(',').map(s => s.trim());
    const texts  = textsStr ? textsStr.split('|').map(s => s.trim()) : [];

    const prevSlot   = galleryEl.querySelector('.carousel-slot--prev');
    const centerSlot = galleryEl.querySelector('.carousel-slot--center');
    const nextSlot   = galleryEl.querySelector('.carousel-slot--next');
    const prevBtn    = galleryEl.querySelector('.carousel-prev');
    const nextBtn    = galleryEl.querySelector('.carousel-next');
    const textEl     = galleryEl.querySelector('.carousel-item-text');

    if (!prevSlot || !centerSlot || !nextSlot) return;

    const centerInner = centerSlot.querySelector('.carousel-slot-inner');

    let currentIndex = 0;
    const total = images.length;
    let isAnimating = false;

    function getPrevIndex() { return (currentIndex - 1 + total) % total; }
    function getNextIndex() { return (currentIndex + 1) % total; }

    function applyContent(idx) {
        centerSlot.querySelector('img').src = images[idx];
        centerSlot.querySelector('img').alt = alts[idx] || '';

        // Preenche as miniaturas prev/next
        const pi = (idx - 1 + total) % total;
        const ni = (idx + 1) % total;
        if (prevSlot) {
            prevSlot.querySelector('img').src = images[pi];
            prevSlot.querySelector('img').alt = alts[pi] || '';
        }
        if (nextSlot) {
            nextSlot.querySelector('img').src = images[ni];
            nextSlot.querySelector('img').alt = alts[ni] || '';
        }

        if (textEl && texts[idx] !== undefined) textEl.textContent = texts[idx];
    }

    function resetState() {
        gsap.set(centerInner, { x: 0, scale: 1, opacity: 1, zIndex: 5 });
        // Garante que o texto está visível sem depender de animação prévia
        if (textEl) { textEl.style.opacity = '1'; textEl.style.transform = 'none'; }
    }

    // ── Animação: imagem desliza + zoom, texto faz fade ─────────────────────
    function navigate(direction) {
        if (isAnimating) return;
        isAnimating = true;

        const slideOut = centerSlot.offsetWidth * 0.4;
        const xOut = direction === 'next' ? -slideOut : slideOut;
        const xIn  = direction === 'next' ?  slideOut : -slideOut;

        // Saída: imagem sai + texto dissolve
        const tl = gsap.timeline();
        tl.to(centerInner, { x: xOut, scale: 0.78, opacity: 0, duration: 0.32, ease: 'power2.in' }, 0);
        if (textEl) tl.to(textEl, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 0);

        tl.call(() => {
            currentIndex = direction === 'next' ? getNextIndex() : getPrevIndex();
            applyContent(currentIndex);

            // Entrada: imagem surge + texto aparece com fade limpo
            gsap.set(centerInner, { x: xIn, scale: 0.78, opacity: 0 });
            if (textEl) gsap.set(textEl, { opacity: 0 });

            const tl2 = gsap.timeline({ onComplete() { isAnimating = false; } });
            tl2.to(centerInner, { x: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.4)' }, 0);
            if (textEl) tl2.to(textEl, { opacity: 1, duration: 0.55, ease: 'power2.out' }, 0.15);
        });
    }

    // Navegação pelas miniaturas (clique e teclado)
    if (prevSlot) {
        prevSlot.addEventListener('click', () => navigate('prev'));
        prevSlot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') navigate('prev'); });
    }
    if (nextSlot) {
        nextSlot.addEventListener('click', () => navigate('next'));
        nextSlot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') navigate('next'); });
    }

    applyContent(currentIndex);
    resetState();
}

// ========== Ticker infinito de clientes ==========

function initClientsTicker() {
    const track = document.querySelector('.clients-track');
    if (!track) return;

    // Cria tooltip fixo no body (escapa de qualquer overflow)
    const tooltip = document.createElement('div');
    tooltip.className = 'clients-tooltip';
    document.body.appendChild(tooltip);

    let currentItem = null;

    function showTooltip(item) {
        const text = item.getAttribute('data-tooltip');
        if (!text) return;
        tooltip.textContent = text;
        tooltip.classList.add('is-visible');
        placeTooltip(item);
    }

    function hideTooltip() {
        tooltip.classList.remove('is-visible');
    }

    function placeTooltip(item) {
        const rect = item.getBoundingClientRect();
        const tw = tooltip.offsetWidth;
        const th = tooltip.offsetHeight;
        let left = rect.left + rect.width / 2 - tw / 2;
        let top  = rect.top - th - 14;
        // Clampa dentro da viewport
        left = Math.max(8, Math.min(window.innerWidth - tw - 8, left));
        top  = Math.max(8, top);
        tooltip.style.left = left + 'px';
        tooltip.style.top  = top  + 'px';
    }

    // Delegação de eventos no track — mouse
    track.addEventListener('mouseover', (e) => {
        const item = e.target.closest('.client-logo');
        if (item === currentItem) return;
        currentItem = item;
        if (item) {
            track.style.animationPlayState = 'paused';
            showTooltip(item);
        } else {
            track.style.animationPlayState = '';
            hideTooltip();
        }
    });

    track.addEventListener('mouseleave', () => {
        currentItem = null;
        track.style.animationPlayState = '';
        hideTooltip();
    });

    // Delegação de eventos no track — touch (mobile)
    track.addEventListener('touchstart', (e) => {
        const item = e.target.closest('.client-logo');
        if (!item) return;
        e.preventDefault(); // evita scroll acidental e delay de 300ms
        currentItem = item;
        track.style.animationPlayState = 'paused';
        showTooltip(item);
    }, { passive: false });

    track.addEventListener('touchend', () => {
        currentItem = null;
        track.style.animationPlayState = '';
        hideTooltip();
    });

    track.addEventListener('touchcancel', () => {
        currentItem = null;
        track.style.animationPlayState = '';
        hideTooltip();
    });
}

// Menu hambúrguer (mobile)
function initMobileMenu() {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.main-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('is-open');
        toggle.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    const header = document.querySelector('header');
    const getHeaderHeight = () => header ? header.offsetHeight : 0;

    nav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (!href || !href.startsWith('#')) return;
            e.preventDefault();
            const id = href.slice(1);
            const target = document.getElementById(id);
            if (nav.classList.contains('is-open')) {
                nav.classList.remove('is-open');
                toggle.classList.remove('is-open');
                toggle.setAttribute('aria-expanded', 'false');
            }
            if (target) {
                setTimeout(() => {
                    const top = target.getBoundingClientRect().top + window.scrollY - getHeaderHeight();
                    window.scrollTo({ top, behavior: 'smooth' });
                    history.pushState(null, '', href);
                }, 400);
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initThumbnailCarousel(document.getElementById('gallerySolucoes'));
    initClientsTicker();
    initMobileMenu();
});
