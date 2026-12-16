(function () {
    'use strict';

    /* ============================================
       LOADING SCREEN (idempotent, no window.load)
    ============================================ */
    const loadingScreen = document.getElementById('loadingScreen');
    const mailIconLoader = document.getElementById('mailIconLoader');
    const mainContent = document.getElementById('mainContent');

    let loadingDone = false;

    function finishLoading() {
        if (loadingDone) return;
        loadingDone = true;

        if (mailIconLoader) mailIconLoader.classList.add('expand');
        if (loadingScreen) loadingScreen.classList.add('hidden');
        if (mainContent) mainContent.classList.add('visible');
        document.body.classList.remove('loading');

        setTimeout(function () {
            if (loadingScreen && loadingScreen.parentNode) {
                loadingScreen.parentNode.removeChild(loadingScreen);
            }
        }, 800);
    }

    document.body.classList.add('loading');

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(finishLoading, 1200);
    } else {
        document.addEventListener('DOMContentLoaded', function () {
            setTimeout(finishLoading, 1200);
        });
    }

    setTimeout(finishLoading, 4000);

    /* ============================================
       TILTED CAROUSEL
    ============================================ */
    const track = document.getElementById('carouselTrack');
    const tilted = document.getElementById('carouselTilted');
    const dotsContainer = document.getElementById('carouselDots');

    if (track && tilted && dotsContainer) {
        const cards = Array.from(track.querySelectorAll('.carousel-card'));
        const total = cards.length;
        let currentIndex = 0;
        let autoInterval = null;
        const AUTO_DELAY = 4200;

        cards.forEach(function (_, i) {
            const dot = document.createElement('button');
            dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
            dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
            dot.addEventListener('click', function () {
                goTo(i);
                resetAuto();
            });
            dotsContainer.appendChild(dot);
        });

        const dots = Array.from(dotsContainer.querySelectorAll('.carousel-dot'));

        function updateCarousel() {
            track.style.transform = 'translateX(-' + (currentIndex * 100) + '%)';
            cards.forEach(function (card, i) {
                card.classList.toggle('active', i === currentIndex);
            });
            dots.forEach(function (dot, i) {
                dot.classList.toggle('active', i === currentIndex);
            });
        }

        function goTo(index) {
            currentIndex = (index + total) % total;
            updateCarousel();
        }

        function next() { goTo(currentIndex + 1); }
        function prev() { goTo(currentIndex - 1); }

        function startAuto() {
            if (autoInterval) clearInterval(autoInterval);
            autoInterval = setInterval(next, AUTO_DELAY);
        }

        function stopAuto() {
            if (autoInterval) {
                clearInterval(autoInterval);
                autoInterval = null;
            }
        }

        function resetAuto() {
            stopAuto();
            startAuto();
        }

        tilted.addEventListener('mouseenter', stopAuto);
        tilted.addEventListener('mouseleave', startAuto);
        tilted.addEventListener('focusin', stopAuto);
        tilted.addEventListener('focusout', startAuto);

        let isDragging = false;
        let startX = 0;
        let startTransform = 0;
        let currentTranslate = 0;

        function getTrackTranslateX() {
            const style = window.getComputedStyle(track);
            const matrix = new DOMMatrixReadOnly(style.transform);
            return matrix.m41;
        }

        function onPointerDown(e) {
            isDragging = true;
            startX = e.clientX;
            startTransform = getTrackTranslateX();
            track.style.transition = 'none';
            if (tilted.setPointerCapture) {
                try { tilted.setPointerCapture(e.pointerId); } catch (err) {}
            }
            stopAuto();
        }

        function onPointerMove(e) {
            if (!isDragging) return;
            const delta = e.clientX - startX;
            currentTranslate = startTransform + delta;
            track.style.transform = 'translateX(' + currentTranslate + 'px)';
        }

        function onPointerUp(e) {
            if (!isDragging) return;
            isDragging = false;
            track.style.transition = '';

            const delta = e.clientX - startX;
            const threshold = 50;

            if (delta < -threshold) next();
            else if (delta > threshold) prev();
            else updateCarousel();

            startAuto();
        }

        tilted.addEventListener('pointerdown', onPointerDown);
        tilted.addEventListener('pointermove', onPointerMove);
        tilted.addEventListener('pointerup', onPointerUp);
        tilted.addEventListener('pointercancel', onPointerUp);

        tilted.setAttribute('tabindex', '0');
        tilted.setAttribute('role', 'region');
        tilted.setAttribute('aria-label', 'Product examples carousel');

        tilted.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                next();
                resetAuto();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                prev();
                resetAuto();
            }
        });

        updateCarousel();
        startAuto();
    }

    /* ============================================
       SMOOTH SCROLL FOR IN-PAGE ANCHORS
    ============================================ */
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#' || targetId === '') return;

            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    /* ============================================
       WAITLIST FORM — Netlify Forms (AJAX)
       - Validates email client-side
       - Submits URL-encoded body to "/"
       - Netlify stores the submission + sends
         notification if configured in dashboard
    ============================================ */
    const waitlistForm = document.getElementById('waitlistForm');
    const waitlistEmail = document.getElementById('waitlistEmail');
    const waitlistMessage = document.getElementById('waitlistMessage');
    const waitlistSubmit = waitlistForm ? waitlistForm.querySelector('.waitlist-submit') : null;

    if (waitlistForm && waitlistEmail && waitlistMessage && waitlistSubmit) {
        const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const submitBtnHTML = waitlistSubmit.innerHTML;

        function setMessage(text, type) {
            waitlistMessage.textContent = text;
            waitlistMessage.className = 'waitlist-message' + (type ? ' ' + type : '');
        }

        function setLoading(isLoading) {
            if (isLoading) {
                waitlistSubmit.disabled = true;
                waitlistSubmit.innerHTML = 'Joining…';
            } else {
                waitlistSubmit.disabled = false;
                waitlistSubmit.innerHTML = submitBtnHTML;
            }
        }

        function onSuccess() {
            setLoading(false);
            waitlistEmail.value = '';
            waitlistEmail.classList.remove('invalid');
            waitlistSubmit.classList.add('success');
            waitlistSubmit.innerHTML = 'You\u2019re on the list';
            setMessage('Thanks \u2014 we\u2019ll email you as soon as ProMailer is ready.', 'success');

            setTimeout(function () {
                waitlistSubmit.classList.remove('success');
                waitlistSubmit.innerHTML = submitBtnHTML;
            }, 4000);
        }

        function onError() {
            setLoading(false);
            setMessage('Something went wrong. Please try again in a moment.', 'error');
        }

        waitlistEmail.addEventListener('input', function () {
            waitlistEmail.classList.remove('invalid');
            if (waitlistMessage.textContent) {
                setMessage('', '');
            }
        });

        waitlistForm.addEventListener('submit', function (e) {
            e.preventDefault();

            const email = waitlistEmail.value.trim();

            if (!email) {
                waitlistEmail.classList.add('invalid');
                waitlistEmail.focus();
                setMessage('Please enter your email address.', 'error');
                return;
            }

            if (!EMAIL_RE.test(email)) {
                waitlistEmail.classList.add('invalid');
                waitlistEmail.focus();
                setMessage('That doesn\u2019t look like a valid email. Check it and try again.', 'error');
                return;
            }

            setMessage('', '');
            setLoading(true);

            const formData = new FormData(waitlistForm);
            const body = new URLSearchParams(formData).toString();

            fetch('/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body
            })
                .then(function (res) {
                    if (!res.ok) throw new Error('Request failed');
                    onSuccess();
                })
                .catch(function () {
                    onError();
                });
        });
    }

    /* ============================================
       FOOTER YEAR
    ============================================ */
    const yearEl = document.getElementById('footerYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
})();